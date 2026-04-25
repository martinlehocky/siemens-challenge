use axum::{extract::Query, http::StatusCode};
use serde::Deserialize;
use serde_json::json;
use tokio::fs;
use tracing::{info, instrument, warn};

#[derive(Deserialize)]
pub struct QuestionParams {
    pub q: String,
}

#[utoipa::path(
    get,
    path = "/question",
    params(
        ("q" = String, Query, description = "User question to be answered using the playbook")
    ),
    responses(
        (status = 200, description = "Answer generated from the playbook context.", body = String),
        (status = 400, description = "Missing or empty query parameter."),
        (status = 500, description = "Server-side processing failure."),
        (status = 502, description = "OpenAI upstream call failed.")
    ),
    tag = "Question"
)]
#[instrument(skip(params), fields(question_len = params.q.len()))]
pub async fn get_question(
    Query(params): Query<QuestionParams>,
) -> Result<(StatusCode, String), (StatusCode, String)> {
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
        "You are answering based on the following playbook.\n\nPLAYBOOK:\n{playbook}\n\nQUESTION:\n{}\n\nAnswer concisely and only using information grounded in the playbook.",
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

    let answer = value
        .get("output_text")
        .and_then(|v| v.as_str())
        .map(str::to_owned)
        .unwrap_or_else(|| {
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
                .unwrap_or_default()
        });

    if answer.trim().is_empty() {
        return Err((
            StatusCode::BAD_GATEWAY,
            "OpenAI response did not contain text output".to_string(),
        ));
    }

    info!("question answered");
    Ok((StatusCode::OK, answer))
}
