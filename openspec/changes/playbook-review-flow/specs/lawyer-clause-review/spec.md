## ADDED Requirements

### Requirement: Review list endpoint
The system SHALL expose `GET /playbook/review` returning all clauses sorted by priority: `low_confidence: true` and `review_status: pending` clauses first, then remaining pending clauses, then approved clauses.

#### Scenario: Mixed confidence clauses returned
- **WHEN** the playbook contains three clauses: one low-confidence pending, one normal pending, one approved
- **THEN** the response lists them in that order

#### Scenario: Empty playbook
- **WHEN** no playbook has been uploaded yet
- **THEN** the endpoint returns `200` with an empty array

### Requirement: Clause approval
The system SHALL expose `POST /playbook/:clause_id/approve` that transitions a clause's `meta.review_status` from `pending` to `approved` and persists the change.

#### Scenario: Successful approval
- **WHEN** a lawyer sends `POST /playbook/C01/approve`
- **THEN** the clause `meta.review_status` is set to `approved` and the response returns `200` with the updated clause

#### Scenario: Clause not found
- **WHEN** the `clause_id` does not exist in the playbook
- **THEN** the system returns `404`

#### Scenario: Already approved clause
- **WHEN** a clause already has `review_status: approved` and approve is called again
- **THEN** the system returns `200` (idempotent — no error)

### Requirement: Initial review status on ingest
The system SHALL set `meta.review_status: pending` on every clause produced by `POST /playbook`.

#### Scenario: Fresh upload
- **WHEN** a PDF is uploaded and extracted
- **THEN** every resulting clause has `meta.review_status: pending`
