## 1. Data Model

- [x] 1.1 Add `low_confidence: bool` field to clause schema in `playbook.json`
- [x] 1.2 Add `meta.review_status` field (`"pending"` | `"approved"`) to clause schema
- [x] 1.3 Update `POST /playbook` ingest logic to compute `low_confidence` from completeness check of 7 required fields
- [x] 1.4 Update `POST /playbook` ingest logic to set `meta.review_status: "pending"` on all extracted clauses

## 2. Backend Routes

- [x] 2.1 Implement `GET /playbook/review` — returns all clauses sorted: low-confidence pending first, then normal pending, then approved
- [x] 2.2 Implement `POST /playbook/:clause_id/approve` — sets `meta.review_status: "approved"`, persists, returns updated clause
- [x] 2.3 Implement `PATCH /playbook/:clause_id` — partial merge of fields, increments `meta.version`, resets `meta.review_status` to `"pending"`, returns 404 if not found
- [x] 2.4 Register new routes in `backend/src/routes/mod.rs`
- [x] 2.5 Add utoipa doc annotations to all three new endpoints for Swagger UI

## 3. Frontend — Review Page

- [x] 3.1 Create `frontend/livebook-ui/src/app/review/page.tsx` — lawyer review page
- [x] 3.2 Display clause list with confidence badge (`low confidence` / `ok`) and `review_status`
- [x] 3.3 Implement inline field editing per clause (form fields for each of the 7 required fields)
- [x] 3.4 Wire up approve button → `POST /playbook/:clause_id/approve`
- [x] 3.5 Wire up save button → `PATCH /playbook/:clause_id`
- [x] 3.6 Low-confidence and pending clauses sorted to top (matching API sort order)
- [x] 3.7 Link to review page from main navigation
