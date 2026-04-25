## ADDED Requirements

### Requirement: Generate Evolve insights from review
The system SHALL expose `POST /tabular-review/:session_id/apply-insights` to append selected or high-confidence review outcomes to clause `negotiation_history` and trigger Evolve analysis.

#### Scenario: Apply high-confidence insights
- **WHEN** a lawyer applies insights for a review session
- **THEN** high-confidence matched rows are appended to the relevant clauses' `negotiation_history`
- **AND** Evolve analysis runs

#### Scenario: Business upload requires legal approval path
- **WHEN** a business-uploaded review has deviations
- **THEN** the system escalates the session to Legal Counsel
- **AND** does not apply review insights directly

#### Scenario: Playbook fields unchanged
- **WHEN** review insights are applied
- **THEN** clause playbook fields remain unchanged until an Evolve suggestion is approved

#### Scenario: Session already applied
- **WHEN** insights for a session have already been applied
- **THEN** repeated calls do not append duplicate negotiation history entries
