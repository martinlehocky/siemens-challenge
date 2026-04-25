## Context

No lawyer UI exists. The only interfaces are raw API endpoints. Lawyers need a single page to see all clause statuses, act on pending items, edit clauses, and review Evolve suggestions — all without using API tools directly.

## Goals / Non-Goals

**Goals:**
- Dashboard as the primary lawyer entry point
- Open items auto-surfaced at top (no manual sorting needed)
- All FR-04 requirements addressed including the previously-skipped FR-04.2 (clause detail + original text)

**Non-Goals:**
- Role-based access control (no auth in scope)
- Mobile-optimized layout (desktop-first for demo)
- Real-time push updates (polling acceptable)

## Decisions

**Decision: Single-page dashboard with expandable clause rows**
Avoids full page navigation for common operations (edit, approve, reject Evolve). Clause detail expands inline. Full detail view available via dedicated route for deep-links.

**Decision: Original source text stored on ingest for FR-04.2**
During `POST /playbook`, alongside `playbook.json`, store `playbook_raw.txt` extracted text keyed by clause. `GET /playbook/:clause_id` returns both structured data and the relevant raw text segment.

**Decision: Clause status derived from data, not stored separately**
Status is computed: `pending` if `review_status === "pending"`, `evolve` if `meta.pending_evolve === true`, `escalated` if any negotiation history entry has `escalated: true` and is unacknowledged, otherwise `ok`. No redundant status field.

## Risks / Trade-offs

- **Raw text clause segmentation is approximate** → AI extraction maps text to clause IDs; boundaries may not be exact. For FR-04.2 demo purposes this is acceptable.
- **Polling for updates** → Lawyer may not see new items immediately. Mitigation: poll every 30s or add manual refresh button.
