## ADDED Requirements

### Requirement: Inline clause field editing
The system SHALL allow a lawyer to edit any clause field directly from the dashboard without re-uploading or re-ingesting the playbook. Edits SHALL use the existing `PATCH /playbook/:clause_id` endpoint.

#### Scenario: Edit and save
- **WHEN** a lawyer edits a field and clicks Save
- **THEN** `PATCH /playbook/:clause_id` is called with the changed fields, the dashboard refreshes, and the clause status updates to `review pending`

#### Scenario: Cancel edit
- **WHEN** a lawyer starts editing but clicks Cancel
- **THEN** no API call is made and the original values are restored in the UI
