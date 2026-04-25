## ADDED Requirements

### Requirement: Evolve suggestion generation
When a pattern is detected, the system SHALL generate a suggestion containing: the detected pattern in plain language, the specific contract IDs that support it, the proposed change to the playbook, and a confidence level (`low` | `medium` | `high`). The suggestion SHALL set `meta.pending_evolve: true` on the target clause.

#### Scenario: Suggestion generated with all fields
- **WHEN** a deviation pattern is detected for a clause
- **THEN** a suggestion is created with `pattern_description`, `supporting_contracts` list, `proposed_change`, `confidence`, and `clause_id`

#### Scenario: Confidence derived from evidence count
- **WHEN** the pattern appears in 1 contract
- **THEN** `confidence: "low"`
- **WHEN** in 2–3 contracts
- **THEN** `confidence: "medium"`
- **WHEN** in 4 or more contracts
- **THEN** `confidence: "high"`

#### Scenario: Clause flagged pending
- **WHEN** a suggestion is generated for a clause
- **THEN** `meta.pending_evolve` is set to `true` on that clause
