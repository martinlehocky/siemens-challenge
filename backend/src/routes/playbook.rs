use axum::{extract::Multipart, http::StatusCode};
use chrono::Utc;
use serde_json::{Value, json};
use std::collections::BTreeMap;
use tokio::{fs, process::Command};
use tracing::{info, instrument, warn};

#[utoipa::path(
    post,
    path = "/playbook",
    request_body(
        content = String,
        description = "Upload PDF as multipart/form-data field named `file`.",
        content_type = "multipart/form-data"
    ),
    responses(
        (status = 201, description = "Playbook extracted, transformed to JSON, and hashed snapshot written."),
        (status = 400, description = "Invalid multipart payload or missing PDF."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument(skip(multipart))]
pub async fn post_playbook(mut multipart: Multipart) -> Result<StatusCode, (StatusCode, String)> {
    let mut uploaded_pdf: Option<Vec<u8>> = None;

    while let Some(field) = multipart.next_field().await.map_err(|err| {
        (
            StatusCode::BAD_REQUEST,
            format!("invalid multipart payload: {err}"),
        )
    })? {
        let file_name = field.file_name().map(str::to_owned);
        let content_type = field.content_type().map(str::to_owned);
        let is_pdf = content_type
            .as_deref()
            .is_some_and(|mime| mime.eq_ignore_ascii_case("application/pdf"))
            || file_name
                .as_deref()
                .is_some_and(|name| name.to_ascii_lowercase().ends_with(".pdf"));

        let bytes = field.bytes().await.map_err(|err| {
            (
                StatusCode::BAD_REQUEST,
                format!("failed to read multipart field: {err}"),
            )
        })?;

        if is_pdf || uploaded_pdf.is_none() {
            uploaded_pdf = Some(bytes.to_vec());
        }

        if is_pdf {
            break;
        }
    }

    let pdf = uploaded_pdf.ok_or((
        StatusCode::BAD_REQUEST,
        "multipart payload must include a PDF file".to_string(),
    ))?;
    info!(pdf_size_bytes = pdf.len(), "received playbook PDF");

    fs::create_dir_all("playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to create playbook directory: {err}"),
        )
    })?;

    let nonce = Utc::now().format("%Y%m%dT%H%M%S%3f").to_string();

    let pdf_path = format!("playbook/playbook_{nonce}.pdf");
    let raw_txt_path = format!("playbook/playbook_{nonce}_raw.txt");
    let playbook_json_path = "playbook/playbook.json";

    fs::write(&pdf_path, pdf).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to write uploaded PDF: {err}"),
        )
    })?;

    let output = Command::new("pdftotext")
        .arg(&pdf_path)
        .arg(&raw_txt_path)
        .output()
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to execute pdftotext: {err}"),
            )
        })?;

    if !output.status.success() {
        warn!(
            stderr = %String::from_utf8_lossy(&output.stderr).trim(),
            "pdftotext command failed"
        );
        return Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            format!(
                "pdftotext failed: {}",
                String::from_utf8_lossy(&output.stderr).trim()
            ),
        ));
    }

    let extracted = fs::read_to_string(&raw_txt_path).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to read extracted text: {err}"),
        )
    })?;

    let cleaned = clean_extracted_text(&extracted);
    let playbook_json = build_playbook_json_with_openai(&cleaned).await?;
    let playbook_json_serialized = serde_json::to_string_pretty(&playbook_json).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize playbook JSON: {err}"),
        )
    })?;
    fs::write(playbook_json_path, playbook_json_serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write playbook JSON file: {err}"),
            )
        })?;
    write_hashed_playbook(&playbook_json).await?;

    let _ = fs::remove_file(&pdf_path).await;
    let _ = fs::remove_file(&raw_txt_path).await;
    info!(
        output_path = %playbook_json_path,
        content_hash = hash_json_fnv1a(&playbook_json),
        "playbook json extraction finished"
    );

    Ok(StatusCode::CREATED)
}

fn clean_extracted_text(input: &str) -> String {
    input
        .replace('\u{200b}', "")
        .replace("<200b>", "")
        .replace('\u{000C}', "")
        .replace("^L", "")
}

