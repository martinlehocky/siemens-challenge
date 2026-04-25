mod routes;
use axum::{
    Router,
    routing::{get, post},
};
use routes::{
    ApiDoc, approve_email_queue, approve_evolve, approve_playbook_clause, create_escalation,
    explain_version_compare, get_clause_history, get_email_queue, get_escalations, get_evolve,
    get_playbook, get_playbook_clause, get_playbook_history, get_playbook_review, get_playbooks,
    ingest_email, patch_playbook, patch_playbook_clause, post_playbook, post_question,
    reject_email_queue, reject_evolve, resolve_escalation, restore_clause_version,
    run_email_processing_loop, run_evolve_analysis,
};
use std::net::SocketAddr;
use tracing::info;
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;

#[tokio::main]
async fn main() {
    unsafe {
        std::env::set_var(
            "OPENAI_API_KEY",
            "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",
        );
    }
    tracing_subscriber::fmt()
        .with_env_filter(
            std::env::var("RUST_LOG")
                .unwrap_or_else(|_| "backend=debug,tower_http=debug".to_string()),
        )
        .init();

    tokio::spawn(run_email_processing_loop());
    tokio::spawn(async {
        let _ = run_evolve_analysis().await;
    });

    let app = Router::new()
        .route(
            "/playbook",
            get(get_playbook).post(post_playbook).patch(patch_playbook),
        )
        .route("/playbooks", get(get_playbooks))
        .route("/playbook/review", get(get_playbook_review))
        .route("/playbook/history", get(get_playbook_history))
        .route(
            "/playbook/{clause_id}",
            get(get_playbook_clause).patch(patch_playbook_clause),
        )
        .route(
            "/playbook/{clause_id}/approve",
            post(approve_playbook_clause),
        )
        .route("/playbook/{clause_id}/history", get(get_clause_history))
        .route(
            "/playbook/versions/compare/explain",
            post(explain_version_compare),
        )
        .route(
            "/playbook/{clause_id}/restore/{version}",
            post(restore_clause_version),
        )
        .route("/question", get(routes::get_question).post(post_question))
        .route("/evolve", get(get_evolve))
        .route("/evolve/{id}/approve", post(approve_evolve))
        .route("/evolve/{id}/reject", post(reject_evolve))
        .route("/email/ingest", post(ingest_email))
        .route("/email/queue", get(get_email_queue))
        .route("/email/queue/{id}/approve", post(approve_email_queue))
        .route("/email/queue/{id}/reject", post(reject_email_queue))
        .route("/escalations", get(get_escalations).post(create_escalation))
        .route("/escalations/{id}/resolve", post(resolve_escalation))
        .merge(SwaggerUi::new("/swagger-ui").url("/api-doc/openapi.json", ApiDoc::openapi()));

    let addr = SocketAddr::from(([0, 0, 0, 0], 3020));
    info!("listening on {addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");
    axum::serve(listener, app).await.expect("server failed");
}
