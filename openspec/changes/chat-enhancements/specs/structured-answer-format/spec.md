## ADDED Requirements

### Requirement: Structured answer response
The system SHALL return a JSON object from `POST /question` containing: `answer` (plain language string), `clause_ref` (clause ID and name), `position_used` (`preferred` | `fallback_1` | `fallback_2`), `escalation_required` (boolean), and `next_action` (one-sentence instruction for the user).

#### Scenario: Normal clause answer
- **WHEN** a user asks a question that matches a non-escalating clause
- **THEN** the response contains `answer`, `clause_ref`, `position_used`, `escalation_required: false`, and `next_action`

#### Scenario: Answer is plain language
- **WHEN** any answer is returned
- **THEN** the `answer` field contains no legal jargon and ends with a clear action statement
