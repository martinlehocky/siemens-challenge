## Data Model

Create escalation review entries with this shape:

```json
{
  "id": "ESC-<timestamp-or-hash>",
  "type": "chat_escalation",
  "status": "pending_review",
  "created_at": "2026-04-25T12:00:00Z",
  "created_by": {
    "user_id": "string",
    "display_name": "string",
    "email": "string",
    "role": "business_user"
  },
  "created_from": {
    "source": "chat",
    "session_id": "string",
    "message_id": "string"
  },
  "lawyer": {
    "user_id": "string",
    "display_name": "string",
    "email": "string"
  },
  "question": "string",
  "answer": "string",
  "clause_ref": "string",
  "position_used": "preferred|fallback_1|fallback_2",
  "escalation_reason": "string",
  "next_action": "string",
  "reviewed_at": null,
  "reviewed_by": null
}
```

`created_at`, `created_by`, and `created_from` are required. If auth is unavailable in hackathon mode, use the signed-in display name/email from frontend state and set `user_id` to `local-user`.

## Backend

Add endpoints:

- `POST /escalations` creates a pending chat escalation review item and sends lawyer notification.
- `GET /escalations?status=pending_review` returns pending escalation review items.
- `POST /escalations/:id/resolve` marks item resolved and records `reviewed_at` and `reviewed_by`.

Notification can be email, Slack, or a local mock notifier. The API must report notification status so the UI can show whether the lawyer was notified.

## Frontend

Chat answer cards with `escalation_required: true` show an `Escalate` button. Clicking opens a compact form to select or enter lawyer recipient and add optional reason. Submit creates the review item and confirms notification.

Lawyer review queue combines clause review items, email queue items, evolve suggestions, and chat escalation items into one normalized queue. Every item displays:

- type
- clause or escalation title
- status
- created timestamp
- created by
- created from
- assigned lawyer or notified lawyer

## Carousel Review

Review queue page renders one active item at a time. Previous/Next controls and keyboard arrows move through the queue. Navigation animates the next item sliding in. The page itself should not use a long scrollable list for queue navigation.

Details inside a single item may use internal constrained scrolling only if needed for long evidence text, but primary queue movement remains carousel-based.
