## Why

Chat answers can already mark `escalation_required: true`, but this only warns the business user. There is no explicit handoff to a lawyer, no persisted escalation review item, and no audit trail showing who created the escalation or when.

Lawyers also need a review workflow that presents one item at a time. A long scrollable list makes it too easy to lose context and skip open escalations.

## What Changes

- Add a chat button that lets the business user escalate an answer to a lawyer.
- Persist the escalation as a lawyer review item with creator, source, timestamp, question, answer, clause reference, and status.
- Notify the selected lawyer when a business user escalates an answer.
- Show escalation review items in the lawyer review queue.
- Display review queue items as a slide/carousel flow where the next clause or escalation slides in, not as a long scrollable list.

## Capabilities

### New Capabilities

- `chat-escalation-request`: Business user can escalate a chat answer to a lawyer.
- `escalation-review-queue`: Lawyer review queue includes manually created chat escalations with audit metadata.
- `review-carousel`: Review queue uses a one-item-at-a-time slide/carousel interaction.

### Modified Capabilities

- `escalation-warning`: Escalation warning becomes actionable through an explicit escalate button.
- `clause-dashboard`: Open chat escalations count as open lawyer review work.

## Impact

- Backend: add persisted escalation review item model and create/list/resolve endpoints.
- Backend: send notification to the chosen lawyer when escalation is created.
- Frontend: add escalate button to chat answers and lawyer selector or recipient field.
- Frontend: merge escalation review items into lawyer review queue.
- Frontend: replace scrollable review queue with carousel navigation and slide transitions.
