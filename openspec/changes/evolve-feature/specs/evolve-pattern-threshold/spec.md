## ADDED Requirements

### Requirement: Pattern detection threshold
For the hackathon build, the system SHALL skip strict statistical thresholding and use pre-loaded sample data.

The system SHALL only generate an Evolve suggestion when a deviation pattern is statistically meaningful: appearing in 2 or more contracts, or consistently across a specific counterparty category.

#### Scenario: Single-contract deviation not triggered
- **WHEN** a deviation appears in only 1 contract
- **THEN** no suggestion is generated

#### Scenario: Two-contract deviation triggers suggestion
- **WHEN** the same deviation appears in 2 or more contracts
- **THEN** a suggestion is generated

> **Note:** Skipped for hackathon. Suggestions will be generated based on pre-loaded sample data. This spec is retained for future implementation.
