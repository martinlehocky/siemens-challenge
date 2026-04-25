## 1. Backend — Read Endpoints

- [ ] 1.1 Implement `GET /playbook` — return all clauses with computed status field
- [ ] 1.2 Implement `GET /playbook/:clause_id` — return single clause with structured data + raw source text segment
- [ ] 1.3 Store raw text segments keyed by `clause_id` during `POST /playbook` ingest (alongside `playbook.json`)
- [ ] 1.4 Register new routes in `backend/src/routes/mod.rs`
- [ ] 1.5 Add utoipa annotations

## 2. Frontend — Dashboard Page

- [ ] 2.1 Create `frontend/livebook-ui/src/app/dashboard/page.tsx`
- [ ] 2.2 Fetch all clauses from `GET /playbook` on load, poll every 30s
- [ ] 2.3 Compute display status per clause: `review pending` / `evolve suggestion` / `escalated` / `ok`
- [ ] 2.4 Sort: open-item clauses first, then alphabetical
- [ ] 2.5 Display columns: name, position level, last counterparty, status badge

## 3. Frontend — Clause Detail

- [ ] 3.1 Expandable clause row or modal showing all FR-02.1 fields
- [ ] 3.2 Raw source text panel alongside structured data (fallback: "No source text available")
- [ ] 3.3 Inline edit mode: click field → editable input, Save/Cancel buttons → `PATCH /playbook/:clause_id`
- [ ] 3.4 Approve button → `POST /playbook/:clause_id/approve`
- [ ] 3.5 Version history panel → `GET /playbook/:clause_id/history` with restore button per entry

## 4. Frontend — Evolve Panel

- [ ] 4.1 Show pending Evolve suggestion for clauses with `meta.pending_evolve: true`
- [ ] 4.2 Approve button → calls evolve approve endpoint, refreshes clause
- [ ] 4.3 Reject button → calls evolve reject endpoint, refreshes clause
- [ ] 4.4 Edit-then-approve: editable fields pre-filled with suggestion values

## 5. Frontend — Negotiation History Panel

- [ ] 5.1 Negotiation history tab in clause detail showing all `negotiation_history` entries
- [ ] 5.2 Jurisdiction filter dropdown
- [ ] 5.3 Outcome filter dropdown (`preferred` | `fallback_1` | `fallback_2` | `red_line_breached`)
- [ ] 5.4 Empty state: "No negotiation history yet"