#[utoipa::path(
    patch,
    path = "/playbook",
    request_body = String,
    responses(
        (status = 201, description = "Playbook JSON updated and hashed snapshot refreshed."),
        (status = 400, description = "Request body is missing or invalid JSON."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument(fields(body_len = body.len()), skip(body))]
pub async fn patch_playbook(body: String) -> Result<StatusCode, (StatusCode, String)> {
    if body.trim().is_empty() {
        warn!("empty playbook patch body");
        return Err((
            StatusCode::BAD_REQUEST,
            "request body must contain playbook data".to_string(),
        ));
    }

    let incoming: Value = serde_json::from_str(&body).map_err(|err| {
        (
            StatusCode::BAD_REQUEST,
            format!("patch body must be valid JSON: {err}"),
        )
    })?;

    fs::create_dir_all("playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to create playbook directory: {err}"),
        )
    })?;

    let current_raw = match fs::read_to_string("playbook/playbook.json").await {
        Ok(content) => content,
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => "[]".to_string(),
        Err(err) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook JSON file: {err}"),
            ));
        }
    };

    let mut current: Value = serde_json::from_str(&current_raw).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("existing playbook JSON is invalid: {err}"),
        )
    })?;

    let current_hash = hash_json_fnv1a(&current);
    let incoming_hash = hash_json_fnv1a(&incoming);
    let changed_sections = top_level_diff_sections_or_indices(&current, &incoming);

    if current.is_object() && incoming.is_object() {
        deep_merge_json(&mut current, &incoming);
    } else {
        current = incoming;
    }

    let merged_hash = hash_json_fnv1a(&current);
    let serialized = serde_json::to_string_pretty(&current).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize merged playbook JSON: {err}"),
        )
    })?;

    fs::write("playbook/playbook.json", serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write playbook JSON file: {err}"),
            )
        })?;
    write_hashed_playbook(&current).await?;

    info!(
        current_hash,
        incoming_hash,
        merged_hash,
        changed_sections = ?changed_sections,
        "playbook json patch applied using FNV-1a diff detection"
    );

    Ok(StatusCode::CREATED)
}

fn fnv1a_64(input: &[u8]) -> u64 {
    const OFFSET_BASIS: u64 = 0xcbf29ce484222325;
    const FNV_PRIME: u64 = 0x100000001b3;

    let mut hash = OFFSET_BASIS;
    for byte in input {
        hash ^= u64::from(*byte);
        hash = hash.wrapping_mul(FNV_PRIME);
    }
    hash
}

fn hash_json_values(value: &Value) -> Value {
    hash_json_values_for_key(value, None)
}

fn hash_json_values_for_key(value: &Value, current_key: Option<&str>) -> Value {
    if current_key == Some("clause_id") {
        return value.clone();
    }

    if current_key == Some("keywords")
        || current_key == Some("meta")
        || current_key == Some("name")
        || current_key == Some("always_escalate")
    {
        let bytes = serde_json::to_vec(value).unwrap_or_default();
        return Value::String(format!("{:016x}", fnv1a_64(&bytes)));
    }

    match value {
        Value::Object(map) => {
            let mut output = serde_json::Map::new();
            for (key, nested) in map {
                output.insert(key.clone(), hash_json_values_for_key(nested, Some(key)));
            }
            Value::Object(output)
        }
        Value::Array(values) => Value::Array(
            values
                .iter()
                .map(|nested| hash_json_values_for_key(nested, None))
                .collect(),
        ),
        scalar => {
            let bytes = serde_json::to_vec(scalar).unwrap_or_default();
            Value::String(format!("{:016x}", fnv1a_64(&bytes)))
        }
    }
}

async fn write_hashed_playbook(playbook_json: &Value) -> Result<(), (StatusCode, String)> {
    let hashed = hash_json_values(playbook_json);
    let serialized = serde_json::to_string_pretty(&hashed).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize hashed playbook: {err}"),
        )
    })?;
    fs::write("playbook/.playbook", serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write hashed playbook file: {err}"),
            )
        })
}

async fn build_playbook_json_with_openai(
    cleaned_text: &str,
) -> Result<Value, (StatusCode, String)> {
    let api_key = std::env::var("OPENAI_API_KEY").map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            "OPENAI_API_KEY is not configured".to_string(),
        )
    })?;

    let schema_template = json!({
      "clause_id": "<string>",
      "name": "<string>",
      "positions": {
        "preferred": "<string>",
        "fallback_1": "<string>",
        "fallback_2": "<string>"
      },
      "red_line": "<string>",
      "escalation_trigger": "<string>",
      "always_escalate": true,
      "keywords": ["<string>"],
      "negotiation_history": [
        {
          "contract_id": "<string>",
          "outcome": "<string>",
          "jurisdiction": "<string>",
          "amount": "<string>",
          "escalated": false,
          "date": "<YYYY-MM-DD>"
        }
      ],
      "meta": {
        "version": 1,
        "approved_by": "<string>",
        "pending_evolve": true
      }
    });

    let prompt = format!(
        "Extract a structured legal playbook from the text.\n\
         Return JSON only (no markdown).\n\
         IMPORTANT:\n\
         - The template below is schema-only (keys/types), not content.\n\
         - Do NOT copy or paraphrase placeholder/template values.\n\
         - Populate rich, detailed values strictly from the provided text.\n\
         - If multiple clauses/topics exist, return a JSON ARRAY of objects.\n\
         - If only one clause/topic exists, return an ARRAY with one object.\n\
         - Keep key names and value types compatible with this schema:\n{}\n\n\
         PLAYBOOK TEXT:\n{}",
        serde_json::to_string_pretty(&schema_template).unwrap_or_default(),
        cleaned_text
    );

    let client = reqwest::Client::new();
    let response = client
        .post("https://api.openai.com/v1/responses")
        .bearer_auth(api_key)
        .json(&json!({
            "model": "gpt-5.5",
            "input": prompt,
        }))
        .send()
        .await
        .map_err(|err| {
            (
                StatusCode::BAD_GATEWAY,
                format!("failed to call OpenAI API: {err}"),
            )
        })?;

    if !response.status().is_success() {
        let status = response.status();
        let body = response
            .text()
            .await
            .unwrap_or_else(|_| "failed to read OpenAI error body".to_string());
        return Err((
            StatusCode::BAD_GATEWAY,
            format!("OpenAI API error ({status}): {body}"),
        ));
    }

    let response_json: Value = response.json().await.map_err(|err| {
        (
            StatusCode::BAD_GATEWAY,
            format!("failed to decode OpenAI response: {err}"),
        )
    })?;
    let output_text = extract_output_text(&response_json).ok_or((
        StatusCode::BAD_GATEWAY,
        "OpenAI response did not contain text output".to_string(),
    ))?;

    let output_text = strip_markdown_fence(&output_text);
    let parsed: Value = serde_json::from_str(&output_text).map_err(|err| {
        (
            StatusCode::BAD_GATEWAY,
            format!("OpenAI output was not valid JSON: {err}"),
        )
    })?;

    if !(parsed.is_object() || parsed.is_array()) {
        return Err((
            StatusCode::BAD_GATEWAY,
            "OpenAI output JSON must be an object or array".to_string(),
        ));
    }

    Ok(parsed)
}

