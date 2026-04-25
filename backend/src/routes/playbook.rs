use axum::{extract::Multipart, http::StatusCode};
use chrono::Utc;
use tokio::{
    fs::{self, OpenOptions},
    io::AsyncWriteExt,
    process::Command,
};
use tracing::{info, instrument, warn};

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
    let cleaned_txt_path = "playbook/playbook.txt";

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
    fs::write(cleaned_txt_path, cleaned).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to write cleaned text file: {err}"),
        )
    })?;

    let _ = fs::remove_file(&pdf_path).await;
    let _ = fs::remove_file(&raw_txt_path).await;
    info!(output_path = %cleaned_txt_path, "playbook text extraction finished");

    Ok(StatusCode::CREATED)
}

#[instrument(fields(body_len = body.len()), skip(body))]
pub async fn patch_playbook(body: String) -> Result<StatusCode, (StatusCode, String)> {
    if body.trim().is_empty() {
        warn!("empty playbook patch body");
        return Err((
            StatusCode::BAD_REQUEST,
            "request body must contain playbook text".to_string(),
        ));
    }

    fs::create_dir_all("playbook").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to create playbook directory: {err}"),
        )
    })?;

    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open("playbook/playbook.txt")
        .await
        .map_err(|err| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("failed to open playbook text file for append: {err}"),
            )
        })?;

    file.write_all(b"\n").await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to append newline to playbook text file: {err}"),
        )
    })?;

    file.write_all(body.as_bytes()).await.map_err(|err| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            format!("failed to append to playbook text file: {err}"),
        )
    })?;

    info!("playbook patch accepted");
    Ok(StatusCode::CREATED)
}

fn clean_extracted_text(input: &str) -> String {
    input
        .replace('\u{200b}', "")
        .replace("<200b>", "")
        .replace('\u{000C}', "")
        .replace("^L", "")
}
