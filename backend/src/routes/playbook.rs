use axum::{
    Json,
    extract::{Multipart, Path, Query},
    http::StatusCode,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::collections::{BTreeMap, HashMap, HashSet};
use tokio::{fs, io::AsyncWriteExt, process::Command};
use tracing::{info, instrument, warn};
use utoipa::{IntoParams, ToSchema};

use crate::routes::evolve::run_evolve_analysis;

#[derive(Deserialize, ToSchema)]
pub struct ClauseApprovalRequest {
    pub approved_by: Option<String>,
}

#[derive(Debug, Deserialize, IntoParams)]
pub struct HistoryQuery {
    pub from: Option<String>,
    pub to: Option<String>,
}

#[derive(Serialize, ToSchema)]
pub struct ClauseHistoryResponse {
    pub history: Vec<Value>,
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

    fs::write(&pdf_path, &pdf).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to write uploaded PDF: {err}"),
        )
    })?;

    let process_result: Result<Value, (StatusCode, String)> = async {
        let extracted = extract_pdf_text(&pdf_path, &raw_txt_path, &pdf).await?;
        let cleaned = clean_extracted_text(&extracted);
        let mut playbook_json = build_playbook_json_with_openai(&cleaned).await?;
        normalize_playbook_value(&mut playbook_json);
        write_raw_source_segments(&playbook_json, &cleaned).await?;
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
    let _ = run_evolve_analysis().await;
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

async fn extract_pdf_text(
    pdf_path: &str,
    raw_txt_path: &str,
    pdf_bytes: &[u8],
) -> Result<String, (StatusCode, String)> {
    match Command::new("pdftotext")
        .arg(pdf_path)
        .arg(raw_txt_path)
        .output()
        .await
    {
        Ok(output) if output.status.success() => {
            fs::read_to_string(raw_txt_path).await.map_err(|err| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("failed to read extracted text: {err}"),
                )
            })
        }
        Ok(output) => {
            warn!(
                stderr = %String::from_utf8_lossy(&output.stderr).trim(),
                "pdftotext failed; falling back to Rust PDF extraction"
            );
            extract_pdf_text_from_bytes(pdf_bytes).map_err(|err| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("failed to extract PDF text: {err}"),
                )
            })
        }
        Err(err) => {
            warn!(%err, "pdftotext unavailable; falling back to Rust PDF extraction");
            extract_pdf_text_from_bytes(pdf_bytes).map_err(|fallback_err| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    format!("failed to extract PDF text: {fallback_err}"),
                )
            })
        }
    }
}

