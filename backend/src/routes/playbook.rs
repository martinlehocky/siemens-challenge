use axum::{Json, extract::Multipart, http::StatusCode};
use chrono::Utc;
use serde::Deserialize;
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashMap, HashSet};
use tokio::{fs, io::AsyncWriteExt, process::Command};
use tracing::{info, instrument, warn};
use utoipa::ToSchema;

#[utoipa::path(
    get,
    path = "/playbook",
    responses(
        (status = 200, description = "Current playbook JSON.", body = Value),
        (status = 404, description = "Playbook has not been uploaded yet."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_playbook() -> Result<Json<Value>, (StatusCode, String)> {
    let content = match fs::read_to_string("playbook/playbook.json").await {
        Ok(content) => content,
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
            return Err((
                StatusCode::NOT_FOUND,
                "playbook has not been uploaded yet".to_string(),
            ));
        }
        Err(err) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook JSON file: {err}"),
            ));
        }
    };

    let playbook: Value = serde_json::from_str(&content).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("existing playbook JSON is invalid: {err}"),
        )
    })?;

    info!("serving playbook json");
    Ok(Json(playbook))
}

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
    let mut saw_file_field = false;

    while let Some(field) = multipart.next_field().await.map_err(|err| {
        (
            StatusCode::BAD_REQUEST,
            format!("invalid multipart payload: {err}"),
        )
    })? {
        let field_name = field.name().map(str::to_owned);
        if field_name.as_deref() != Some("file") {
            continue;
        }
        saw_file_field = true;

        let file_name = field.file_name().map(str::to_owned);
        let content_type = field.content_type().map(str::to_owned);

        let bytes = field.bytes().await.map_err(|err| {
            (
                StatusCode::BAD_REQUEST,
                format!("failed to read multipart field: {err}"),
            )
        })?;

        let is_pdf = content_type
            .as_deref()
            .is_some_and(|mime| mime.eq_ignore_ascii_case("application/pdf"))
            || file_name
                .as_deref()
                .is_some_and(|name| name.to_ascii_lowercase().ends_with(".pdf"))
            || bytes.starts_with(b"%PDF-");

        if is_pdf {
            uploaded_pdf = Some(bytes.to_vec());
            break;
        }
    }

    let pdf = uploaded_pdf.ok_or_else(|| {
        if saw_file_field {
            (
                StatusCode::BAD_REQUEST,
                "multipart field `file` must contain a PDF".to_string(),
            )
        } else {
            (
                StatusCode::BAD_REQUEST,
                "multipart payload must include a `file` field".to_string(),
            )
        }
    })?;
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

    let process_result: Result<Value, (StatusCode, String)> = async {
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
        let previous_playbook = read_playbook_or_null().await?;
        let playbook_json_serialized =
            serde_json::to_string_pretty(&playbook_json).map_err(|err| {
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
        write_playbook_change_history(&previous_playbook, &playbook_json, "post").await?;
        Ok(playbook_json)
    }
    .await;

    let _ = fs::remove_file(&pdf_path).await;
    let _ = fs::remove_file(&raw_txt_path).await;

    let playbook_json = process_result?;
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
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => "null".to_string(),
        Err(err) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook JSON file: {err}"),
            ));
        }
    };

    let current: Value = serde_json::from_str(&current_raw).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("existing playbook JSON is invalid: {err}"),
        )
    })?;

    let mut current_arr = match current {
        Value::Array(arr) => arr,
        Value::Null => Vec::new(),
        _ => {
            return Err((
                StatusCode::BAD_REQUEST,
                "existing playbook JSON must be an array".to_string(),
            ));
        }
    };

    let incoming_arr = match incoming {
        Value::Array(arr) => arr,
        _ => {
            return Err((
                StatusCode::BAD_REQUEST,
                "patch body must be a JSON array".to_string(),
            ));
        }
    };

    if incoming_arr.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "patch array must contain at least one object".to_string(),
        ));
    }

    let mut clause_index_by_id = build_clause_index_by_id(&current_arr)?;
    validate_upsert_array_structure(&current_arr, &incoming_arr, &clause_index_by_id)?;

    let previous = Value::Array(current_arr.clone());
    let current_hash = hash_json_fnv1a(&previous);
    let incoming_hash = hash_json_fnv1a(&Value::Array(incoming_arr.clone()));
    let mut changed_sections = Vec::new();

    for incoming_entry in incoming_arr {
        let clause_id = clause_id_from_entry(&incoming_entry)?.to_string();
        if let Some(&idx) = clause_index_by_id.get(&clause_id) {
            current_arr[idx] = incoming_entry;
            changed_sections.push(format!("[{idx}]"));
            continue;
        }

        current_arr.push(incoming_entry);
        let idx = current_arr.len() - 1;
        clause_index_by_id.insert(clause_id, idx);
        changed_sections.push(format!("[{idx}]"));
    }

    let current = Value::Array(current_arr);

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
    write_playbook_change_history(&previous, &current, "patch").await?;

    info!(
        current_hash,
        incoming_hash,
        merged_hash,
        changed_sections = ?changed_sections,
        "playbook json patch applied using FNV-1a diff detection"
    );

    Ok(StatusCode::CREATED)
}

