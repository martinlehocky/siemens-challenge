## ADDED Requirements

### Requirement: Lawyer notification on pending review item
For the hackathon build, the system SHALL skip external lawyer notifications; lawyers review pending items from the dashboard.

When an extracted outcome is queued for review, the system SHALL notify the lawyer via email or Slack with a direct link to the pending item.

#### Scenario: Notification sent on new queue item
- **WHEN** a new item is added to the review queue
- **THEN** the lawyer receives an email or Slack message with a direct link to `/dashboard` showing the pending item

> **Note:** This requirement is skipped for the hackathon build. Simplified trust model — lawyer checks queue manually. This spec is retained for future implementation.
