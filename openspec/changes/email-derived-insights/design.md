## Context

The existing email agent accepts forwarded thread text through `POST /email/ingest`, extracts clause outcomes, stores them in `email_queue.json`, and writes approved outcomes to `negotiation_history`. Tabular Review already shows the desired learning pattern: extracted rows are reviewed, approved insights are applied once, and Evolve produces lawyer-approved clause recommendations.

The missing piece is productizing email-derived learning as visible insights with evidence, confidence, idempotent application, and a lawyer UI.

## Goals / Non-Goals

**Goals:**

- Make forwarded email threads reviewable as evidence-backed insight rows.
- Preserve lawyer control: approval writes negotiation history; Evolve suggestion approval changes playbook clauses.
- Reuse the existing webhook/forwarding architecture and Evolve engine.
- Add a dashboard review surface for pending email insights.

**Non-Goals:**

- Provision a real SendGrid/Postmark/Mailgun inbox in this repo.
- Add IMAP/OAuth inbox access.
- Auto-approve email insights or auto-edit playbook clauses.

## Decisions

**Decision: Enrich the existing queue item instead of introducing a second email insight store.**
`email_queue.json` already models review state, duplicate detection, and approval/rejection. Clause-level extraction rows will carry `confidence`, `evidence`, and `rationale`, matching Tabular Review enough for review and Evolve input.

**Decision: Approval equals insight application.**
Like Tabular Review's `apply-insights`, email approval appends selected extracted rows to clause `negotiation_history`, marks the queue item approved, and calls `run_evolve_analysis()`. This keeps one lawyer action for email intake and avoids a second approval step before Evolve can recommend changes.

**Decision: Playbook clauses still change only through Evolve approval.**
Email-derived outcomes can create suggestions, but clause fields remain unchanged until a lawyer approves an Evolve suggestion in the existing dashboard.

**Decision: Use source metadata for dedupe and traceability.**
History rows from email include `source: "email_agent"`, `email_queue_id`, `evidence`, `confidence`, and optional `rationale`. Duplicate application checks compare source and queue IDs.

## Risks / Trade-offs

- **Inbound email address not provisioned locally** -> Keep `learn@livebook.ai` as displayed forwarding address and rely on provider webhook configuration outside the repo.
- **Email threads can be ambiguous** -> Surface low confidence, evidence, and rationale for lawyer review.
- **Repeated approvals could duplicate history** -> Make approval idempotent and append each email-derived insight once.