#[utoipa::path(
    get,
    path = "/playbook/history",
    responses(
        (status = 200, description = "Full .playbook history contents including CURRENT and history.log.", body = Value),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_playbook_history() -> Result<Json<Value>, (StatusCode, String)> {
    let mut directory = fs::read_dir(".playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to read .playbook directory: {err}"),
        )
    })?;

    let mut files = serde_json::Map::new();

    while let Some(entry) = directory.next_entry().await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to iterate .playbook directory: {err}"),
        )
    })? {
        let file_type = entry.file_type().await.map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to inspect .playbook entry type: {err}"),
            )
        })?;
        if !file_type.is_file() {
            continue;
        }

        let file_name = entry.file_name().to_string_lossy().to_string();
        let content = fs::read_to_string(entry.path()).await.map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read .playbook/{file_name}: {err}"),
            )
        })?;

        let value = if file_name.ends_with(".json") {
            serde_json::from_str::<Value>(&content).unwrap_or_else(|_| Value::String(content))
        } else {
            Value::String(content)
        };
        files.insert(file_name, value);
    }

    Ok(Json(json!({
        "path": ".playbook",
        "files": files
    })))
}

#[derive(Deserialize, ToSchema)]
pub struct RollbackBody {
    pub hash: String,
}

#[utoipa::path(
    post,
    path = "/playbook/rollback",
    request_body = RollbackBody,
    responses(
        (status = 201, description = "Playbook rolled back to the specified snapshot."),
        (status = 400, description = "Missing or invalid hash."),
        (status = 404, description = "Snapshot not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument(fields(target_hash = body.hash), skip(body))]
pub async fn post_playbook_rollback(
    Json(body): Json<RollbackBody>,
) -> Result<StatusCode, (StatusCode, String)> {
    let hash = body.hash.trim().to_lowercase();
    if hash.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "hash must not be empty".to_string(),
        ));
    }

    let snapshot_path = format!(".playbook/{hash}.json");
    let snapshot_raw = fs::read_to_string(&snapshot_path).await.map_err(|err| {
        if err.kind() == std::io::ErrorKind::NotFound {
            (
                StatusCode::NOT_FOUND,
                format!("snapshot {hash} not found"),
            )
        } else {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read snapshot {hash}: {err}"),
            )
        }
    })?;

    let restored: Value = serde_json::from_str(&snapshot_raw).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("snapshot {hash} contains invalid JSON: {err}"),
        )
    })?;

    let current = read_playbook_or_null().await?;

    fs::write("playbook/playbook.json", snapshot_raw)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write playbook.json during rollback: {err}"),
            )
        })?;

    write_playbook_change_history(&current, &restored, "rollback").await?;

    info!(target_hash = %hash, "playbook rolled back to snapshot");
    Ok(StatusCode::CREATED)
}

async fn read_playbook_or_null() -> Result<Value, (StatusCode, String)> {
    match fs::read_to_string("playbook/playbook.json").await {
        Ok(content) => serde_json::from_str(&content).map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("existing playbook JSON is invalid: {err}"),
            )
        }),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(Value::Null),
        Err(err) => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to read playbook JSON file: {err}"),
        )),
    }
}

