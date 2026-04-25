## Why

Negotiation history accumulates over time but the playbook never updates itself. The Evolve feature detects patterns in that history and proposes playbook changes — always with lawyer approval before anything changes. FR-06.1 and FR-06.3–FR-06.6 are approved. FR-06.2/2a/2b (pattern detection thresholds) are skipped but spec'd for future.

## What Changes

- Background analysis task runs over `negotiation_history` for each clause, detecting deviation from stated positions
- When pattern detected: generates Evolve suggestion with plain-language description, supporting contracts, proposed change, confidence level
- Suggestions stored and surfaced in lawyer dashboard (`meta.pending_evolve: true`)
- Lawyer approves → clause updated, versioned, `pending_evolve` cleared
- Lawyer rejects → suggestion archived, not re-surfaced on next run

## Capabilities

### New Capabilities
- `evolve-analysis`: Continuously analyze negotiation history per clause and detect deviations from playbook positions
- `evolve-suggestion-generation`: Generate suggestion with pattern description, evidence, proposed change, confidence
- `evolve-approval`: Lawyer approves suggestion → clause updated, versioned, audit entry created
- `evolve-rejection`: Lawyer rejects suggestion → archived so it is never re-generated
- `evolve-pattern-threshold`: *(status: skipped)* Only generate suggestion when pattern appears in ≥2 contracts or consistent counterparty category
- `evolve-cross-contract`: *(status: skipped)* Cross-contract analysis independent of client/counterparty
- `evolve-counterparty-pattern`: *(status: skipped)* Same-client/counterparty repeated deviation detection

### Modified Capabilities
<!-- none -->

## Impact

- Backend: evolve analysis background task + suggestion store (`evolve_suggestions.json`)
- Backend: `GET /evolve`, `POST /evolve/:id/approve`, `POST /evolve/:id/reject` endpoints
- Approval updates clause fields, increments `meta.version`, records in `history`, clears `meta.pending_evolve`
- Frontend: evolve panel in lawyer dashboard (covered by lawyer-dashboard change)
