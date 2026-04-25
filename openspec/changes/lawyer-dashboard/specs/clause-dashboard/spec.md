## ADDED Requirements

### Requirement: Clause overview list
The system SHALL provide a dashboard view listing all clauses with: clause name, current position level, last counterparty negotiated with, and current status (`ok` | `review pending` | `evolve suggestion` | `escalated`). Clauses with open items SHALL appear before clauses with status `ok`.

#### Scenario: Open items sorted first
- **WHEN** the dashboard loads and some clauses have status `review pending` or `evolve suggestion`
- **THEN** those clauses appear above all `ok` clauses

#### Scenario: All clauses ok
- **WHEN** all clauses have status `ok`
- **THEN** clauses are listed alphabetically by name