async fn write_playbook_change_history(
    previous: &Value,
    current: &Value,
    operation: &str,
) -> Result<(), (StatusCode, String)> {
    let previous_hash = hash_json_fnv1a(previous);
    let current_hash = hash_json_fnv1a(current);
    if previous_hash == current_hash {
        return Ok(());
    }

    fs::create_dir_all(".playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to create .playbook directory: {err}"),
        )
    })?;

    let previous_path = format!(".playbook/{previous_hash:016x}.json");
    let current_path = format!(".playbook/{current_hash:016x}.json");
    let previous_hashed_path = format!(".playbook/{previous_hash:016x}.hashed.json");
    let current_hashed_path = format!(".playbook/{current_hash:016x}.hashed.json");

    let previous_serialized = serde_json::to_string_pretty(previous).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize previous playbook history snapshot: {err}"),
        )
    })?;
    let current_serialized = serde_json::to_string_pretty(current).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize current playbook history snapshot: {err}"),
        )
    })?;
    let previous_hashed_serialized = serde_json::to_string_pretty(&hash_json_values(previous))
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to serialize previous hashed playbook history snapshot: {err}"),
            )
        })?;
    let current_hashed_serialized = serde_json::to_string_pretty(&hash_json_values(current))
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to serialize current hashed playbook history snapshot: {err}"),
            )
        })?;

    fs::write(&previous_path, previous_serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write old playbook history snapshot: {err}"),
            )
        })?;

    fs::write(&current_path, current_serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write new playbook history snapshot: {err}"),
            )
        })?;
    fs::write(&previous_hashed_path, previous_hashed_serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write old hashed playbook history snapshot: {err}"),
            )
        })?;
    fs::write(&current_hashed_path, current_hashed_serialized)
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to write new hashed playbook history snapshot: {err}"),
            )
        })?;

    fs::write(".playbook/CURRENT", format!("{current_hash:016x}\n"))
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to update .playbook/CURRENT: {err}"),
            )
        })?;

    let mut history_log = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(".playbook/history.log")
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to open .playbook/history.log: {err}"),
            )
        })?;

    let timestamp = Utc::now().to_rfc3339();
    let line =
        format!("[{timestamp}] op={operation} from={previous_hash:016x} to={current_hash:016x}\n");
    history_log.write_all(line.as_bytes()).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to write .playbook/history.log: {err}"),
        )
    })
}

fn clause_id_from_entry(entry: &Value) -> Result<&str, (StatusCode, String)> {
    entry
        .as_object()
        .ok_or((
            StatusCode::BAD_REQUEST,
            "patch array entries must be JSON objects".to_string(),
        ))?
        .get("clause_id")
        .and_then(Value::as_str)
        .ok_or((
            StatusCode::BAD_REQUEST,
            "patch array entries must include string field `clause_id`".to_string(),
        ))
}

fn build_clause_index_by_id(
    current_arr: &[Value],
) -> Result<HashMap<String, usize>, (StatusCode, String)> {
    let mut clause_index_by_id = HashMap::new();
    for (idx, entry) in current_arr.iter().enumerate() {
        let clause_id = clause_id_from_entry(entry)?;
        if clause_index_by_id
            .insert(clause_id.to_string(), idx)
            .is_some()
        {
            return Err((
                StatusCode::BAD_REQUEST,
                format!("existing playbook has duplicate clause_id `{clause_id}`"),
            ));
        }
    }
    Ok(clause_index_by_id)
}

