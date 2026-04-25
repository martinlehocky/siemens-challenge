## ADDED Requirements

### Requirement: Negotiation history view per clause
The system SHALL allow a lawyer to view the complete negotiation history for any clause — all past outcomes, counterparties, jurisdictions, escalations, and dates — and filter by jurisdiction or outcome.

#### Scenario: History list displayed
- **WHEN** a lawyer opens the negotiation history panel for a clause
- **THEN** all entries in `negotiation_history` are shown with counterparty, outcome, jurisdiction, escalated flag, and date

#### Scenario: Filter by jurisdiction
- **WHEN** a lawyer selects a jurisdiction filter
- **THEN** only entries matching that jurisdiction are shown

#### Scenario: Filter by outcome
- **WHEN** a lawyer selects an outcome filter (`preferred` | `fallback_1` | `fallback_2` | `red_line_breached`)
- **THEN** only entries with that outcome are shown

#### Scenario: No history
- **WHEN** a clause has an empty `negotiation_history` array
- **THEN** the panel shows "No negotiation history yet"
