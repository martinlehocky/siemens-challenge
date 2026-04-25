## 1. Backend — Question Endpoint Refactor

- [x] 1.1 Change `GET /question` to `POST /question` accepting JSON body `{ q: string, history?: [{role, content}] }`
- [x] 1.2 Keep backward-compat: if `q` query param present on GET, treat as POST with empty history
- [x] 1.3 Update prompt construction to inject `history` turns before the user question (truncate to last 10)
- [x] 1.4 Instruct AI to return structured JSON: `{ answer, clause_ref, position_used, escalation_required, next_action }`
- [x] 1.5 After AI response, cross-check matched clause's `always_escalate` and `escalation_trigger` fields — override `escalation_required` if clause data says true
- [x] 1.6 Ensure `answer` starts with `⚠ ESCALATION REQUIRED: ...` block when `escalation_required` is true
- [x] 1.7 Update utoipa annotations for new request/response shape

## 2. Frontend — Chat UI

- [x] 2.1 Update API call to `POST /question` with `history` built from prior chat turns
- [x] 2.2 Render clause reference as a chip/badge below each answer
- [x] 2.3 Render escalation warning block in a visually distinct style (red border / alert box) when `escalation_required: true`
- [x] 2.4 Display `next_action` as a highlighted call-to-action below the answer
- [x] 2.5 Add "Copy" button — copies formatted plain text (answer + ref + position + escalation status) to clipboard
- [x] 2.6 Add "Share" button — encodes answer in URL params and copies shareable link to clipboard
- [x] 2.7 Handle shared link route: decode URL params and display answer without re-querying
