## ADDED Requirements

### Requirement: Batch contract upload
The system SHALL expose `POST /tabular-review` accepting multipart negotiated contract files in one request.

#### Scenario: Multiple files uploaded
- **WHEN** a lawyer or business user uploads multiple supported contract files
- **THEN** the system creates one tabular review session containing all processed files

#### Scenario: Missing files
- **WHEN** the multipart request contains no contract files
- **THEN** the system returns `400`

#### Scenario: Empty playbook
- **WHEN** no current playbook clauses exist
- **THEN** the system returns `400` and does not create a session

#### Scenario: Business upload with deviations
- **WHEN** a business user uploads supported contract files
- **AND** one or more review rows have `deviation_score > 0`
- **THEN** the system queues a pending Legal Counsel escalation
- **AND** the session records the created `escalation_id`
