## ADDED Requirements

### Requirement: Email ingest endpoint
The system SHALL expose `POST /email/ingest` accepting raw email content (subject, body, thread text). The system SHALL extract the following fields using AI: counterparty name, list of clause IDs discussed, outcome per clause (`preferred` | `fallback_1` | `fallback_2` | `red_line_breached`), and whether escalation occurred. The extracted result SHALL be stored in the review queue with status `pending_review`.

#### Scenario: Valid email thread processed
- **WHEN** a forwarded NDA negotiation thread is posted to `/email/ingest`
- **THEN** the system extracts counterparty, clauses, outcomes, and escalation status, and stores the result in the review queue with `status: pending_review`

#### Scenario: Duplicate thread rejected
- **WHEN** the same thread content (same hash) is posted again
- **THEN** the system returns `200` without creating a duplicate queue entry

#### Scenario: Unrecognizable email content
- **WHEN** the email body contains no identifiable contract negotiation content
- **THEN** the queue entry is created with `low_confidence: true` and all extracted fields empty
