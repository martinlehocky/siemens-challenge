## ADDED Requirements

### Requirement: Clause outcome classification
The system SHALL compare uploaded contract text against known playbook clauses and classify matched outcomes as `preferred`, `fallback_1`, `fallback_2`, or `red_line_breached`.

#### Scenario: Preferred outcome
- **WHEN** contract language aligns with the playbook preferred position
- **THEN** the review row has `outcome: preferred` and `deviation_score: 0`

#### Scenario: Fallback outcome
- **WHEN** contract language aligns with a fallback position
- **THEN** the review row uses the matched fallback outcome and corresponding score

#### Scenario: Red line breach
- **WHEN** contract language breaches the playbook red line
- **THEN** the review row has `outcome: red_line_breached` and `deviation_score: 3`

### Requirement: Auditable evidence
Each matched review row SHALL include confidence, evidence text, and rationale.

#### Scenario: Matched clause row
- **WHEN** the system creates a row for a clause
- **THEN** the row includes evidence and rationale explaining the classification
