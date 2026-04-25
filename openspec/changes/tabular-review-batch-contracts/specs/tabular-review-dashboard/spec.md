## ADDED Requirements

### Requirement: Tabular dashboard
The UI SHALL provide a `Tabular Review` tab for lawyers and business users showing uploaded review sessions, deviation metrics, and review rows.

#### Scenario: Review session visible
- **WHEN** a lawyer opens the Tabular Review tab after upload
- **THEN** the UI shows contract count, matched clause count, average deviation, and red-line breach count

#### Scenario: Row detail
- **WHEN** a lawyer selects a review row
- **THEN** the UI shows the playbook position context and extracted contract evidence

#### Scenario: Business user access
- **WHEN** a business user is signed in
- **THEN** the Tabular Review navigation item is shown
- **AND** the business user can upload negotiated contract files
