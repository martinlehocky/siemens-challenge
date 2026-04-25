## Why

Every clause change — whether from lawyer edits or approved Evolve suggestions — must be traceable. Without version history, lawyers cannot audit who changed what, when, or why, and cannot restore a previous state if a change is incorrect. FR-02.3 and FR-02.4 require this.

## What Changes

- Add `history` array to every clause, recording each prior version with `approved_by`, `timestamp`, and the full previous field values
- Increment `meta.version` on every approved change (edit + approve cycle, or Evolve approval)
- Expose `GET /playbook/:clause_id/history` to retrieve full version history for a clause
- Expose `POST /playbook/:clause_id/restore/:version` to roll back to any prior version

## Capabilities

### New Capabilities
- `clause-audit-trail`: Every approved change to a clause records who approved it, when, and the previous state
- `clause-history-view`: Lawyer can retrieve full history for any clause, filterable by date
- `clause-restore`: Lawyer can restore any previous clause version

### Modified Capabilities
<!-- none -->

## Impact

- Data model: add `history: []` array to clause schema in `playbook/playbook.json`
- Backend: two new routes in `backend/src/routes/playbook.rs`
- Existing `POST /playbook/:clause_id/approve` updated to snapshot current state into `history` before applying the change
- Frontend: history panel in lawyer-dashboard clause detail view
