## Why

The existing `GET /question` endpoint returns raw AI output with no formatting guarantees. FR-03.2–FR-03.6 require structured answers: plain language, clause references, visible escalation warnings, multi-turn conversation context, and shareable export — none of which exist today.

## What Changes

- Answers always include a clause reference line (`Based on: <clause_id> — <name>, position: <level>`)
- Answers for escalating clauses lead with a visible `⚠ ESCALATION REQUIRED` block
- Session context maintained across follow-up questions within a chat session
- Any answer can be exported as plain text or a shareable link
- Answer language is plain, jargon-free, and ends with a clear next-action statement

## Capabilities

### New Capabilities
- `structured-answer-format`: Every answer contains clause reference, position level used, and plain-language guidance
- `escalation-warning`: Answers for always-escalate or trigger-matched clauses lead with a mandatory escalation block
- `chat-session-context`: Conversation history sent to AI on follow-ups so users never re-explain the situation
- `answer-export`: Business user can copy plain text or get a shareable link for any answer

### Modified Capabilities
<!-- none -->

## Impact

- Backend: update `GET /question` prompt construction and response structure
- Backend: add session state management (in-memory or token-based context window)
- Frontend: chat UI updates for escalation banner, clause ref chip, copy/share button
- No new endpoints required — session context passed as request field
