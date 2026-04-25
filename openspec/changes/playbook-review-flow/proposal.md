## Why

After a playbook is uploaded and AI-extracted, lawyers have no way to review, correct, or approve the extracted clause data before it becomes active. This is required by FR-01.3, FR-01.4, and FR-01.6 before Livebook can be trusted in production.

## What Changes

- Add a `GET /playbook/review` endpoint that returns all extracted clauses with confidence flags
- Add a `PATCH /playbook/:clause_id/approve` endpoint to approve individual clauses
- Add a `PATCH /playbook/:clause_id` endpoint to edit individual clause fields before approval
- Backend flags each clause as `low_confidence` if any required field is missing (preferred, fallback_1, fallback_2, red_line, escalation_trigger, always_escalate, keywords)
- Pending-review clauses are surfaced first, low-confidence clauses marked for priority review
- Frontend: new `/review` page in livebook-ui showing all clauses awaiting lawyer sign-off

## Capabilities

### New Capabilities
- `playbook-confidence-flagging`: Auto-assess each clause completeness on ingest; set `low_confidence: true` if any required field absent
- `lawyer-clause-review`: Lawyer can view all extracted clauses, see confidence status, and approve or reject each one
- `lawyer-clause-edit`: Lawyer can edit any clause field inline before approving

### Modified Capabilities
<!-- none -->

## Impact

- Backend: new routes in `backend/src/routes/playbook.rs`
- Data model: add `meta.review_status` (`pending` | `approved`) and `low_confidence: bool` to each clause
- Frontend: new page `frontend/livebook-ui/src/app/review/`
- Existing `PATCH /playbook` endpoint unchanged — still used for approved batch updates
