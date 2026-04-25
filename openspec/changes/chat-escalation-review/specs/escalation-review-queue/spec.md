## ADDED Requirements

### Requirement: Escalation review queue metadata
The system SHALL include business-user-created chat escalations in the lawyer review queue and SHALL show when, by who, and from what source each escalation was created.

#### Scenario: Pending escalation appears in review queue
- **WHEN** a business user creates a chat escalation
- **THEN** the lawyer review queue includes that item with `status: pending_review`

#### Scenario: Creation metadata shown
- **WHEN** a lawyer views a chat escalation review item
- **THEN** the item shows `created_at`, `created_by`, `created_from`, and selected lawyer notification details

#### Scenario: Escalation resolved
- **WHEN** a lawyer resolves a chat escalation review item
- **THEN** the item status changes from `pending_review` to `resolved`
- **AND** the system records `reviewed_at` and `reviewed_by`
