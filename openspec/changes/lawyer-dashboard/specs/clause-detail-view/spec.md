## ADDED Requirements

### Requirement: Clause detail with source text
The system SHALL allow a lawyer to open any clause from the dashboard and view its full structured data (all fields from FR-02.1) alongside the original text segment extracted from the uploaded playbook document.

#### Scenario: Clause detail opened
- **WHEN** a lawyer clicks a clause in the dashboard
- **THEN** all structured fields are displayed alongside the raw source text for that clause

#### Scenario: No source text available
- **WHEN** no raw text was stored for a clause (e.g. clause added manually via PATCH)
- **THEN** the detail view shows structured data and displays "No source text available" in the raw text panel
