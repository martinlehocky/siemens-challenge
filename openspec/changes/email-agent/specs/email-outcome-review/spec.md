## ADDED Requirements

### Requirement: Email outcome review queue
The system SHALL expose `GET /email/queue` returning all pending extracted outcomes awaiting lawyer review, and `POST /email/queue/:id/approve` and `POST /email/queue/:id/reject` for lawyer decisions. On approval, the extracted outcome SHALL be appended to the relevant clause's `negotiation_history`. On rejection, the queue entry is archived.

#### Scenario: Approve extracted outcome
- **WHEN** a lawyer calls `POST /email/queue/:id/approve`
- **THEN** the outcome is appended to `negotiation_history` of the matched clause(s), the queue entry status is set to `approved`, and `200` is returned

#### Scenario: Reject extracted outcome
- **WHEN** a lawyer calls `POST /email/queue/:id/reject`
- **THEN** the queue entry is archived with status `rejected` and no change is made to any clause

#### Scenario: Queue empty
- **WHEN** no items are pending review
- **THEN** `GET /email/queue` returns `200` with an empty array

#### Scenario: Clause not found for extracted outcome
- **WHEN** an approved outcome references a clause ID that does not exist in the playbook
- **THEN** the system returns `422` with an error indicating the unresolved clause
