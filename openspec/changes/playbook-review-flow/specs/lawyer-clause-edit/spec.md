## ADDED Requirements

### Requirement: Single clause field edit
The system SHALL expose `PATCH /playbook/:clause_id` accepting a partial clause object. Any field present in the body SHALL be merged into the existing clause. The `meta.version` SHALL be incremented and `meta.review_status` SHALL remain `pending` after an edit (edit resets approval).

#### Scenario: Edit a single field
- **WHEN** a lawyer sends `PATCH /playbook/C01` with `{ "red_line": "Never accept unlimited liability." }`
- **THEN** only `red_line` is updated, all other fields are unchanged, `meta.version` increments by 1, and `meta.review_status` is set to `pending`

#### Scenario: Edit multiple fields at once
- **WHEN** a lawyer sends a body containing `positions.preferred` and `keywords`
- **THEN** both fields are updated atomically

#### Scenario: Edit resets approval
- **WHEN** a clause with `review_status: approved` is edited
- **THEN** `review_status` returns to `pending`

#### Scenario: Clause not found
- **WHEN** the `clause_id` does not exist
- **THEN** the system returns `404`
