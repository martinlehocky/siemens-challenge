## ADDED Requirements

### Requirement: Chat escalation request
When a chat answer has `escalation_required: true`, the system SHALL provide an explicit action for the business user to escalate the answer to a lawyer.

#### Scenario: Escalate button shown
- **WHEN** an assistant chat answer has `escalation_required: true`
- **THEN** the answer card shows an `Escalate` action

#### Scenario: Escalate button hidden
- **WHEN** an assistant chat answer has `escalation_required: false`
- **THEN** the answer card does not show an `Escalate` action

#### Scenario: Business user escalates to lawyer
- **WHEN** the business user selects or enters a lawyer and submits the escalation
- **THEN** the system creates a pending lawyer review item containing the question, answer, clause reference, position used, escalation reason, selected lawyer, creator identity, source, and timestamp

#### Scenario: Lawyer notified
- **WHEN** the escalation review item is created
- **THEN** the selected lawyer is notified with a direct link to the review queue item