fn extract_pdf_text_from_bytes(pdf_bytes: &[u8]) -> Result<String, String> {
    pdf_extract::extract_text_from_mem(pdf_bytes).map_err(|err| err.to_string())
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

    let mut current = Value::Array(current_arr);
    normalize_playbook_value(&mut current);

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
    let _ = run_evolve_analysis().await;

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
    path = "/playbook",
    responses(
        (status = 200, description = "All clauses with computed dashboard status.", body = Vec<Value>),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_playbook() -> Result<Json<Value>, (StatusCode, String)> {
    let mut clauses = read_playbook_array().await?;
    for clause in &mut clauses {
        add_computed_status(clause);
    }
    clauses.sort_by(sort_clause_dashboard);
    Ok(Json(Value::Array(clauses)))
}

#[utoipa::path(
    get,
    path = "/playbook/{clause_id}",
    params(("clause_id" = String, Path, description = "Clause ID")),
    responses(
        (status = 200, description = "Clause with raw source segment.", body = Value),
        (status = 404, description = "Clause not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_playbook_clause(
    Path(clause_id): Path<String>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let clauses = read_playbook_array().await?;
    let mut clause = clauses
        .into_iter()
        .find(|entry| entry.get("clause_id").and_then(Value::as_str) == Some(clause_id.as_str()))
        .ok_or((StatusCode::NOT_FOUND, "clause not found".to_string()))?;

    let raw_segments = read_raw_source_segments().await?;
    let raw_source_segment = raw_segments
        .get(&clause_id)
        .and_then(Value::as_str)
        .unwrap_or("No source text available")
        .to_string();

    add_computed_status(&mut clause);
    if let Some(object) = clause.as_object_mut() {
        object.insert(
            "raw_source_segment".to_string(),
            Value::String(raw_source_segment),
        );
    }
    Ok(Json(clause))
}

#[utoipa::path(
    get,
    path = "/playbook/review",
    responses(
        (status = 200, description = "Clauses sorted for lawyer review.", body = Vec<Value>),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_playbook_review() -> Result<Json<Value>, (StatusCode, String)> {
    let mut clauses = read_playbook_array().await?;
    clauses.sort_by(sort_clause_review);
    Ok(Json(Value::Array(clauses)))
}

#[utoipa::path(
    patch,
    path = "/playbook/{clause_id}",
    params(("clause_id" = String, Path, description = "Clause ID")),
    request_body = Value,
    responses(
        (status = 200, description = "Clause partially updated.", body = Value),
        (status = 400, description = "Invalid patch body."),
        (status = 404, description = "Clause not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument(skip(body))]
pub async fn patch_playbook_clause(
    Path(clause_id): Path<String>,
    Json(body): Json<Value>,
) -> Result<Json<Value>, (StatusCode, String)> {
    if !body.is_object() {
        return Err((
            StatusCode::BAD_REQUEST,
            "clause patch body must be a JSON object".to_string(),
        ));
    }

    let mut clauses = read_playbook_array().await?;
    let idx = find_clause_index(&clauses, &clause_id)?;
    deep_merge(&mut clauses[idx], &body);
    increment_meta_version(&mut clauses[idx]);
    set_meta_string(&mut clauses[idx], "review_status", "pending");
    normalize_clause(&mut clauses[idx]);
    let updated = clauses[idx].clone();
    write_playbook_array(&clauses, "clause_patch").await?;
    if body.get("negotiation_history").is_some() {
        let _ = run_evolve_analysis().await;
    }
    Ok(Json(updated))
}

#[utoipa::path(
    post,
    path = "/playbook/{clause_id}/approve",
    params(("clause_id" = String, Path, description = "Clause ID")),
    request_body = ClauseApprovalRequest,
    responses(
        (status = 200, description = "Clause approved.", body = Value),
        (status = 404, description = "Clause not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument(skip(body))]
pub async fn approve_playbook_clause(
    Path(clause_id): Path<String>,
    body: Option<Json<ClauseApprovalRequest>>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let approved_by = body
        .and_then(|Json(body)| body.approved_by)
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| "lawyer".to_string());
    let mut clauses = read_playbook_array().await?;
    let idx = find_clause_index(&clauses, &clause_id)?;
    append_clause_history_entry(&mut clauses[idx], &approved_by, "edit");
    set_meta_string(&mut clauses[idx], "review_status", "approved");
    set_meta_string(&mut clauses[idx], "approved_by", &approved_by);
    normalize_clause(&mut clauses[idx]);
    let updated = clauses[idx].clone();
    write_playbook_array(&clauses, "clause_approve").await?;
    Ok(Json(updated))
}

#[utoipa::path(
    get,
    path = "/playbook/{clause_id}/history",
    params(
        ("clause_id" = String, Path, description = "Clause ID"),
        HistoryQuery
    ),
    responses(
        (status = 200, description = "Clause history entries oldest first.", body = ClauseHistoryResponse),
        (status = 404, description = "Clause not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn get_clause_history(
    Path(clause_id): Path<String>,
    Query(query): Query<HistoryQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let clauses = read_playbook_array().await?;
    let clause = clauses
        .iter()
        .find(|entry| entry.get("clause_id").and_then(Value::as_str) == Some(clause_id.as_str()))
        .ok_or((StatusCode::NOT_FOUND, "clause not found".to_string()))?;
    let mut history = clause
        .get("history")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    history
        .retain(|entry| history_entry_in_range(entry, query.from.as_deref(), query.to.as_deref()));
    Ok(Json(Value::Array(history)))
}

#[utoipa::path(
    post,
    path = "/playbook/{clause_id}/restore/{version}",
    params(
        ("clause_id" = String, Path, description = "Clause ID"),
        ("version" = u64, Path, description = "Version to restore")
    ),
    responses(
        (status = 200, description = "Clause restored to historical snapshot.", body = Value),
        (status = 404, description = "Clause or version not found."),
        (status = 500, description = "Server-side processing failure.")
    ),
    tag = "Playbook"
)]
#[instrument]
pub async fn restore_clause_version(
    Path((clause_id, version)): Path<(String, u64)>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let mut clauses = read_playbook_array().await?;
    let idx = find_clause_index(&clauses, &clause_id)?;
    let snapshot = clauses[idx]
        .get("history")
        .and_then(Value::as_array)
        .and_then(|history| {
            history
                .iter()
                .find(|entry| entry.get("version").and_then(Value::as_u64) == Some(version))
        })
        .and_then(|entry| entry.get("fields_snapshot"))
        .cloned()
        .ok_or((
            StatusCode::NOT_FOUND,
            "history version not found".to_string(),
        ))?;

    let existing_history = clauses[idx]
        .get("history")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    append_clause_history_entry(&mut clauses[idx], "lawyer", "restore");
    let appended_history = clauses[idx]
        .get("history")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or(existing_history);

    if let (Some(clause), Some(snapshot_object)) =
        (clauses[idx].as_object_mut(), snapshot.as_object())
    {
        for (key, value) in snapshot_object {
            if key != "history" {
                clause.insert(key.clone(), value.clone());
            }
        }
        clause.insert("history".to_string(), Value::Array(appended_history));
    }
    increment_meta_version(&mut clauses[idx]);
    set_meta_string(&mut clauses[idx], "review_status", "approved");
    normalize_clause(&mut clauses[idx]);
    let updated = clauses[idx].clone();
    write_playbook_array(&clauses, "clause_restore").await?;
    Ok(Json(updated))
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

async fn read_playbook_array() -> Result<Vec<Value>, (StatusCode, String)> {
    let mut value = read_playbook_or_null().await?;
    normalize_playbook_value(&mut value);
    match value {
        Value::Array(clauses) => Ok(clauses),
        Value::Null => Ok(Vec::new()),
        _ => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            "playbook JSON must be an array".to_string(),
        )),
    }
}

async fn write_playbook_array(
    clauses: &[Value],
    operation: &str,
) -> Result<(), (StatusCode, String)> {
    fs::create_dir_all("playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to create playbook directory: {err}"),
        )
    })?;
    let previous = read_playbook_or_null().await?;
    let current = Value::Array(clauses.to_vec());
    let serialized = serde_json::to_string_pretty(&current).map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to serialize playbook JSON: {err}"),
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
    write_playbook_change_history(&previous, &current, operation).await
}

fn find_clause_index(clauses: &[Value], clause_id: &str) -> Result<usize, (StatusCode, String)> {
    clauses
        .iter()
        .position(|entry| entry.get("clause_id").and_then(Value::as_str) == Some(clause_id))
        .ok_or((StatusCode::NOT_FOUND, "clause not found".to_string()))
}

fn normalize_playbook_value(value: &mut Value) {
    match value {
        Value::Object(_) => {
            let mut wrapped = Value::Array(vec![value.take()]);
            normalize_playbook_value(&mut wrapped);
            *value = wrapped;
        }
        Value::Array(clauses) => {
            for clause in clauses {
                normalize_clause(clause);
            }
        }
        _ => {}
    }
}

fn normalize_clause(clause: &mut Value) {
    let low_confidence = is_clause_low_confidence(clause);
    let Some(object) = clause.as_object_mut() else {
        return;
    };
    object.insert("low_confidence".to_string(), Value::Bool(low_confidence));
    object
        .entry("history".to_string())
        .or_insert_with(|| Value::Array(Vec::new()));

    let meta = object
        .entry("meta".to_string())
        .or_insert_with(|| Value::Object(Map::new()));
    if let Some(meta_object) = meta.as_object_mut() {
        meta_object
            .entry("version".to_string())
            .or_insert_with(|| Value::Number(1.into()));
        meta_object
            .entry("review_status".to_string())
            .or_insert_with(|| Value::String("pending".to_string()));
        meta_object
            .entry("pending_evolve".to_string())
            .or_insert(Value::Bool(false));
    }
}

fn is_clause_low_confidence(clause: &Value) -> bool {
    fn non_empty_string(value: Option<&Value>) -> bool {
        value
            .and_then(Value::as_str)
            .is_some_and(|s| !s.trim().is_empty())
    }

    let positions = clause.get("positions");
    let has_positions = non_empty_string(positions.and_then(|p| p.get("preferred")))
        && non_empty_string(positions.and_then(|p| p.get("fallback_1")))
        && non_empty_string(positions.and_then(|p| p.get("fallback_2")));
    let has_required_strings = non_empty_string(clause.get("red_line"))
        && non_empty_string(clause.get("escalation_trigger"));
    let has_always_escalate = clause
        .get("always_escalate")
        .and_then(Value::as_bool)
        .is_some();
    let has_keywords = clause
        .get("keywords")
        .and_then(Value::as_array)
        .is_some_and(|values| !values.is_empty());

    !(has_positions && has_required_strings && has_always_escalate && has_keywords)
}

fn add_computed_status(clause: &mut Value) {
    let status = compute_clause_status(clause);
    if let Some(object) = clause.as_object_mut() {
        object.insert("status".to_string(), Value::String(status.to_string()));
    }
}

fn compute_clause_status(clause: &Value) -> &'static str {
    if clause
        .get("meta")
        .and_then(|meta| meta.get("review_status"))
        .and_then(Value::as_str)
        == Some("pending")
    {
        return "review pending";
    }
    if clause
        .get("meta")
        .and_then(|meta| meta.get("pending_evolve"))
        .and_then(Value::as_bool)
        == Some(true)
    {
        return "evolve suggestion";
    }
    if clause.get("always_escalate").and_then(Value::as_bool) == Some(true) {
        return "escalated";
    }
    "ok"
}

fn sort_clause_dashboard(a: &Value, b: &Value) -> std::cmp::Ordering {
    let a_open = compute_clause_status(a) != "ok";
    let b_open = compute_clause_status(b) != "ok";
    b_open
        .cmp(&a_open)
        .then_with(|| clause_name(a).cmp(&clause_name(b)))
}

fn sort_clause_review(a: &Value, b: &Value) -> std::cmp::Ordering {
    let rank = |clause: &Value| {
        let pending = clause
            .get("meta")
            .and_then(|meta| meta.get("review_status"))
            .and_then(Value::as_str)
            != Some("approved");
        let low = clause
            .get("low_confidence")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        match (pending, low) {
            (true, true) => 0,
            (true, false) => 1,
            (false, _) => 2,
        }
    };
    rank(a)
        .cmp(&rank(b))
        .then_with(|| clause_name(a).cmp(&clause_name(b)))
}

fn clause_name(clause: &Value) -> String {
    clause
        .get("name")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_ascii_lowercase()
}

fn deep_merge(target: &mut Value, patch: &Value) {
    match (target, patch) {
        (Value::Object(target_object), Value::Object(patch_object)) => {
            for (key, value) in patch_object {
                if key == "clause_id" {
                    continue;
                }
                match (target_object.get_mut(key), value) {
                    (Some(existing @ Value::Object(_)), Value::Object(_)) => {
                        deep_merge(existing, value);
                    }
                    _ => {
                        target_object.insert(key.clone(), value.clone());
                    }
                }
            }
        }
        (target, patch) => *target = patch.clone(),
    }
}

fn increment_meta_version(clause: &mut Value) {
    let Some(object) = clause.as_object_mut() else {
        return;
    };
    let meta = object
        .entry("meta".to_string())
        .or_insert_with(|| Value::Object(Map::new()));
    let Some(meta_object) = meta.as_object_mut() else {
        return;
    };
    let next = meta_object
        .get("version")
        .and_then(Value::as_u64)
        .unwrap_or(1)
        + 1;
    meta_object.insert("version".to_string(), Value::Number(next.into()));
}

fn set_meta_string(clause: &mut Value, key: &str, value: &str) {
    let Some(object) = clause.as_object_mut() else {
        return;
    };
    let meta = object
        .entry("meta".to_string())
        .or_insert_with(|| Value::Object(Map::new()));
    if let Some(meta_object) = meta.as_object_mut() {
        meta_object.insert(key.to_string(), Value::String(value.to_string()));
    }
}

fn append_clause_history_entry(clause: &mut Value, approved_by: &str, action: &str) {
    let version = clause
        .get("meta")
        .and_then(|meta| meta.get("version"))
        .and_then(Value::as_u64)
        .unwrap_or(1);
    let snapshot = snapshot_clause_fields(clause);
    let entry = json!({
        "version": version,
        "fields_snapshot": snapshot,
        "approved_by": approved_by,
        "timestamp": Utc::now().to_rfc3339(),
        "action": action
    });
    if let Some(object) = clause.as_object_mut() {
        let history = object
            .entry("history".to_string())
            .or_insert_with(|| Value::Array(Vec::new()));
        if let Some(history_array) = history.as_array_mut() {
            history_array.push(entry);
        }
    }
}

fn snapshot_clause_fields(clause: &Value) -> Value {
    let mut snapshot = clause.clone();
    if let Some(object) = snapshot.as_object_mut() {
        object.remove("history");
        object.remove("status");
        object.remove("raw_source_segment");
    }
    snapshot
}

fn history_entry_in_range(entry: &Value, from: Option<&str>, to: Option<&str>) -> bool {
    let timestamp = entry.get("timestamp").and_then(Value::as_str).unwrap_or("");
    if let Some(from) = from {
        if timestamp < from {
            return false;
        }
    }
    if let Some(to) = to {
        if timestamp > to {
            return false;
        }
    }
    true
}

async fn read_raw_source_segments() -> Result<Value, (StatusCode, String)> {
    match fs::read_to_string("playbook/raw_source_segments.json").await {
        Ok(content) => serde_json::from_str(&content).map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("raw source segment store is invalid: {err}"),
            )
        }),
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(Value::Object(Map::new())),
        Err(err) => Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to read raw source segment store: {err}"),
        )),
    }
}

