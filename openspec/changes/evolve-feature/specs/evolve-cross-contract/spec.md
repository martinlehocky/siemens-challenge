## ADDED Requirements

### Requirement: Cross-contract pattern analysis
For the hackathon build, the system SHALL skip full cross-contract statistical analysis and use pre-loaded negotiation history.

The system SHALL analyze how each clause has been negotiated across all contracts regardless of client or counterparty, and generate a suggestion when consistent deviation appears in 2 or more contracts.

#### Scenario: Global deviation detected
- **WHEN** a clause consistently settles at fallback_1 across multiple different counterparties
- **THEN** a suggestion proposes updating the stated position to fallback_1

> **Note:** Skipped for hackathon. This spec is retained for future implementation.
