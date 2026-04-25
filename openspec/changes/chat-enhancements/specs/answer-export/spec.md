## ADDED Requirements

### Requirement: Answer export as plain text
The system SHALL provide a mechanism for a business user to copy any answer as formatted plain text including the answer body, clause reference, position used, and escalation status.

#### Scenario: Copy to clipboard
- **WHEN** a user clicks the copy/export button on any answer
- **THEN** the clipboard receives a plain text block containing the answer, clause reference, position level, and escalation status

### Requirement: Shareable answer link
The system SHALL allow a business user to generate a shareable link for any answer that, when opened, displays the same answer without requiring a new query.

#### Scenario: Share link generated
- **WHEN** a user clicks "Share" on an answer
- **THEN** a URL is produced that encodes sufficient context to reproduce the answer display

#### Scenario: Share link opened
- **WHEN** the shareable link is opened in a browser
- **THEN** the answer, clause reference, position level, and escalation status are displayed without requiring login
