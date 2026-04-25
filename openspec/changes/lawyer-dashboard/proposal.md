## Why

Lawyers have no dedicated interface to manage the playbook. They cannot see clause statuses at a glance, edit clause fields, review pending items, act on Evolve suggestions, or browse negotiation history. FR-04.1, FR-04.2, FR-04.3, FR-04.4, FR-04.5, and FR-04.6 all require a lawyer-facing dashboard.

## What Changes

- New `/dashboard` page in livebook-ui showing all clauses with status, last counterparty, and open-item indicators
- Clauses with open items (pending review, Evolve suggestions, unacknowledged escalations) sorted to top automatically
- Inline field editing per clause without re-uploading
- Clause detail view showing original extracted text alongside structured data (FR-04.2, previously skipped — included here)
- Evolve suggestion review panel: approve, edit, or reject proposals
- Negotiation history view per clause with jurisdiction and outcome filters

## Capabilities

### New Capabilities
- `clause-dashboard`: Overview of all clauses with status, last counterparty, open-item sort
- `clause-detail-view`: Full structured data + original source text for any clause (FR-04.2)
- `dashboard-inline-edit`: Lawyer edits any clause field directly in the dashboard
- `evolve-suggestion-review`: Lawyer reviews, approves, edits, or rejects Evolve suggestions from dashboard
- `negotiation-history-view`: Per-clause history of past outcomes, filterable by jurisdiction and outcome

### Modified Capabilities
<!-- none -->

## Impact

- Frontend: new `frontend/livebook-ui/src/app/dashboard/` page and sub-components
- Backend: `GET /playbook` (all clauses) and `GET /playbook/:clause_id` (single clause) endpoints needed if not already present
- Backend: `GET /playbook/:clause_id/evolve` and `POST /playbook/:clause_id/evolve/:id/approve|reject` endpoints (see evolve-feature change)
- Uses existing `PATCH /playbook/:clause_id` and `POST /playbook/:clause_id/approve` from playbook-review-flow
