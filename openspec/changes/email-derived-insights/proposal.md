## Why

Forwarded negotiation email threads should produce the same kind of structured playbook learning as Tabular Review: evidence-backed outcomes enter the system, Evolve sees the new negotiation history, and lawyers approve any clause changes before the playbook changes.

## What Changes

- Enrich email extraction with review-grade insight fields: confidence, evidence, rationale, jurisdiction, amount, and escalation.
- Treat lawyer approval of an email queue item as applying insights to clause `negotiation_history`, with source metadata and duplicate protection.
- Run Evolve analysis after approved email insights so clause-level recommendations appear in the existing lawyer review flow.
- Add a lawyer-facing Email Insights review panel with pending forwarded threads, extracted clause rows, approve/reject actions, and the forwarding address.

## Capabilities

### New Capabilities

- `email-derived-insights`: Email-derived negotiation outcomes become reviewable insights that feed negotiation history and Evolve recommendations.

### Modified Capabilities

<!-- none -->

## Impact

- Backend: enrich `POST /email/ingest` extraction shape and `POST /email/queue/:id/approve` persistence metadata.
- Backend: keep existing `/email/queue` review endpoints, but make approval idempotent and Evolve-triggering like Tabular Review.
- Frontend: add Email Insights review UI to the lawyer dashboard.
- OpenAPI: update Email endpoint schemas through existing utoipa annotations.
