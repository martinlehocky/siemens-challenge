## ADDED Requirements

### Requirement: Clause history endpoint
The system SHALL expose `GET /playbook/:clause_id/history` returning the full `history` array for the specified clause, sorted oldest-first.

#### Scenario: Clause with history
- **WHEN** a clause has been approved twice
- **THEN** the endpoint returns an array of two entries, oldest first, each containing full prior field values, `approved_by`, and `timestamp`

#### Scenario: Clause with no history
- **WHEN** a clause has never been approved after a change
- **THEN** the endpoint returns `200` with an empty array

#### Scenario: Unknown clause
- **WHEN** the `clause_id` does not exist
- **THEN** the endpoint returns `404`

#### Scenario: Filter by date range (optional query params)
- **WHEN** query params `from` and `to` (ISO 8601 dates) are provided
- **THEN** only history entries within that range are returned
