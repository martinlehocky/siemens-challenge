## 1. Data Model

- [x] 1.1 Create `evolve_suggestions.json` store with entries: `{ id, clause_id, clause_version_at_generation, pattern_description, supporting_contracts, proposed_change, confidence, status, pattern_fingerprint, created_at }`
- [x] 1.2 Add `meta.pending_evolve: bool` to clause schema (already in FR-02.1, ensure present on ingest)

## 2. Backend — Analysis Task

- [x] 2.1 Implement evolve analysis function: iterate clauses, compare `negotiation_history` outcomes to stated positions, detect deviations
- [x] 2.2 Compute confidence: 1 contract → low, 2–3 → medium, 4+ → high
- [x] 2.3 Check rejection fingerprints — skip pattern if previously rejected
- [x] 2.4 Generate suggestion and write to `evolve_suggestions.json`, set `meta.pending_evolve: true` on clause
- [x] 2.5 Spawn analysis as tokio background task on server startup
- [x] 2.6 Re-trigger analysis after any `negotiation_history` write

## 3. Backend — Evolve Endpoints

- [x] 3.1 Implement `GET /evolve` — return all pending suggestions
- [x] 3.2 Implement `POST /evolve/:id/approve` — apply proposed change, increment version, append history, clear `pending_evolve`, archive suggestion
- [x] 3.3 Handle version conflict in approve: return `409` if clause version changed since suggestion was generated
- [x] 3.4 Implement `POST /evolve/:id/reject` — archive suggestion with `rejected` status, store pattern fingerprint, clear `pending_evolve`
- [x] 3.5 Register all routes; add utoipa annotations

## 4. Frontend — Evolve Panel

- [x] 4.1 Evolve panel already handled in lawyer-dashboard change — ensure integration with these endpoints
- [x] 4.2 Display `pattern_description`, `supporting_contracts`, `confidence` badge, and `proposed_change` per suggestion
- [x] 4.3 Handle `409` conflict response on approve: show warning "Clause was modified — please review again"
