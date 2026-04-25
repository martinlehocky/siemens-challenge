## ADDED Requirements

### Requirement: Auto-write high-confidence extractions
For the hackathon build, the system SHALL skip this behavior and route all extractions through lawyer review.

The system SHALL automatically write high-confidence extracted outcomes to `negotiation_history` without requiring lawyer approval.

#### Scenario: High-confidence extraction auto-written
- **WHEN** an extracted outcome has all fields populated and confidence score exceeds threshold
- **THEN** the outcome is written directly to `negotiation_history` without queuing for review

> **Note:** This requirement is skipped for the hackathon build. All extractions go through the review queue (FR-05.4). This spec is retained for future implementation.
