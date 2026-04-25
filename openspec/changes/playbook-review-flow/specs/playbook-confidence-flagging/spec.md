## ADDED Requirements

### Requirement: Completeness-based confidence flagging
On every ingest (`POST /playbook`) the system SHALL compute a `low_confidence` boolean for each extracted clause. A clause is `low_confidence: true` if ANY of the following fields is absent or empty: `positions.preferred`, `positions.fallback_1`, `positions.fallback_2`, `red_line`, `escalation_trigger`, `always_escalate`, `keywords`.

#### Scenario: All fields present
- **WHEN** the AI extraction returns a clause with all seven required fields populated
- **THEN** `low_confidence` is set to `false`

#### Scenario: One required field missing
- **WHEN** the AI extraction returns a clause where `red_line` is absent
- **THEN** `low_confidence` is set to `true`

#### Scenario: Empty array for keywords
- **WHEN** `keywords` is present but is an empty array
- **THEN** `low_confidence` is set to `true`
