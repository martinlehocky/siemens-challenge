mod routes;
use axum::{Router, routing::get};
use routes::{ApiDoc, delete_playbook_rule, get_playbook, get_playbook_history, patch_playbook, post_playbook, post_playbook_generate_rule, post_playbook_generate_rule_custom, post_playbook_rollback};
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

    let app = Router::new()
        .route(
            "/playbook",
            axum::routing::get(get_playbook)
                .post(post_playbook)
                .patch(patch_playbook),
        )
        .route("/playbook/history", get(get_playbook_history))
        .route("/playbook/rollback", axum::routing::post(post_playbook_rollback))
        .route("/playbook/generate-rule", axum::routing::post(post_playbook_generate_rule))
        .route("/playbook/generate-rule-custom", axum::routing::post(post_playbook_generate_rule_custom))
        .route("/playbook/{clause_id}", axum::routing::delete(delete_playbook_rule))
        .route("/question", get(routes::get_question))
        .merge(SwaggerUi::new("/swagger-ui").url("/api-doc/openapi.json", ApiDoc::openapi()));

    let addr = SocketAddr::from(([0, 0, 0, 0], 3020));
    info!("listening on {addr}");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("failed to bind TCP listener");
    axum::serve(listener, app).await.expect("server failed");
}
