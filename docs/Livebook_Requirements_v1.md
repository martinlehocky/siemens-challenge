# Livebook — Product Requirements Document

*Siemens Legal Hackathon 2026 · Version 1.0 · Confidential*

---

> Every team here will build a chatbot that talks to a playbook.
> We built something different: **a system that listens.**
>
> Other tools make the playbook searchable. Livebook makes it self-aware.

---

## Requirements summary

| Section | Total | Approved | Skipped |
|---|---|---|---|
| FR-01 · Playbook ingestion | 6 | 6 | 0 |
| FR-02 · Knowledge schema | 4 | 4 | 0 |
| FR-03 · Business user interface (chat) | 6 | 6 | 0 |
| FR-04 · Lawyer interface | 6 | 5 | 1 |
| FR-05 · Email agent | 6 | 4 | 2 |
| FR-06 · Evolve feature | 9 | 4 | 5 |
| **Total** | **37** | **29** | **8** |

---

## FR-01 · Playbook ingestion

Covers how existing playbook documents enter the Livebook system and are prepared for AI reasoning.

| ID | Requirement | Status |
|---|---|---|
| FR-01.1 | Livebook must accept an existing playbook document as input and make its contents available for further processing. | ✅ Approved |
| FR-01.2 | Livebook must automatically analyze the contents of an uploaded playbook and extract the clause structure — including positions, red lines, and escalation rules — into a structured, machine-readable format. | ✅ Approved |
| FR-01.3 | Before the extracted clause structure becomes active and usable in Livebook, a lawyer must be able to review it and confirm that the system has interpreted the playbook correctly. | ✅ Approved |
| FR-01.4 | During the review process, the lawyer must be able to correct any extracted field before approving it. | ✅ Approved |
| FR-01.5 | Livebook must be able to process any type of contract playbook — not just NDAs — without requiring any changes to the system itself. | ✅ Approved |
| FR-01.6 | For each extracted clause, Livebook must automatically assess confidence based on completeness — if any required field is missing (preferred position, fallback positions, red line, escalation trigger, keywords), the clause is flagged as incomplete and surfaced to the lawyer for priority review. | ✅ Approved |

### Notes

**FR-01.6 — Confidence model:** Confidence is determined by a completeness check only (Option B). The required fields per clause are: preferred position, fallback 1, fallback 2, red line, escalation trigger, always-escalate flag, and keywords. If any field is missing, confidence is automatically low. No AI self-assessment is used.

---

## FR-02 · Knowledge schema

Defines how all playbook knowledge is stored internally — the universal data structure that powers every feature in Livebook.

| ID | Requirement | Status |
|---|---|---|
| FR-02.1 | All playbook knowledge extracted from a document must be stored as a structured, consistent data format containing the following fields for every clause: clause ID, name, preferred position, fallback 1, fallback 2, red line, escalation trigger, always-escalate flag, keywords, negotiation history, and metadata (version number, approved by, last updated). | ✅ Approved |
| FR-02.2 | The knowledge structure must be identical regardless of the type of playbook that was uploaded — the same fields apply whether the playbook covers NDAs, software licensing, supplier agreements, or any other contract type. | ✅ Approved |
| FR-02.3 | Every change made to a clause — whether by a lawyer manually or triggered by an approved Evolve suggestion — must record who approved it, when, and what the previous version contained. | ✅ Approved |
| FR-02.4 | Livebook must retain the full history of every clause across all versions, allowing a lawyer to view any previous state of a clause and restore it if needed. | ✅ Approved |

### Required fields schema

Every clause must contain the following fields. A clause is flagged as incomplete (low confidence) if any of these are missing:

