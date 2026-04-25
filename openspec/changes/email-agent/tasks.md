## 1. Data Model

- [x] 1.1 Create `email_queue.json` store with entries: `{ id, raw_email_hash, subject, body, extracted: { counterparty, clauses: [{clause_id, outcome, escalated}] }, low_confidence, status, created_at }`

## 2. Backend — Ingest Endpoint

- [x] 2.1 Implement `POST /email/ingest` accepting `{ subject, body, thread }` JSON
- [x] 2.2 Hash thread content (FNV-1a) and skip duplicates already in queue
- [x] 2.3 Call OpenAI to extract: counterparty, clause IDs, outcomes, escalation
- [x] 2.4 Set `low_confidence: true` if any extracted field is empty
- [x] 2.5 Append to `email_queue.json` with `status: pending_review`
- [x] 2.6 Return `201` with the queue entry ID

## 3. Backend — Review Queue Endpoints

- [x] 3.1 Implement `GET /email/queue` — return all entries (filter by `status: pending_review` by default)
- [x] 3.2 Implement `POST /email/queue/:id/approve` — append outcome to matched clause `negotiation_history`, set entry status to `approved`
- [x] 3.3 Implement `POST /email/queue/:id/reject` — set entry status to `rejected`, no clause change
- [x] 3.4 Return `422` if approved outcome references unknown clause ID
- [x] 3.5 Register all routes; add utoipa annotations

## 4. Backend — Background Processing

- [x] 4.1 Spawn tokio background task on server startup that keeps ingest loop alive
- [x] 4.2 Task processes any unprocessed entries in queue on startup (handles restart recovery)

## 5. Frontend — Email Queue in Dashboard

- [x] 5.1 Add "Email Queue" tab or section in lawyer dashboard
- [x] 5.2 List pending queue entries with extracted fields displayed
- [x] 5.3 Approve and Reject buttons per entry
- [x] 5.4 `low_confidence` entries visually flagged for priority review
