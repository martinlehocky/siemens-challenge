## ADDED Requirements

### Requirement: Escalation warning in answer
When the matched clause has `always_escalate: true` OR the situation matches the clause's `escalation_trigger`, the system SHALL set `escalation_required: true` and the `answer` field SHALL begin with a clearly delimited escalation warning before any other content.

#### Scenario: Always-escalate clause
- **WHEN** a user asks about a clause with `always_escalate: true`
- **THEN** `escalation_required` is `true` and the answer begins with a warning block (e.g. `⚠ ESCALATION REQUIRED: ...`) before any guidance

#### Scenario: Non-escalating clause
- **WHEN** a user asks about a clause with `always_escalate: false` and no trigger match
- **THEN** `escalation_required` is `false` and no warning block appears in the answer