| Field | Description |
|---|---|
| `clause_id` | Unique identifier (e.g. C07) |
| `name` | Clause name (e.g. "Contractual Penalty") |
| `why_it_matters` | Business rationale in plain language |
| `preferred` | What Livebook's client ideally wants |
| `fallback_1` | What they can live with |
| `fallback_2` | The minimum they will accept |
| `red_line` | What they will never accept under any circumstances |
| `escalation_trigger` | The condition that requires senior legal sign-off |
| `always_escalate` | Boolean — does this clause always require escalation regardless of context |
| `keywords` | Terms used to recognize this clause in incoming contracts |
| `negotiation_history` | Array of past outcomes (see FR-05, FR-06) |
| `meta.version` | Integer — increments on every approved change |
| `meta.approved_by` | Name of the lawyer who last approved |
| `meta.last_updated` | Timestamp of last approved change |
| `meta.pending_evolve` | Boolean — flags clauses with an open Evolve suggestion |

---

## FR-03 · Business user interface (chat)

Covers the conversational interface for non-legal users — procurement managers, sales leads, and anyone who needs playbook guidance without a legal background.

| ID | Requirement | Status |
|---|---|---|
| FR-03.1 | Livebook must provide a conversational interface where business users can ask questions about the playbook in natural language and receive answers without any legal or technical knowledge. | ✅ Approved |
| FR-03.2 | All answers provided to business users must be written in plain language, free of legal jargon, and immediately actionable — the user must always know exactly what to do next after reading an answer. | ✅ Approved |
| FR-03.3 | Every answer provided to a business user must include a one-line reference indicating which clause the answer is based on and which position level was applied. | ✅ Approved |
| FR-03.4 | If a clause requires escalation under any circumstance, the answer must lead with a visible escalation warning before any other content — it must be impossible to miss. | ✅ Approved |
| FR-03.5 | Livebook must maintain the context of a conversation across follow-up questions within a session, so the user never has to re-explain the situation when asking a related question. | ✅ Approved |
| FR-03.6 | Livebook must allow a business user to share or export any answer — either as a shareable link or as plain text — so they can forward guidance to a lawyer or colleague without leaving the chat interface. | ✅ Approved |

---

## FR-04 · Lawyer interface

Covers the dashboard and tools available to lawyers for reviewing, editing, approving, and monitoring playbook knowledge.

| ID | Requirement | Status |
|---|---|---|
| FR-04.1 | Livebook must provide a dashboard where a lawyer can view all clauses in the playbook at a glance, showing the current position level for each clause, the most recent counterparty it was negotiated with, and its current status. | ✅ Approved |
| FR-04.2 | The lawyer must be able to open any clause from the dashboard and view its full structured data alongside the original text from the source playbook document. | ~~Skipped~~ |
| FR-04.3 | The lawyer must be able to edit any clause field directly from the interface without needing to re-upload or re-ingest the playbook. | ✅ Approved |
| FR-04.4 | Clauses with open items — pending lawyer approval, Evolve suggestions waiting for decision, or unacknowledged escalations — must be automatically sorted to the top of the dashboard. | ✅ Approved |
| FR-04.5 | The lawyer must be able to review, approve, edit, or reject any Evolve suggestion from the dashboard — and nothing in the playbook changes until the lawyer has explicitly approved. | ✅ Approved |
| FR-04.6 | The lawyer must be able to view the complete negotiation history for any clause — all past outcomes, counterparties, jurisdictions, and dates — and filter by jurisdiction or outcome. | ✅ Approved |

### Clause status definitions

| Status | Meaning |
|---|---|
| OK | No open items. Clause is current and approved. |
| Review pending | Newly ingested or edited clause awaiting lawyer confirmation. |
| Evolve suggestion | Pattern detected — proposed update waiting for lawyer decision. |
| Escalated | One or more contracts involving this clause triggered the escalation rule and have not been acknowledged. |

---

## FR-05 · Email agent

Covers how Livebook captures negotiation knowledge from email conversations automatically — without requiring any manual logging from the user.