fn validate_upsert_array_structure(
    current_arr: &[Value],
    incoming_arr: &[Value],
    clause_index_by_id: &HashMap<String, usize>,
) -> Result<(), (StatusCode, String)> {
    let mut seen_incoming_ids = HashSet::new();
    let template = current_arr.first();

    for (idx, entry) in incoming_arr.iter().enumerate() {
        let clause_id = clause_id_from_entry(entry)?;
        if !seen_incoming_ids.insert(clause_id.to_string()) {
            return Err((
                StatusCode::BAD_REQUEST,
                format!("duplicate clause_id `{clause_id}` in patch payload"),
            ));
        }

        let is_new_rule = !clause_index_by_id.contains_key(clause_id);
        let reference = clause_index_by_id
            .get(clause_id)
            .and_then(|existing_idx| current_arr.get(*existing_idx))
            .or(template);
        if let Some(reference) = reference {
            // For new rules, only validate against the template's key set (all required keys present).
            // For existing rules, enforce strict structural equality.
            let valid = if is_new_rule {
                json_structure_contains_required(reference, entry)
            } else {
                json_structure_matches(reference, entry)
            };
            if !valid {
                return Err((
                    StatusCode::BAD_REQUEST,
                    format!(
                        "patch array entry at index {idx} does not match existing playbook entry structure"
                    ),
                ));
            }
        }
    }

    Ok(())
}

fn json_structure_matches(reference: &Value, candidate: &Value) -> bool {
    match (reference, candidate) {
        (Value::Object(ref_obj), Value::Object(cand_obj)) => {
            if ref_obj.len() != cand_obj.len() {
                return false;
            }
            ref_obj.iter().all(|(key, ref_value)| {
                cand_obj
                    .get(key)
                    .is_some_and(|cand_value| json_structure_matches(ref_value, cand_value))
            })
        }
        (Value::Array(ref_arr), Value::Array(cand_arr)) => {
            if ref_arr.is_empty() || cand_arr.is_empty() {
                return true;
            }

            let reference_item = &ref_arr[0];
            cand_arr
                .iter()
                .all(|item| json_structure_matches(reference_item, item))
        }
        (Value::String(_), Value::String(_))
        | (Value::Number(_), Value::Number(_))
        | (Value::Bool(_), Value::Bool(_))
        | (Value::Null, Value::Null) => true,
        _ => false,
    }
}

