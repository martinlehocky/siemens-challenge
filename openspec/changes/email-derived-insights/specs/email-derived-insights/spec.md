## ADDED Requirements

### Requirement: Email-derived insight extraction
The system SHALL extract review-grade insight rows from forwarded email threads, including counterparty, clause ID, outcome, confidence, evidence, rationale, jurisdiction, amount, and escalation status.

#### Scenario: Email thread produces insight rows
- **WHEN** a forwarded negotiation thread is ingested through `POST /email/ingest`
- **THEN** the queued extracted result contains one or more clause insight rows with review-grade metadata when matching clauses are identifiable

#### Scenario: Ambiguous email thread is low confidence
- **WHEN** a forwarded email thread lacks identifiable counterparty, clause, outcome, or evidence
- **THEN** the queue entry is marked `low_confidence: true` and remains pending lawyer review

### Requirement: Email insight approval applies negotiation history
The system SHALL apply approved email-derived insight rows to the matched clauses' `negotiation_history` with source metadata and duplicate protection.

#### Scenario: Approve email insights
- **WHEN** a lawyer approves a pending email queue item
- **THEN** each extracted clause insight is appended once to the matching clause's `negotiation_history`
- **AND** each history row records `source: "email_agent"`, the email queue ID, confidence, evidence, and rationale

#### Scenario: Approval is repeated
- **WHEN** an already approved email queue item is approved again
- **THEN** the system returns the approved item without appending duplicate negotiation history rows

#### Scenario: Reject email insights
- **WHEN** a lawyer rejects a pending email queue item
- **THEN** no negotiation history rows are added and the queue item is marked rejected

### Requirement: Email insights trigger Evolve recommendations
The system SHALL run Evolve analysis after approved email-derived insights are applied, and SHALL NOT directly modify clause playbook fields.

#### Scenario: Approved email insight differs from preferred position
- **WHEN** approved email insight rows contain fallback or red-line outcomes
- **THEN** the system runs Evolve analysis and may create pending Evolve suggestions for lawyer review
- **AND** clause fields remain unchanged until an Evolve suggestion is approved

### Requirement: Lawyer reviews email insights in dashboard
The system SHALL provide a lawyer-facing Email Insights review surface that lists pending forwarded email threads, extracted clause rows, confidence, evidence, and approve/reject actions.

#### Scenario: Lawyer opens email insights
- **WHEN** a lawyer opens the dashboard
- **THEN** pending email insight queue items are visible with counterparty, subject, extracted clause rows, confidence, evidence, and rationale

#### Scenario: Lawyer approves from dashboard
- **WHEN** a lawyer approves an email insight item in the dashboard
- **THEN** the item is applied through the email approval endpoint and the dashboard refreshes clause and suggestion state
