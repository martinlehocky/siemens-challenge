pub mod playbook;
pub mod question;

pub use playbook::{get_playbook, get_playbook_history, patch_playbook, post_playbook, post_playbook_rollback};
pub use question::get_question;
use utoipa::OpenApi;

#[derive(OpenApi)]
#[openapi(
    paths(
        crate::routes::playbook::get_playbook,
        crate::routes::playbook::post_playbook,
        crate::routes::playbook::patch_playbook,
        crate::routes::playbook::get_playbook_history,
        crate::routes::playbook::post_playbook_rollback,
        crate::routes::question::get_question
    ),
    tags(
        (name = "Playbook", description = "Playbook ingestion and update endpoints"),
        (name = "Question", description = "Question answering endpoint")
    )
)]
pub struct ApiDoc;
