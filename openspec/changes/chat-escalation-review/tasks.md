## 1. Backend - Escalation Review Model

- [x] 1.1 Add persistent store for chat escalation review items with `id`, `type`, `status`, `created_at`, `created_by`, `created_from`, `lawyer`, `question`, `answer`, `clause_ref`, `position_used`, `escalation_reason`, `next_action`, `reviewed_at`, and `reviewed_by`
- [x] 1.2 Add `POST /escalations` accepting chat answer context plus lawyer recipient and optional business-user reason
- [x] 1.3 Validate required audit fields: timestamp, creator identity, source, question, answer, clause reference, and lawyer recipient
- [x] 1.4 Add `GET /escalations` with status filter defaulting to `pending_review`
- [x] 1.5 Add `POST /escalations/:id/resolve` to mark escalation reviewed and record reviewer plus timestamp
- [x] 1.6 Register routes and add utoipa annotations

## 2. Backend - Lawyer Notification

- [x] 2.1 Add notification adapter for lawyer escalation alerts
- [x] 2.2 On `POST /escalations`, notify selected lawyer with direct review-queue link, business-user identity, clause ref, question, and escalation reason
- [x] 2.3 Return notification result in create response: `sent`, `mocked`, or `failed`
- [x] 2.4 Persist notification metadata on the escalation item
- [x] 2.5 Log notification failures without losing the pending review item

## 3. Frontend - Chat Escalate Action

- [x] 3.1 Show `Escalate` button on assistant answers where `escalation_required` is true
- [x] 3.2 Open escalation form from the button with lawyer selector or email input and optional reason
- [x] 3.3 Submit chat answer context to `POST /escalations`
- [x] 3.4 Show success state confirming lawyer notification and pending review item creation
- [x] 3.5 Show failure state if notification fails while still confirming review item was queued

## 4. Frontend - Review Queue Metadata

- [x] 4.1 Merge chat escalation items into lawyer review queue data
- [x] 4.2 Display `created_at` timestamp on every review queue item
- [x] 4.3 Display `created_by` identity on every review queue item
- [x] 4.4 Display `created_from` source on every review queue item, e.g. `chat`, `email`, `evolve`, or `playbook_ingest`
- [x] 4.5 Display notified or assigned lawyer on chat escalation items
- [x] 4.6 Add resolve action for chat escalation review items

## 5. Frontend - Carousel Review UX

- [x] 5.1 Replace long scrollable review queue list with one active review item view
- [x] 5.2 Add Previous and Next controls
- [x] 5.3 Add slide animation so next clause or escalation moves into view
- [x] 5.4 Add keyboard arrow navigation
- [x] 5.5 Add item counter, e.g. `3 of 12`
- [x] 5.6 Preserve approve/reject/resolve actions inside active slide
- [x] 5.7 Keep page-level queue navigation non-scrollable; allow constrained internal scrolling only for long evidence text

## 6. Tests

- [x] 6.1 Backend test: creating escalation writes required audit metadata
- [x] 6.2 Backend test: escalation create returns notification result and keeps item if notification fails
- [x] 6.3 Backend test: resolving escalation records reviewer and timestamp
- [x] 6.4 Frontend verification: escalation button appears only for escalating chat answers (`npm run lint`, `npm run build`)
- [x] 6.5 Frontend verification: review queue shows timestamp, creator, source, and lawyer fields (`npm run lint`, `npm run build`)
- [x] 6.6 Frontend verification: carousel navigation changes active review item without rendering long scrollable queue (`npm run lint`, `npm run build`)
