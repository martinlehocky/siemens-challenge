# Fix Plan — Siemens Challenge

## NEXT:
OpenSpec implementation complete. Chat escalation review implemented. Build/test green.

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
