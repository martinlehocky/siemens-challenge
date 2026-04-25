## 1. Data Model

- [ ] 1.1 Add `history: []` array to clause schema — populated on ingest as empty
- [ ] 1.2 Define history entry shape: `{ version, fields_snapshot, approved_by, timestamp, action }` where `action` is `"edit"` or `"restore"`

## 2. Backend — Approve Update

- [ ] 2.1 Update `POST /playbook/:clause_id/approve` to snapshot current clause fields into `history` before applying the approval
- [ ] 2.2 Include `approved_by` (from request body or default `"lawyer"`) and UTC `timestamp` in snapshot

## 3. Backend — New Routes

- [ ] 3.1 Implement `GET /playbook/:clause_id/history` — return `history` array sorted oldest-first, support optional `from`/`to` query params
- [ ] 3.2 Implement `POST /playbook/:clause_id/restore/:version` — copy snapshot fields, increment `meta.version`, append restore history entry, set `review_status: approved`
- [ ] 3.3 Register new routes in `backend/src/routes/mod.rs`
- [ ] 3.4 Add utoipa doc annotations to both new endpoints

## 4. Frontend — History Panel

- [ ] 4.1 Add history panel to clause detail view in lawyer dashboard
- [ ] 4.2 List all history entries with version number, `approved_by`, `timestamp`, and `action`
- [ ] 4.3 Add "Restore" button per history entry → calls `POST /playbook/:clause_id/restore/:version`
- [ ] 4.4 Reload clause data after successful restore