/// For NEW rules: ensure the candidate contains all required keys from the template
/// with compatible types, but allows additional keys.
fn json_structure_contains_required(reference: &Value, candidate: &Value) -> bool {
    match (reference, candidate) {
        (Value::Object(ref_obj), Value::Object(cand_obj)) => {
            ref_obj.iter().all(|(key, ref_value)| {
                cand_obj
                    .get(key)
                    .is_some_and(|cand_value| json_structure_contains_required(ref_value, cand_value))
            })
        }
        (Value::Array(ref_arr), Value::Array(cand_arr)) => {
            if ref_arr.is_empty() || cand_arr.is_empty() {
                return true;
            }
            let reference_item = &ref_arr[0];
            cand_arr
                .iter()
                .all(|item| json_structure_contains_required(reference_item, item))
        }
        (Value::String(_), Value::String(_))
        | (Value::Number(_), Value::Number(_))
        | (Value::Bool(_), Value::Bool(_))
        | (Value::Null, Value::Null) => true,
        _ => false,
    }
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

#[derive(Deserialize, ToSchema)]
pub struct GenerateRuleRequest {
    pub question: String,
    pub ai_response: String,
    pub clause_id: String,
}

#[utoipa::path(
    post,
    path = "/playbook/generate-rule",
    request_body = GenerateRuleRequest,
    responses(
        (status = 200, description = "Generated playbook rule JSON.", body = Value),
        (status = 400, description = "Invalid request body."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Playbook"
)]
#[instrument(skip(body), fields(question_len = body.question.len()))]
pub async fn post_playbook_generate_rule(
    Json(body): Json<GenerateRuleRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    if body.question.trim().is_empty() || body.clause_id.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "question and clause_id must not be empty".to_string(),
        ));
    }

    let api_key = std::env::var("OPENAI_API_KEY").map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            "OPENAI_API_KEY is not configured".to_string(),
        )
    })?;

    let playbook = fs::read_to_string("playbook/playbook.json")
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook/playbook.json: {err}"),
            )
        })?;

    let schema_template = json!({
      "clause_id": body.clause_id,
      "name": "<concise rule title>",
      "positions": {
        "preferred": "<standard position text>",
        "fallback_1": "<fallback position text>",
        "fallback_2": "<optional additional fallback>"
      },
      "red_line": "<what must never be accepted>",
      "escalation_trigger": "<when to escalate to legal counsel>",
      "always_escalate": false,
      "keywords": ["<keyword1>", "<keyword2>"],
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
        "approved_by": "Legal Counsel",
        "pending_evolve": false
      }
    });

    let prompt = format!(
        "You are a legal playbook assistant. Based on the user's question and the AI's previous response, generate a NEW playbook rule to fill the identified gap.\n\n\
         Return ONLY a single JSON object with this exact shape (no markdown fences):\n{schema}\n\n\
         RULES:\n\
         - Use the provided clause_id exactly as given.\n\
         - The rule must address the gap identified by the user's question and the AI response.\n\
         - Study the style, tone, and structure of the existing playbook rules below.\n\
         - Positions should be practical contract language, not vague statements.\n\
         - red_line must be specific and actionable.\n\
         - escalation_trigger must describe the exact condition that triggers escalation.\n\
         - always_escalate should be true only if this rule ALWAYS requires legal counsel review.\n\
         - keywords should be 3-8 relevant search terms someone would use to find this rule.\n\
         - negotiation_history should contain 1-2 realistic past negotiation examples relevant to this clause, or an empty array [] if none are appropriate.\n\
         - fallback_2 is optional; omit the key if not needed.\n\
         - Populate ALL fields with rich, specific content. Do not return empty strings for required fields.\n\n\
         EXISTING PLAYBOOK RULES (for style reference):\n{playbook}\n\n\
         USER QUESTION:\n{q}\n\n\
         AI RESPONSE (identified gap/red line):\n{ai}\n\n\
         Generate the new rule now.",
        schema = serde_json::to_string_pretty(&schema_template).unwrap_or_default(),
        playbook = playbook,
        q = body.question,
        ai = body.ai_response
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
        warn!(status = %status, "OpenAI API returned an error");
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

    if !parsed.is_object() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "OpenAI output must be a single JSON object, not an array".to_string(),
        ));
    }

    // Validate required fields
    let obj = parsed.as_object().unwrap();
    let required = ["clause_id", "name", "positions", "red_line"];
    for field in &required {
        if !obj.contains_key(*field) {
            return Err((
                StatusCode::BAD_GATEWAY,
                format!("generated rule is missing required field: {field}"),
            ));
        }
    }

    info!(clause_id = %body.clause_id, "generated new playbook rule");
    Ok(Json(parsed))
}

#[derive(Deserialize, ToSchema)]
pub struct GenerateRuleCustomRequest {
    pub prompt: String,
    pub clause_id: String,
    pub current_rule: Option<Value>,
}

