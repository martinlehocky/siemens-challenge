## 1. Backend — Question Endpoint Refactor

- [ ] 1.1 Change `GET /question` to `POST /question` accepting JSON body `{ q: string, history?: [{role, content}] }`
- [ ] 1.2 Keep backward-compat: if `q` query param present on GET, treat as POST with empty history
- [ ] 1.3 Update prompt construction to inject `history` turns before the user question (truncate to last 10)
- [ ] 1.4 Instruct AI to return structured JSON: `{ answer, clause_ref, position_used, escalation_required, next_action }`
- [ ] 1.5 After AI response, cross-check matched clause's `always_escalate` and `escalation_trigger` fields — override `escalation_required` if clause data says true
- [ ] 1.6 Ensure `answer` starts with `⚠ ESCALATION REQUIRED: ...` block when `escalation_required` is true
- [ ] 1.7 Update utoipa annotations for new request/response shape

## 2. Frontend — Chat UI

- [ ] 2.1 Update API call to `POST /question` with `history` built from prior chat turns
- [ ] 2.2 Render clause reference as a chip/badge below each answer
- [ ] 2.3 Render escalation warning block in a visually distinct style (red border / alert box) when `escalation_required: true`
- [ ] 2.4 Display `next_action` as a highlighted call-to-action below the answer
- [ ] 2.5 Add "Copy" button — copies formatted plain text (answer + ref + position + escalation status) to clipboard
- [ ] 2.6 Add "Share" button — encodes answer in URL params and copies shareable link to clipboard
- [ ] 2.7 Handle shared link route: decode URL params and display answer without re-querying