async fn write_raw_source_segments(
    playbook: &Value,
    raw_text: &str,
) -> Result<(), (StatusCode, String)> {
    let mut segments = Map::new();
    if let Some(clauses) = playbook.as_array() {
        for clause in clauses {
            if let Some(clause_id) = clause.get("clause_id").and_then(Value::as_str) {
                segments.insert(
                    clause_id.to_string(),
                    Value::String(extract_raw_segment_for_clause(clause, raw_text)),
                );
            }
        }
    }
    fs::write(
        "playbook/raw_source_segments.json",
        serde_json::to_string_pretty(&Value::Object(segments)).unwrap_or_else(|_| "{}".to_string()),
    )
    .await
    .map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to write raw source segment store: {err}"),
        )
    })
}

fn extract_raw_segment_for_clause(clause: &Value, raw_text: &str) -> String {
    let name = clause.get("name").and_then(Value::as_str).unwrap_or("");
    if name.is_empty() {
        return raw_text.to_string();
    }
    let lower_raw = raw_text.to_ascii_lowercase();
    let lower_name = name.to_ascii_lowercase();
    if let Some(start) = lower_raw.find(&lower_name) {
        let end = (start + 2_000).min(raw_text.len());
        return raw_text[start..end].trim().to_string();
    }
    raw_text.to_string()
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

        let reference = clause_index_by_id
            .get(clause_id)
            .and_then(|existing_idx| current_arr.get(*existing_idx))
            .or(template);
        if let Some(reference) = reference {
            if !json_structure_matches(reference, entry) {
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

#[cfg(test)]
mod tests {
    use super::*;

    fn complete_clause() -> Value {
        json!({
            "clause_id": "C01",
            "name": "Liability",
            "positions": {
                "preferred": "100% cap",
                "fallback_1": "150% cap",
                "fallback_2": "200% cap"
            },
            "red_line": "No uncapped liability",
            "escalation_trigger": "unlimited liability",
            "always_escalate": false,
            "keywords": ["liability"],
            "negotiation_history": [],
            "meta": { "version": 1, "review_status": "pending", "pending_evolve": false }
        })
    }

    #[test]
    fn normalize_clause_adds_review_history_and_confidence_fields() {
        let mut clause = complete_clause();
        normalize_clause(&mut clause);

        assert_eq!(clause["low_confidence"], Value::Bool(false));
        assert_eq!(clause["history"], Value::Array(Vec::new()));
        assert_eq!(
            clause["meta"]["review_status"],
            Value::String("pending".to_string())
        );
    }

    #[test]
    fn missing_required_field_sets_low_confidence() {
        let mut clause = complete_clause();
        clause.as_object_mut().unwrap().remove("red_line");
        normalize_clause(&mut clause);

        assert_eq!(clause["low_confidence"], Value::Bool(true));
    }

    #[test]
    fn review_sort_prioritizes_low_confidence_pending() {
        let mut low = complete_clause();
        low["name"] = Value::String("B".to_string());
        low["low_confidence"] = Value::Bool(true);
        let mut approved = complete_clause();
        approved["name"] = Value::String("A".to_string());
        approved["meta"]["review_status"] = Value::String("approved".to_string());
        let mut pending = complete_clause();
        pending["name"] = Value::String("C".to_string());
        pending["low_confidence"] = Value::Bool(false);

        let mut clauses = vec![approved, pending, low];
        clauses.sort_by(sort_clause_review);

        assert_eq!(clauses[0]["name"], Value::String("B".to_string()));
        assert_eq!(clauses[1]["name"], Value::String("C".to_string()));
        assert_eq!(clauses[2]["name"], Value::String("A".to_string()));
    }

    #[test]
    fn approval_history_snapshots_prior_clause_fields() {
        let mut clause = complete_clause();
        append_clause_history_entry(&mut clause, "Ada", "edit");

        let history = clause["history"].as_array().unwrap();
        assert_eq!(history.len(), 1);
        assert_eq!(history[0]["approved_by"], Value::String("Ada".to_string()));
        assert_eq!(
            history[0]["fields_snapshot"]["red_line"],
            Value::String("No uncapped liability".to_string())
        );
    }

    #[test]
    fn partial_merge_updates_nested_fields_without_replacing_siblings() {
        let mut clause = complete_clause();
        deep_merge(
            &mut clause,
            &json!({ "positions": { "preferred": "50% cap" }}),
        );

        assert_eq!(
            clause["positions"]["preferred"],
            Value::String("50% cap".to_string())
        );
        assert_eq!(
            clause["positions"]["fallback_1"],
            Value::String("150% cap".to_string())
        );
    }

    #[test]
    fn rust_pdf_fallback_extracts_text_without_pdftotext_binary() {
        let pdf_bytes = include_bytes!("../../../Playbook.pdf");
        let extracted = extract_pdf_text_from_bytes(pdf_bytes).expect("PDF text fallback works");

        assert!(extracted.len() > 100);
    }
}