fn extract_output_text(response_json: &Value) -> Option<String> {
    //TODO: Potential change to response_json["output"]["content"]...
    response_json
        .get("output_text")
        .and_then(Value::as_str)
        .map(str::to_owned)
        .or_else(|| {
            response_json
                .get("output")
                .and_then(Value::as_array)
                .and_then(|arr| {
                    arr.iter().find_map(|item| {
                        item.get("content")
                            .and_then(Value::as_array)
                            .and_then(|content| {
                                content.iter().find_map(|part| {
                                    part.get("type")
                                        .and_then(Value::as_str)
                                        .filter(|kind| *kind == "output_text")
                                        .and_then(|_| part.get("text"))
                                        .and_then(Value::as_str)
                                        .map(str::to_owned)
                                })
                            })
                    })
                })
        })
}

fn strip_markdown_fence(raw: &str) -> String {
    let trimmed = raw.trim();
    if let Some(after_start) = trimmed.strip_prefix("```json") {
        return after_start
            .trim()
            .trim_end_matches("```")
            .trim()
            .to_string();
    }
    if let Some(after_start) = trimmed.strip_prefix("```") {
        return after_start
            .trim()
            .trim_end_matches("```")
            .trim()
            .to_string();
    }
    trimmed.to_string()
}

fn hash_json_fnv1a(value: &Value) -> u64 {
    let canonical = canonicalize_json(value);
    let serialized = serde_json::to_vec(&canonical).unwrap_or_default();
    fnv1a_64(&serialized)
}

fn canonicalize_json(value: &Value) -> Value {
    match value {
        Value::Object(map) => {
            let mut ordered = BTreeMap::new();
            for (k, v) in map {
                ordered.insert(k.clone(), canonicalize_json(v));
            }
            let mut output = serde_json::Map::new();
            for (k, v) in ordered {
                output.insert(k, v);
            }
            Value::Object(output)
        }
        Value::Array(values) => Value::Array(values.iter().map(canonicalize_json).collect()),
        _ => value.clone(),
    }
}

fn top_level_diff_sections_or_indices(current: &Value, incoming: &Value) -> Vec<String> {
    match (current, incoming) {
        (Value::Object(current_obj), Value::Object(incoming_obj)) => {
            let mut changed = Vec::new();
            for (key, incoming_value) in incoming_obj {
                let current_value = current_obj.get(key);
                let old_hash = current_value.map(hash_json_fnv1a);
                let new_hash = hash_json_fnv1a(incoming_value);
                if old_hash != Some(new_hash) {
                    changed.push(key.clone());
                }
            }
            changed.sort();
            changed
        }
        (Value::Array(current_arr), Value::Array(incoming_arr)) => {
            let mut changed = Vec::new();
            let max_len = current_arr.len().max(incoming_arr.len());
            for idx in 0..max_len {
                let old_hash = current_arr.get(idx).map(hash_json_fnv1a);
                let new_hash = incoming_arr.get(idx).map(hash_json_fnv1a);
                if old_hash != new_hash {
                    changed.push(format!("[{idx}]"));
                }
            }
            changed
        }
        _ => vec!["$root".to_string()],
    }
}

fn deep_merge_json(target: &mut Value, patch: &Value) {
    match (target, patch) {
        (Value::Object(target_map), Value::Object(patch_map)) => {
            for (key, patch_value) in patch_map {
                if let Some(existing) = target_map.get_mut(key) {
                    deep_merge_json(existing, patch_value);
                } else {
                    target_map.insert(key.clone(), patch_value.clone());
                }
            }
        }
        (target_scalar, patch_value) => {
            *target_scalar = patch_value.clone();
        }
    }
}
