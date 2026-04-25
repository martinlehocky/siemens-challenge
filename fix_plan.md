# Fix Plan — Siemens Challenge

## NEXT:
OpenSpec implementation complete. Build/test green.

Email forward feature is implemented in-app, but not yet production end-to-end.
Remaining external setup:

- [ ] Provision inbound email address (`learn@livebook.ai`) with Postmark, Mailgun, SendGrid Inbound Parse, or equivalent.
- [ ] Point MX/DNS for the mailbox domain to the selected provider.
- [ ] Expose backend over a public HTTPS URL and configure provider webhook to `POST /email/ingest`.
- [ ] Map provider payload to Livebook JSON: `{ subject, body, thread }`.
- [ ] Add webhook authentication/signature validation before accepting inbound email.
- [ ] Move OpenAI key/model config to deployment secrets; remove any local demo secret from runtime setup.
- [ ] Run an end-to-end smoke test: forward customer thread -> queue item appears -> lawyer approves -> negotiation history updates -> Evolve suggestion appears.
- [ ] Decide whether skipped lawyer notification (`FR-05.6`) stays dashboard-only or needs Slack/email notification before demo.

## Priority 1 — Core Features

- [x] chat-escalation-review — manual chat escalation, lawyer notification, review metadata, carousel queue
  refs: openspec/changes/chat-escalation-review/tasks.md
- [x] lawyer-dashboard — field-level inline edit + edit-then-approve evolve suggestion
  refs: openspec/changes/lawyer-dashboard/tasks.md
- [x] playbook-review-flow — replace JSON textarea with explicit 7 required field editors
  refs: openspec/changes/playbook-review-flow/tasks.md
- [x] clause-versioning — clause history[], audit snapshots on approve, /playbook/:id/history, /restore/:version
  refs: openspec/changes/clause-versioning/tasks.md
- [x] evolve-feature — retrigger evolve analysis after every negotiation_history write path
  refs: openspec/changes/evolve-feature/tasks.md
- [x] chat-enhancements — public shared answer route that works without login
  refs: openspec/changes/chat-enhancements/tasks.md
- [x] email-agent — OpenAI extraction + durable background processing loop
  refs: openspec/changes/email-agent/tasks.md
- [x] email-derived-insights — forwarded email insights feed negotiation history and Evolve review
  refs: openspec/changes/email-derived-insights/tasks.md

## Priority 2 — Secondary Features

- [x] Add local Codex agent config from template and ignore it in git
  refs: /Users/joeldebeljak/own_repos/hackathon/template/.codex

## Blocked

(leer)

## Done

- [x] 2026-04-25 — Chat escalation review queue implemented and verified (`cargo test`, `npm run lint`, `npm run build`)
- [x] 2026-04-25 — Backend endpoints + tests green (`cargo test`)
- [x] 2026-04-25 — Frontend dashboard/review/chat integration implemented
- [x] 2026-04-25 — OpenSpec validation wording fixed for skipped/future requirements
- [x] 2026-04-25 — Field-level editing, share route, OpenAI email extraction, background loop, evolve retrigger coverage
- [x] 2026-04-25 — Removed ReactFlow runtime dependency from Version History and restored frontend type-check
- [x] 2026-04-25 — Added pure Rust PDF extraction fallback when `pdftotext` is unavailable
- [x] 2026-04-25 — Frontend production build green
- [x] 2026-04-26 — Email-derived insights implemented and verified (`cargo test`, `npm run lint`, `npm run build`)
