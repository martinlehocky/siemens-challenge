## ADDED Requirements

### Requirement: Same-counterparty pattern detection
*(status: skipped — hackathon uses pre-loaded data)*

The system SHALL analyze how each clause has been negotiated between the same client and counterparty across multiple contracts, and generate a suggestion when an inconsistency or repeated deviation is detected.

#### Scenario: Repeated deviation with same counterparty
- **WHEN** the same clause consistently settles differently with counterparty X across 2+ contracts
- **THEN** a suggestion is generated noting the counterparty-specific pattern

> **Note:** Skipped for hackathon. This spec is retained for future implementation.
