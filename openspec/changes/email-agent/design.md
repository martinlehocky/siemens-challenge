## Context

No email processing exists. Negotiation outcomes only enter the system via manual `PATCH /playbook` calls. The email agent must run without human trigger, process arbitrary email thread text, extract structured outcomes, and queue them for lawyer approval before persisting.

## Goals / Non-Goals

**Goals:**
- Webhook-based email ingest (no OAuth inbox access required)
- AI extraction of counterparty, clause IDs, outcomes, escalation from thread text
- Lawyer-controlled approval queue before any write to `negotiation_history`
- Continuous background processing (FR-05.5)

**Non-Goals:**
- Direct inbox OAuth connection (forwarding model preferred)
- Automatic high-confidence writes without review (FR-05.3 skipped)
- Lawyer notifications via email/Slack (FR-05.6 skipped — spec only)
- Multi-inbox or multi-tenant support

## Decisions

**Decision: Webhook endpoint `POST /email/ingest` as the email entry point**
Email provider (e.g. SendGrid, Postmark, or self-hosted Mailgun) delivers inbound emails to this endpoint as HTTP POST. No IMAP/OAuth needed. Matches FR-05.1 forwarding model.

**Decision: All extractions go to review queue regardless of confidence**
FR-05.3 is skipped — simplified trust model. Every extracted outcome sits in queue until lawyer approves. Queue stored in `email_queue.json` alongside `playbook.json`.

**Decision: Background polling loop checks queue, not push**
For hackathon: a tokio background task polls the ingest endpoint or a queue file at a fixed interval. Simple, no message broker needed.

## Risks / Trade-offs

- **Email format variability** → AI extraction quality depends on thread clarity. Low-confidence flag surfaced to lawyer for inspection.
- **No deduplication** → Same thread forwarded twice creates two queue entries. Mitigation: hash thread content, skip duplicates.
