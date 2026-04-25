## 1. Backend Email Insights

- [x] 1.1 Enrich email extraction prompt and local fallback with confidence, evidence, and rationale fields.
- [x] 1.2 Make email approval append source-tagged negotiation history once per queue item and clause.
- [x] 1.3 Keep approval idempotent and still trigger Evolve after newly applied insights.
- [x] 1.4 Add backend tests for enriched extraction, low confidence, and idempotent history application helpers.

## 2. Frontend Lawyer Review

- [x] 2.1 Add Email Insights types, state, fetch, approve, and reject actions to `LawyerDashboard`.
- [x] 2.2 Render pending email insight items with forwarding address, extracted clauses, confidence, evidence, and rationale.
- [x] 2.3 Refresh clauses and Evolve suggestions after email approve/reject actions.

## 3. Verification

- [x] 3.1 Run backend tests or compile checks covering email/evolve paths.
- [x] 3.2 Run frontend lint/build checks for dashboard changes.
