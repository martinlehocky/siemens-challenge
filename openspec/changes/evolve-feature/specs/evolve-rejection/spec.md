## ADDED Requirements

### Requirement: Evolve suggestion rejection
The system SHALL expose `POST /evolve/:id/reject` that archives the suggestion with status `rejected` and stores a fingerprint of the detected pattern so the same suggestion is never re-surfaced on subsequent analysis runs. `meta.pending_evolve` SHALL be set to `false`.

#### Scenario: Successful rejection
- **WHEN** a lawyer calls `POST /evolve/:id/reject`
- **THEN** the suggestion is archived as `rejected`, `meta.pending_evolve` is set to `false`, and no clause fields are changed

#### Scenario: Same pattern not re-generated
- **WHEN** analysis runs again and detects the same pattern that was previously rejected
- **THEN** no new suggestion is generated for that pattern
