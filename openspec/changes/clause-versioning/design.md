## Context

Clauses in `playbook/playbook.json` currently have `meta.version` as an integer but no history storage. Every write overwrites the previous state. FR-02.3 requires recording who approved each change and what the previous version contained. FR-02.4 requires retaining the full history across all versions with restore capability.

## Goals / Non-Goals

**Goals:**
- Append-only history array per clause — never mutate past entries
- Snapshot on every approved change (approve endpoint, Evolve approval)
- Expose history read and restore endpoints

**Non-Goals:**
- Diffing / visual diff between versions (nice to have, not required)
- History for unapproved/draft edits (only approved changes are versioned)
- Global playbook changelog (per-clause history sufficient for FR-02.4)

## Decisions

**Decision: History stored inline in `playbook.json` as `history` array per clause**
No external database in scope. Inline storage keeps the system self-contained. Each history entry is a snapshot of the full clause fields (not a diff) so any version can be restored without replaying deltas.

**Decision: Snapshot taken before applying change, not after**
`history[n]` represents the state *before* the n+1 change. This means `history[0]` is the original AI-extracted state, and the current top-level fields always represent the latest approved state.

**Decision: Restore creates a new version, not a rollback**
Restoring version N copies that snapshot's fields to the current clause and increments `meta.version`. The history is never truncated — restores are auditable.

## Risks / Trade-offs

- **JSON file grows unbounded** → Acceptable for hackathon. For production: archive old versions to cold storage after N entries.
- **No conflict resolution** → Single-user assumption. Two simultaneous edits would lose one. Mitigation: serialize writes.
