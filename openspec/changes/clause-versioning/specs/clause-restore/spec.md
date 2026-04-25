## ADDED Requirements

### Requirement: Clause version restore
The system SHALL expose `POST /playbook/:clause_id/restore/:version` that copies the field values from the history entry matching `version` to the current clause, increments `meta.version`, appends a new history entry recording the restore action, and sets `meta.review_status` to `approved`.

#### Scenario: Successful restore
- **WHEN** a lawyer calls `POST /playbook/C03/restore/1`
- **THEN** the clause fields are replaced with the version-1 snapshot, `meta.version` increments, a history entry noting the restore is appended, and `200` is returned with the updated clause

#### Scenario: Version not found
- **WHEN** the requested version number does not exist in the clause history
- **THEN** the system returns `404`

#### Scenario: History is never truncated after restore
- **WHEN** a clause is restored to version 1 and then edited and approved again
- **THEN** all prior history entries remain intact and a new entry is appended
