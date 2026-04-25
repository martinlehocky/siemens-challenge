## ADDED Requirements

### Requirement: Carousel review queue
The lawyer review queue SHALL present review items as a one-item-at-a-time slide/carousel instead of a long scrollable list.

#### Scenario: One active item
- **WHEN** the lawyer opens the review queue
- **THEN** exactly one review item is active and primary queue navigation is not a scrollable list

#### Scenario: Next item slides in
- **WHEN** the lawyer selects Next
- **THEN** the next clause or escalation review item slides into the active view

#### Scenario: Previous item slides in
- **WHEN** the lawyer selects Previous
- **THEN** the previous clause or escalation review item slides into the active view

#### Scenario: Queue position visible
- **WHEN** the lawyer reviews an item
- **THEN** the UI shows the current position and total review item count

#### Scenario: Long evidence text constrained
- **WHEN** an active review item contains long evidence text
- **THEN** only the evidence region may scroll, while queue navigation remains carousel-based
