## Why

Lawyers and business users need to capture negotiation outcomes from email without manual data entry. FR-05.1–FR-05.6 define an email agent that auto-processes forwarded threads, extracts outcomes, and routes them through lawyer review before writing to negotiation history. This is the primary knowledge-capture pipeline for the Evolve feature.

## What Changes

- Dedicated ingest address (`learn@livebook.ai`) — forwarded emails arrive via webhook/polling
- AI extraction of: counterparty, clauses discussed, outcomes, escalation status from email thread text
- All extracted outcomes queued for lawyer review before writing to `negotiation_history`
- Lawyer notified (email or Slack) when items await review (FR-05.6, skipped — spec included for future)
- High-confidence auto-write path (FR-05.3, skipped — spec included, not implemented)
- Email agent runs continuously in background (FR-05.5)

## Capabilities

### New Capabilities
- `email-ingest`: Accept forwarded email threads at a dedicated address and extract negotiation outcomes via AI
- `email-outcome-review`: Lawyer reviews extracted outcomes and approves before they enter negotiation history
- `email-auto-write`: *(status: skipped)* High-confidence extractions written automatically without lawyer review
- `email-lawyer-notification`: *(status: skipped)* Lawyer notified via email/Slack when items await review

### Modified Capabilities
<!-- none -->

## Impact

- Backend: new `POST /email/ingest` webhook endpoint
- Backend: new `GET /email/queue` and `POST /email/queue/:id/approve|reject` endpoints for review
- Background task or polling loop for email processing
- Outcome approval writes to `negotiation_history` array of the relevant clause(s) in `playbook.json`
