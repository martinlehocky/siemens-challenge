## 1. OpenSpec

- [x] 1.1 Create proposal, design, tasks, and capability specs
- [x] 1.2 Validate artifact shape against existing OpenSpec changes

## 2. Backend

- [x] 2.1 Add tabular review data model and JSON store
- [x] 2.2 Implement `POST /tabular-review`
- [x] 2.3 Implement `GET /tabular-review`
- [x] 2.4 Implement `GET /tabular-review/:session_id`
- [x] 2.5 Implement `POST /tabular-review/:session_id/apply-insights`
- [x] 2.6 Register routes and OpenAPI docs
- [x] 2.7 Add backend unit tests for scoring, session shape, and insight application helpers
- [x] 2.8 Escalate business-uploaded sessions with deviations to Legal Counsel

## 3. Frontend

- [x] 3.1 Add `Tabular Review` sidebar tab for lawyers and business users
- [x] 3.2 Add upload area, status, and session refresh
- [x] 3.3 Add KPI strip, filters, table, and detail panel
- [x] 3.4 Wire `Generate Evolve Suggestions` action
- [x] 3.5 Hide Evolve insight generation from business users

## 4. Verification

- [x] 4.1 Run OpenSpec validation if available
- [x] 4.2 Run `cargo test`
- [x] 4.3 Run `npm run lint`
- [x] 4.4 Run `npm run build`
