pub mod playbook;
pub mod question;

pub use playbook::{delete_playbook_rule, get_playbook, get_playbook_history, patch_playbook, post_playbook, post_playbook_generate_rule, post_playbook_generate_rule_custom, post_playbook_rollback};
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
        crate::routes::playbook::post_playbook_generate_rule,
        crate::routes::playbook::post_playbook_generate_rule_custom,
        crate::routes::playbook::delete_playbook_rule,
        crate::routes::question::get_question
    ),
    tags(
        (name = "Playbook", description = "Playbook ingestion and update endpoints"),
        (name = "Question", description = "Question answering endpoint")
    )
)]
pub struct ApiDoc;
