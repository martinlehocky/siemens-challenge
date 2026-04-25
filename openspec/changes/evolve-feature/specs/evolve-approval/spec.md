## ADDED Requirements

### Requirement: Evolve suggestion approval
The system SHALL expose `POST /evolve/:id/approve` that applies the proposed change to the target clause, increments `meta.version`, records the approving lawyer and timestamp in `history`, sets `meta.pending_evolve: false`, and archives the suggestion with status `approved`.

#### Scenario: Successful approval
- **WHEN** a lawyer calls `POST /evolve/:id/approve`
- **THEN** the clause fields are updated per the suggestion, `meta.version` increments, a history entry is appended with `approved_by` and `timestamp`, `meta.pending_evolve` is set to `false`, and the suggestion status is set to `approved`

#### Scenario: Suggestion not found
- **WHEN** the suggestion ID does not exist
- **THEN** the system returns `404`

#### Scenario: Clause version changed since suggestion
- **WHEN** the clause was manually edited after the suggestion was generated (version mismatch)
- **THEN** the system returns `409` with a conflict error — lawyer must re-review
