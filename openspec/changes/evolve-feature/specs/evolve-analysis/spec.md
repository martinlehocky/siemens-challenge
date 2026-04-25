## ADDED Requirements

### Requirement: Continuous negotiation history analysis
The system SHALL continuously analyze the `negotiation_history` for each clause and identify when actual outcomes differ from the clause's stated playbook position.

#### Scenario: Deviation detected
- **WHEN** a clause's negotiation history contains outcomes at `fallback_1` when the stated position is `preferred`
- **THEN** the analysis detects the deviation and triggers suggestion generation

#### Scenario: No deviation
- **WHEN** all negotiation history entries match the stated position
- **THEN** no suggestion is generated for that clause

#### Scenario: Analysis runs on startup and after history updates
- **WHEN** the server starts or a new `negotiation_history` entry is added
- **THEN** analysis runs automatically without manual trigger
