## Context

The existing `POST /playbook` endpoint uploads a PDF, extracts clauses via OpenAI, and writes `playbook/playbook.json`. There is no review step — extracted data goes live immediately. Lawyers have no visibility into what was extracted or any mechanism to correct errors before the playbook is used to answer business user questions.

Required fields per clause (FR-02.1): `preferred`, `fallback_1`, `fallback_2`, `red_line`, `escalation_trigger`, `always_escalate`, `keywords`. If any are absent the clause is low-confidence (FR-01.6).

## Goals / Non-Goals

**Goals:**
- Surface confidence flags on ingest so lawyers immediately see which clauses need attention
- Provide API endpoints for clause-level review, edit, and approval
- Ensure no extracted clause is treated as authoritative until explicitly approved

**Non-Goals:**
- Real-time streaming of extraction progress
- Batch approval of multiple clauses in one click (can be added later)
- Re-triggering AI re-extraction of individual clauses

## Decisions

**Decision: Confidence via completeness check only (not AI self-score)**
FR-01.6 explicitly specifies Option B. No AI confidence score stored — only a `low_confidence: bool` derived from field presence. Simple, auditable, no additional LLM cost.

**Decision: `review_status` per clause, not global playbook state**
Individual clause approval is more granular than a playbook-wide flag. Lawyers can approve clauses incrementally. A playbook is "active" once at least one clause is `approved`; remaining `pending` clauses are shown at top of dashboard (FR-04.4).

**Decision: Separate endpoints for review-list, edit, and approve**
`GET /playbook/review` — returns pending/low-confidence clauses prioritized.
`PATCH /playbook/:clause_id` — edit any field on a single clause.
`POST /playbook/:clause_id/approve` — transitions `review_status` to `approved`.
Keeps the existing `PATCH /playbook` (bulk append) unchanged.

**Decision: `meta.review_status` and `low_confidence` added to in-memory JSON**
No external database in scope. Fields are persisted in `playbook/playbook.json` alongside existing fields.

## Risks / Trade-offs

- **Flat JSON store** → No concurrent write safety. For hackathon single-user demo this is acceptable. Mitigation: serialize writes.
- **Confidence check is binary** → A clause with all fields populated but nonsensical values still shows `low_confidence: false`. Mitigation: lawyer review is the quality gate.
- **No auth** → Any client can approve clauses. Out of scope per PRD. Mitigation: noted in out-of-scope section.
