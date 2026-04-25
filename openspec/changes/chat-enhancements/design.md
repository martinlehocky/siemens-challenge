## Context

`GET /question?q=...` sends a single question + playbook JSON to OpenAI and returns a raw string. No structured response format, no escalation detection, no session continuity. Business users get inconsistent answers with no indication of what clause was consulted or what to do next.

## Goals / Non-Goals

**Goals:**
- Structured JSON response from `GET /question` with fields: `answer`, `clause_ref`, `position_used`, `escalation_required`, `next_action`
- Session history passed as optional `history` array in request body (chat-style)
- Escalation flag derived from clause data, not AI inference

**Non-Goals:**
- Real-time streaming responses (out of scope per PRD)
- User authentication or per-user session storage (out of scope)
- Multi-language support beyond English/German

## Decisions

**Decision: Return structured JSON instead of plain string**
Enables frontend to render clause ref chip, escalation banner, and next-action separately. Breaking change to `GET /question` — client updated simultaneously.

**Decision: Session context as client-provided `history` array**
No server-side session storage. Client sends `[{ role, content }]` array. Stateless backend — simpler, no session cleanup needed. Matches OpenAI chat format directly.

**Decision: Escalation flag derived from clause `always_escalate` + `escalation_trigger` match, not AI guess**
Deterministic. AI cannot be trusted to consistently detect escalation. System checks matched clause fields after AI identifies the relevant clause.

**Decision: `GET /question` → `POST /question` for history support**
GET cannot reliably carry a request body. Change to POST. Old `?q=` query param still accepted for backward compat with no history.

## Risks / Trade-offs

- **Breaking change to response shape** → Frontend must be updated at the same time. Mitigation: deploy together.
- **Context window growth** → Long conversations pass large history arrays. Mitigation: truncate to last N=10 turns.
