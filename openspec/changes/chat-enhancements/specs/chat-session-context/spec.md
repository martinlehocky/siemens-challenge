## ADDED Requirements

### Requirement: Multi-turn session context
The system SHALL accept an optional `history` array in the `POST /question` request body containing prior turns as `[{ "role": "user"|"assistant", "content": "..." }]`. When provided, the system SHALL include this history in the prompt sent to the AI so follow-up questions are answered with full prior context.

#### Scenario: Follow-up question with history
- **WHEN** a user sends a second question with the prior turn in `history`
- **THEN** the AI answer reflects the prior context without the user needing to re-explain the situation

#### Scenario: No history provided
- **WHEN** `history` is absent or empty
- **THEN** the system behaves identically to a fresh single-turn question

#### Scenario: History truncated to last 10 turns
- **WHEN** the `history` array contains more than 10 entries
- **THEN** only the 10 most recent entries are included in the prompt
