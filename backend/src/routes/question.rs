use axum::{Json, extract::Query, http::StatusCode};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use tokio::fs;
use tracing::{info, instrument, warn};
use utoipa::ToSchema;

#[derive(Deserialize)]
pub struct QuestionParams {
    pub q: Option<String>,
}

#[derive(Deserialize, Serialize, Clone, ToSchema)]
pub struct ChatTurn {
    pub role: String,
    pub content: String,
}

#[derive(Deserialize, Serialize, ToSchema)]
pub struct QuestionRequest {
    pub q: String,
    pub history: Option<Vec<ChatTurn>>,
}

#[derive(Deserialize, Serialize, ToSchema)]
pub struct QuestionAnswer {
    pub answer: String,
    pub clause_ref: String,
    pub position_used: String,
    pub escalation_required: bool,
    pub next_action: String,
}

#[utoipa::path(
    get,
    path = "/question",
    params(("q" = Option<String>, Query, description = "User question to be answered using the playbook")),
    responses(
        (status = 200, description = "Structured answer generated from playbook context.", body = QuestionAnswer),
        (status = 400, description = "Missing or empty query parameter."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Question"
)]
#[instrument(skip(params), fields(question_len = params.q.as_deref().unwrap_or("").len()))]
pub async fn get_question(
    Query(params): Query<QuestionParams>,
) -> Result<(StatusCode, Json<QuestionAnswer>), (StatusCode, String)> {
    let q = params.q.unwrap_or_default();
    answer_question(QuestionRequest { q, history: None }).await
}

#[utoipa::path(
    post,
    path = "/question",
    request_body = QuestionRequest,
    responses(
        (status = 200, description = "Structured answer generated from playbook context.", body = QuestionAnswer),
        (status = 400, description = "Missing or empty question."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Question"
)]
#[instrument(skip(body), fields(question_len = body.q.len()))]
pub async fn post_question(
    Json(body): Json<QuestionRequest>,
) -> Result<(StatusCode, Json<QuestionAnswer>), (StatusCode, String)> {
    answer_question(body).await
}

async fn answer_question(
    body: QuestionRequest,
) -> Result<(StatusCode, Json<QuestionAnswer>), (StatusCode, String)> {
    if body.q.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "question `q` must not be empty".to_string(),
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

    let history = body
        .history
        .unwrap_or_default()
        .into_iter()
        .rev()
        .take(10)
        .collect::<Vec<_>>()
        .into_iter()
        .rev()
        .map(|turn| format!("{}: {}", turn.role, turn.content))
        .collect::<Vec<_>>()
        .join("\n");

    let prompt = format!(
        "You answer business contract questions from the playbook only.\n\
         Return only JSON with this exact shape:\n\
         {{\"answer\":\"plain-language answer ending with an action statement\",\"clause_ref\":\"clause ID and name\",\"position_used\":\"preferred|fallback_1|fallback_2\",\"escalation_required\":false,\"next_action\":\"one-sentence instruction\"}}\n\
         Rules:\n\
         - Use prior history when it changes what the follow-up question means.\n\
         - If escalation is required, set escalation_required true and start answer with `⚠ ESCALATION REQUIRED:`.\n\
         - No markdown fences and no text outside the JSON object.\n\n\
         RECENT HISTORY:\n{history}\n\n\
         PLAYBOOK:\n{playbook}\n\n\
         QUESTION:\n{}",
        body.q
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

    let value: Value = response.json().await.map_err(|err| {
        (
            StatusCode::BAD_GATEWAY,
            format!("failed to decode OpenAI response: {err}"),
        )
    })?;

    let answer = extract_output_text(&value).unwrap_or_default();
    if answer.trim().is_empty() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "OpenAI response did not contain text output".to_string(),
        ));
    }

    let cleaned_answer = strip_code_fences(answer.trim());
    let mut structured: QuestionAnswer = serde_json::from_str(cleaned_answer).map_err(|err| {
        (
            StatusCode::BAD_GATEWAY,
            format!("OpenAI output was not valid answer JSON: {err}"),
        )
    })?;

    let playbook_value: Value = serde_json::from_str(&playbook).unwrap_or(Value::Null);
    enforce_escalation_override(&mut structured, &playbook_value, &body.q);

    info!("question answered");
    Ok((StatusCode::OK, Json(structured)))
}

fn enforce_escalation_override(answer: &mut QuestionAnswer, playbook: &Value, question: &str) {
    let matched = find_matched_clause(playbook, &answer.clause_ref);
    let Some(clause) = matched else {
        return;
    };
    let always_escalate = clause
        .get("always_escalate")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    let trigger = clause
        .get("escalation_trigger")
        .and_then(Value::as_str)
        .unwrap_or("");
    let trigger_match = !trigger.is_empty()
        && question
            .to_ascii_lowercase()
            .contains(&trigger.to_ascii_lowercase());
    if always_escalate || trigger_match {
        answer.escalation_required = true;
        if !answer.answer.starts_with("⚠ ESCALATION REQUIRED:") {
            answer.answer = format!(
                "⚠ ESCALATION REQUIRED: Legal Counsel must review before you proceed.\n\n{}",
                answer.answer
            );
        }
        if answer.next_action.trim().is_empty() {
            answer.next_action = "Escalate this to Legal Counsel before responding.".to_string();
        }
    }
}

fn find_matched_clause<'a>(playbook: &'a Value, clause_ref: &str) -> Option<&'a Value> {
    let clauses = playbook.as_array()?;
    let lower_ref = clause_ref.to_ascii_lowercase();
    clauses.iter().find(|clause| {
        clause
            .get("clause_id")
            .and_then(Value::as_str)
            .is_some_and(|id| lower_ref.contains(&id.to_ascii_lowercase()))
            || clause
                .get("name")
                .and_then(Value::as_str)
                .is_some_and(|name| lower_ref.contains(&name.to_ascii_lowercase()))
    })
}

fn extract_output_text(value: &Value) -> Option<String> {
    value
        .get("output_text")
        .and_then(Value::as_str)
        .map(str::to_owned)
        .or_else(|| {
            value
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

fn strip_code_fences(raw: &str) -> &str {
    if let Some(stripped) = raw
        .strip_prefix("```json")
        .and_then(|s| s.strip_suffix("```"))
    {
        return stripped.trim();
    }
    if let Some(stripped) = raw.strip_prefix("```").and_then(|s| s.strip_suffix("```")) {
        return stripped.trim();
    }
    raw
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escalation_override_prefixes_answer_for_always_escalate_clause() {
        let playbook = json!([{
            "clause_id": "C01",
            "name": "Liability",
            "always_escalate": true,
            "escalation_trigger": "uncapped"
        }]);
        let mut answer = QuestionAnswer {
            answer: "Use fallback.".to_string(),
            clause_ref: "C01 Liability".to_string(),
            position_used: "fallback_1".to_string(),
            escalation_required: false,
            next_action: "Ask Legal.".to_string(),
        };

        enforce_escalation_override(&mut answer, &playbook, "Can we accept this?");

        assert!(answer.escalation_required);
        assert!(answer.answer.starts_with("⚠ ESCALATION REQUIRED:"));
    }
}