| ID | Requirement | Status |
|---|---|---|
| FR-05.1 | Livebook must provide a dedicated email address where lawyers and business users can forward NDA-related email conversations, and the system must automatically process those emails to extract negotiation outcomes. | ✅ Approved |
| FR-05.2 | For each forwarded email thread, Livebook must extract and identify: the counterparty name, which clauses were discussed, what outcome was reached (preferred / fallback 1 / fallback 2 / red line breached), and whether the negotiation required escalation to senior legal. | ✅ Approved |
| FR-05.3 | High-confidence extractions must be written automatically to negotiation history without requiring lawyer approval. | ~~Skipped~~ |
| FR-05.4 | All extracted outcomes from forwarded emails must be reviewed and approved by a lawyer before being written to the negotiation history, ensuring only accurate information enters the playbook. | ✅ Approved |
| FR-05.5 | The email agent must run continuously in the background without requiring any manual trigger — as soon as an email is received at the Livebook address, processing begins. | ✅ Approved |
| FR-05.6 | When an extracted outcome requires lawyer review, Livebook must notify the lawyer via email or Slack with a direct link to the item awaiting review. | ~~Skipped~~ |

### Notes

**FR-05.1 — Email address:** The dedicated Livebook address (e.g. `learn@livebook.ai`) is the single point of entry for all email-based knowledge capture. No inbox access or OAuth connection to existing accounts is required.

**FR-05.3 skipped:** All extractions go through lawyer review regardless of confidence level. This simplifies the trust model and keeps lawyers in control at every step.

---

## FR-06 · Evolve feature

Covers how Livebook detects patterns in negotiation history and proposes playbook updates — with lawyer approval always required before any change takes effect.

| ID | Requirement | Status |
|---|---|---|
| FR-06.1 | Livebook must continuously analyze the negotiation history for each clause and identify when the outcome differs from the stated playbook position. | ✅ Approved |
| FR-06.2 | Livebook must only generate an Evolve suggestion when a pattern is statistically meaningful — either a deviation appears in 2 or more contracts, or consistently across a specific counterparty category. | ~~Skipped~~ |
| FR-06.2a | Livebook must analyze how each clause has been negotiated across all contracts regardless of client or counterparty, and generate a suggestion when consistent deviation appears in 2 or more contracts. | ~~Skipped~~ |
| FR-06.2b | Livebook must analyze how each clause has been negotiated between the same client and counterparty across multiple contracts, and generate a suggestion when an inconsistency or repeated deviation is detected. | ~~Skipped~~ |
| FR-06.3 | Each Evolve suggestion must include: the detected pattern in plain language, the specific contracts that support it, the proposed change to the playbook, and a confidence level (low / medium / high). | ✅ Approved |
| FR-06.4 | Livebook must never modify the playbook automatically — every proposed change requires explicit lawyer approval before it takes effect. | ✅ Approved |
| FR-06.5 | When a lawyer approves an Evolve suggestion, Livebook must automatically update the relevant clause, increment the version number, and record the approving lawyer's name and timestamp. | ✅ Approved |
| FR-06.6 | When a lawyer rejects an Evolve suggestion, Livebook must archive the rejection so the system does not re-surface the same suggestion on the next analysis run. | ✅ Approved |

### Notes

**FR-06.2, FR-06.2a, FR-06.2b skipped:** The specific pattern detection logic (thresholds, dimensions, cross-contract analysis) is out of scope for the hackathon build. The Evolve feature will be demonstrated using pre-loaded negotiation data from the 10 sample NDAs.

---

## Out of scope — hackathon build

The following items were identified during requirements sessions but explicitly excluded from the hackathon deliverable. They are documented here for future development.

| Item | Reason |
|---|---|
| Broad cross-contract playbook analysis | Future feature — flagged as skip during FR-06 session |
| Word add-in interface | Identified as differentiator — requirements session pending |
| Automatic inbox monitoring (OAuth) | Email forwarding model preferred for enterprise compatibility |
| Lawyer notifications via email or Slack | Skipped in FR-05.6 — simplifies demo scope |
| User authentication and role management | Not required for hackathon demonstration |
| Real-time streaming responses | Nice to have — not core to value proposition |
| Multi-language support | English and German sufficient for demo |
| Integration with contract management systems | Future roadmap item |

---

*A playbook that was published two years ago and has quietly processed 50 negotiation outcomes in the background is more accurate than one that was manually updated last week. That's the compounding advantage. That's what living actually means.*
