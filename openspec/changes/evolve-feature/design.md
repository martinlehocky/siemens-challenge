## Context

Each clause has a `negotiation_history` array. No analysis runs over it. The Evolve feature must detect when actual negotiation outcomes deviate from the stated playbook position and propose an update. Lawyer approval is always required before any clause changes.

## Goals / Non-Goals

**Goals:**
- Detect outcome deviations in negotiation history
- Generate human-readable suggestions with evidence
- Safe approval/rejection cycle — playbook never auto-modified
- Rejection archived to prevent re-surfacing

**Non-Goals:**
- Statistical threshold enforcement (FR-06.2/2a/2b skipped — demo uses pre-loaded data)
- Cross-contract pattern analysis (skipped)
- Real-time streaming suggestion generation

## Decisions

**Decision: Suggestions stored in `evolve_suggestions.json`**
Separate from `playbook.json` to keep suggestion lifecycle (pending/approved/rejected/archived) independent of clause data. Suggestion approval writes to clause, not the other way around.

**Decision: Analysis triggered on a schedule + on negotiation history change**
Tokio background task runs on startup and after every `negotiation_history` update. No separate cron needed.

**Decision: Confidence level is low/medium/high based on number of supporting contracts**
1 contract → low. 2-3 → medium. 4+ → high. Simple heuristic, matches FR-06.3.

**Decision: Rejection archived by suggestion ID — not re-generated if same pattern re-detected**
Rejection stores a fingerprint of the detected pattern. Analysis skips pattern if fingerprint matches archived rejection.

## Risks / Trade-offs

- **Demo uses pre-loaded data** → Pattern detection logic not fully exercised. Mitigation: seed `negotiation_history` with sample outcomes showing clear deviations.
- **Suggestion may become stale** → If clause is manually edited after suggestion generated, suggestion may be based on outdated state. Mitigation: suggestions invalidated when their target clause version changes.
