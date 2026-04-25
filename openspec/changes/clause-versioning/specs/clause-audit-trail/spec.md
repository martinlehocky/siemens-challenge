## ADDED Requirements

### Requirement: Change snapshot on approve
When a clause is approved (via `POST /playbook/:clause_id/approve`), the system SHALL append a history entry to the clause's `history` array containing: the full field values *before* the change, the `approved_by` name, and the `timestamp` of approval.

#### Scenario: First approval after edit
- **WHEN** a lawyer edits a clause and then approves it
- **THEN** a history entry is appended with the pre-edit field values, `approved_by` set to the approving lawyer, and `timestamp` set to the current UTC time

#### Scenario: Repeated approvals accumulate history
- **WHEN** a clause has been approved three times
- **THEN** the `history` array contains three entries in chronological order

#### Scenario: Fresh ingest creates no history
- **WHEN** a PDF is uploaded and clauses are extracted
- **THEN** every clause starts with an empty `history` array