#[utoipa::path(
    post,
    path = "/playbook/generate-rule-custom",
    request_body = GenerateRuleCustomRequest,
    responses(
        (status = 200, description = "Generated playbook rule JSON.", body = Value),
        (status = 400, description = "Invalid request body."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Playbook"
)]
#[instrument(skip(body), fields(prompt_len = body.prompt.len()))]
pub async fn post_playbook_generate_rule_custom(
    Json(body): Json<GenerateRuleCustomRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    if body.prompt.trim().is_empty() || body.clause_id.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "prompt and clause_id must not be empty".to_string(),
        ));
    }

    let api_key = std::env::var("OPENAI_API_KEY").map_err(|_| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            "OPENAI_API_KEY is not configured".to_string(),
        )
    })?;

    let playbook = fs::read_to_string("playbook/playbook.json")
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook/playbook.json: {err}"),
            )
        })?;

    let schema_template = json!({
      "clause_id": body.clause_id,
      "name": "<concise rule title>",
      "positions": {
        "preferred": "<standard position text>",
        "fallback_1": "<fallback position text>",
        "fallback_2": "<optional additional fallback>"
      },
      "red_line": "<what must never be accepted>",
      "escalation_trigger": "<when to escalate to legal counsel>",
      "always_escalate": false,
      "keywords": ["<keyword1>", "<keyword2>"],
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
        "approved_by": "Legal Counsel",
        "pending_evolve": false
      }
    });

    let edit_context = match &body.current_rule {
        Some(rule) => format!("\n\nCURRENT RULE TO IMPROVE:\n{}", serde_json::to_string_pretty(rule).unwrap_or_default()),
        None => String::new(),
    };

    let prompt = format!(
        "You are a legal playbook assistant. Generate a playbook rule based on the lawyer's instructions below.\n\n\
         Return ONLY a single JSON object with this exact shape (no markdown fences):\n{schema}\n\n\
         RULES:\n\
         - Use the provided clause_id exactly as given.\n\
         - The rule must follow the lawyer's instructions precisely.\n\
         - Study the style, tone, and structure of the existing playbook rules below.\n\
         - Positions should be practical contract language, not vague statements.\n\
         - red_line must be specific and actionable.\n\
         - escalation_trigger must describe the exact condition that triggers escalation.\n\
         - always_escalate should be true only if this rule ALWAYS requires legal counsel review.\n\
         - keywords should be 3-8 relevant search terms someone would use to find this rule.\n\
         - negotiation_history should contain 1-2 realistic past negotiation examples relevant to this clause, or an empty array [] if none are appropriate.\n\
         - fallback_2 is optional; omit the key if not needed.\n\
         - Populate ALL fields with rich, specific content. Do not return empty strings for required fields.\n\n\
         EXISTING PLAYBOOK RULES (for style reference):\n{playbook}{edit_context}\n\n\
         LAWYER'S INSTRUCTIONS:\n{prompt}\n\n\
         Generate the rule now.",
        schema = serde_json::to_string_pretty(&schema_template).unwrap_or_default(),
        playbook = playbook,
        edit_context = edit_context,
        prompt = body.prompt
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
        warn!(status = %status, "OpenAI API returned an error");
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

    if !parsed.is_object() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "OpenAI output must be a single JSON object, not an array".to_string(),
        ));
    }

    let obj = parsed.as_object().unwrap();
    let required = ["clause_id", "name", "positions", "red_line"];
    for field in &required {
        if !obj.contains_key(*field) {
            return Err((
                StatusCode::BAD_GATEWAY,
                format!("generated rule is missing required field: {field}"),
            ));
        }
    }

    info!(clause_id = %body.clause_id, "generated custom playbook rule");
    Ok(Json(parsed))
}

#[utoipa::path(
    delete,
    path = "/playbook/{clause_id}",
    params(
        ("clause_id" = String, Path, description = "Clause ID of the rule to delete")
    ),
    responses(
        (status = 204, description = "Rule deleted successfully."),
        (status = 404, description = "Rule not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn delete_playbook_rule(
    axum::extract::Path(clause_id): axum::extract::Path<String>,
) -> Result<StatusCode, (StatusCode, String)> {
    if clause_id.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "clause_id must not be empty".to_string(),
        ));
    }

    let current_raw = fs::read_to_string("playbook/playbook.json")
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to read playbook JSON file: {err}"),
            )
        })?;

    let current: Value = serde_json::from_str(&current_raw).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("existing playbook JSON is invalid: {err}"),
        )
    })?;

    let mut current_arr = match current {
        Value::Array(arr) => arr,
        _ => {
            return Err((
                StatusCode::BAD_REQUEST,
                "existing playbook JSON must be an array".to_string(),
            ));
        }
    };

    let original_len = current_arr.len();
    current_arr.retain(|entry| {
        clause_id_from_entry(entry)
            .map(|id| id != clause_id)
            .unwrap_or(true)
    });

    if current_arr.len() == original_len {
        return Err((
            StatusCode::NOT_FOUND,
            format!("rule with clause_id `{clause_id}` not found"),
        ));
    }

    let previous: Value = serde_json::from_str(&current_raw).unwrap_or(Value::Array(Vec::new()));
    let current = Value::Array(current_arr);

    let serialized = serde_json::to_string_pretty(&current).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize updated playbook JSON: {err}"),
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

    write_playbook_change_history(&previous, &current, "delete").await?;

    info!(clause_id = %clause_id, "deleted playbook rule");
    Ok(StatusCode::NO_CONTENT)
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
