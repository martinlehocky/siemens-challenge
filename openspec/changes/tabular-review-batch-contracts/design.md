## Context

The current system stores playbook clauses in `playbook/playbook.json` and uses `negotiation_history` to drive Evolve suggestions. Email ingest can append negotiated outcomes after review, but no batch contract review exists.

## Goals / Non-Goals

**Goals:**
- Upload multiple negotiated NDA files in one session
- Compare against the latest current playbook snapshot
- Produce auditable rows with outcome, score, evidence, confidence, and rationale
- Let business users upload reviews and escalate deviating sessions to Legal Counsel
- Let lawyers generate Evolve suggestions from review insights

**Non-Goals:**
- Automatic playbook mutation
- Full redline/diff generation
- Replacing the existing Evolve approval flow
- Automatic Evolve insight application for business uploads

## Decisions

**Decision: Store review sessions in `tabular_reviews.json`**
A flat JSON store matches existing hackathon persistence (`email_queue.json`, `evolve_suggestions.json`) and keeps review lifecycle separate from playbook clauses.

**Decision: Latest playbook means current `playbook/playbook.json`**
The comparison uses whatever clauses are currently persisted, including each clause's `meta.version`. Historical snapshot selection is out of scope.

**Decision: Outcome score is ordinal and fixed**
`preferred=0`, `fallback_1=1`, `fallback_2=2`, `red_line_breached=3`. This keeps dashboard metrics simple and auditable.

**Decision: Applying insights appends negotiation history only**
`POST /tabular-review/:session_id/apply-insights` appends high-confidence matched rows to clause `negotiation_history` and runs existing Evolve analysis. Clause fields are not edited directly.

**Decision: Business deviations create review escalations**
Business uploads include uploader metadata. If any row has `deviation_score > 0`, the session stores an `escalation_id` and queues a pending Legal Counsel review item using the existing escalation queue. Lawyers remain responsible for generating and approving Evolve suggestions.

## Risks / Trade-offs

- **AI matching may be imperfect** -> Store confidence, evidence, and rationale for lawyer inspection.
- **Flat JSON persistence** -> Acceptable for single-user hackathon demo.
- **Large uploads can be slow** -> Batch processing is synchronous for demo simplicity.
