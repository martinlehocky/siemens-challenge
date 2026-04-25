use axum::{Json, extract::Query, http::StatusCode};
use serde::{Deserialize, Serialize};
use serde_json::json;
use tokio::fs;
use tracing::{info, instrument, warn};
use utoipa::ToSchema;

#[derive(Deserialize)]
pub struct QuestionParams {
    pub q: String,
}

#[derive(Serialize, ToSchema)]
#[serde(rename_all = "lowercase")]
pub enum Applicability {
    Yes,
    No,
    Maybe,
    NA,
}

impl<'de> serde::Deserialize<'de> for Applicability {
    fn deserialize<D>(deserializer: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        let s = String::deserialize(deserializer)?;
        match s.as_str() {
            "yes" => Ok(Applicability::Yes),
            "no" => Ok(Applicability::No),
            "maybe" => Ok(Applicability::Maybe),
            "na" | "NA" | "n/a" | "N/A" => Ok(Applicability::NA),
            _ => Err(serde::de::Error::unknown_variant(
                &s,
                &["yes", "no", "maybe", "na"],
            )),
        }
    }
}

#[derive(Deserialize, Serialize, ToSchema)]
pub struct QuestionAssessment {
    pub applicable: Applicability,
    pub reference: String,
    pub description: String,
}

#[utoipa::path(
    get,
    path = "/question",
    params(
        ("q" = String, Query, description = "User question to be answered using the playbook")
    ),
    responses(
        (status = 200, description = "Structured assessment generated from the playbook context.", body = QuestionAssessment),
        (status = 400, description = "Missing or empty query parameter."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Question"
)]
#[instrument(skip(params), fields(question_len = params.q.len()))]
pub async fn get_question(
    Query(params): Query<QuestionParams>,
) -> Result<(StatusCode, Json<QuestionAssessment>), (StatusCode, String)> {
    if params.q.trim().is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "query parameter 'q' must not be empty".to_string(),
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

    let prompt = format!(
        "You are answering based on the following playbook.\n\n\
         Return only a single JSON object with this exact shape:\n\
         {{\"applicable\":\"yes|no|maybe|N/A\",\"reference\":\"verbatim excerpt or section from playbook\",\"description\":\"concise explanation\"}}\n\
         Rules:\n\
         - `applicable` must be one of: yes, no, maybe, N/A.\n\
         - `reference` must contain the relevant part of the playbook that justifies your decision.\n\
         - `description` must explain why, grounded strictly in the playbook.\n\
         - If the playbook does not contain enough information, set `applicable` to `N/A` and explain uncertainty.\n\
         - Do not output markdown fences or any text outside the JSON object.\n\n\
         PLAYBOOK:\n{playbook}\n\n\
         QUESTION:\n{}",
        params.q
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

    let value: serde_json::Value = response.json().await.map_err(|err| {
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
    let assessment: QuestionAssessment = serde_json::from_str(cleaned_answer).map_err(|err| {
        (
            StatusCode::BAD_GATEWAY,
            format!("OpenAI output was not valid assessment JSON: {err}"),
        )
    })?;

    info!("question answered");
    Ok((StatusCode::OK, Json(assessment)))
}

fn extract_output_text(value: &serde_json::Value) -> Option<String> {
    value
        .get("output_text")
        .and_then(|v| v.as_str())
        .map(str::to_owned)
        .or_else(|| {
            value
                .get("output")
                .and_then(|o| o.as_array())
                .and_then(|arr| {
                    arr.iter().find_map(|item| {
                        item.get("content")
                            .and_then(|c| c.as_array())
                            .and_then(|content| {
                                content.iter().find_map(|part| {
                                    part.get("type")
                                        .and_then(|t| t.as_str())
                                        .filter(|t| *t == "output_text")
                                        .and_then(|_| part.get("text"))
                                        .and_then(|t| t.as_str())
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
