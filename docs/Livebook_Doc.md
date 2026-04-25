# Problem

Problem

* Pain Points (Empathize)  
  * The playbook is a Word document — you can't *ask* it anything. Every answer requires manually reading through pages of text.  
  * 🔴 Critical · Siemens states this explicitly  
  * No AI tool can reliably reason over Word tables or Excel sheets the way a human can. The knowledge is locked in a format machines can't interpret.  
  * 🔴 Critical · Blocks every AI workflow downstream  
  * Every negotiation generates insights — but none of it feeds back into the playbook. It goes out of date the moment it's published.  
  * 🟡 Important · "Frozen in time"  
  * Escalation rules ("when must I loop in senior legal?") are buried in prose. Under time pressure, they get missed.  
  * 🟡 Important · 14 clauses, many red lines, easy to overlook  
  * The playbook only works for NDAs. Applying it to a different contract type means rebuilding from scratch.  
  * 🟢 Scalability · The "Scale" question in the briefing  
      
* User Groups & Needs (Empathize)  
  * In-house lawyer  
  * Creates and maintains the playbook · has final say on every update  
  * Needs to stay in control Needs full transparency Must verify AI output  
  * BU  
  * Business user (procurement, sales, etc.)  
  * Uses the playbook in daily negotiations · no legal background  
  * Can't read legalese Needs plain-language answers Wants one-click guidance  
  * NJ  
  * New joiner / paralegal  
  * Needs to onboard fast · relies on the playbook as their guide  
  * Needs clear escalation rules Learns by doing  
  *   
* Define

CORE PROBLEM STATEMENT

In-house lawyers need to maintain living negotiation knowledge — but that knowledge is trapped in static documents that are neither AI-readable nor self-improving, so every negotiation restarts from zero and hard-won insights are lost.

What Siemens really wants (reading between the lines)

⚠️ **Not:** "Build an NDA reviewer." The briefing explicitly rules this out. The sample NDAs are test material only — the real subject is the playbook itself.

✅ **Yes:** Build a **playbook engine** — a system that takes any playbook (Word/Excel) and transforms it into a structured, AI-ready format that powers any downstream application.

🔑 **Key constraint:** "Lawyers stay in control." The AI must never modify the playbook without human approval. Human-in-the-loop is a hard requirement, not a nice-to-have.

🌍 **Key constraint:** No vendor lock-in. Use open standards. The judges will ask whether this works without a proprietary platform.

How Might We questions (for your ideation session)

**Talk →** How might we let a business user ask in plain language: "Do I need to escalate this penalty clause?" and get a clear yes/no with reasoning in seconds?

**Think →** How might we structure the 14 clauses so an AI can reliably distinguish between Preferred, Fallback 1, Fallback 2, and Red Line — and cite its reasoning?

**Grow →** How might we detect from 10 negotiated NDAs that Clause 7 was deviated from in 2 cases, and suggest: "Should this become the new Fallback 1?"

**Scale →** How might we ensure the same engine works for a software licensing playbook without rewriting any code?

Observation

What the sample NDAs reveal

PATTERNS ACROSS THE 10 NEGOTIATED NDAS

**Clause 5 (Return/Destruction):** Hartstem, Pacificant, and Breker all require destruction including backups \+ signed certificate. This directly conflicts with the Red Line. Most common flashpoint.

Counterparties: B3, B4, B5 · Red Line triggered

**Clause 4 (Permitted Recipients):** Hartstem (B3) and Breker (B4) require prior written consent even for affiliates. Clear deviation from Preferred — close to Red Line.

Pattern: UK-registered counterparties push back hardest on affiliates

**Clause 11 (Confidentiality period):** Hoffmann Logistics (A5) has only 3 years — Fallback 1 territory. Hartstem has 4 years — also Fallback 1\. Nobody matched the Preferred 5-year position.

Pattern: Preferred position was never accepted across all 10 NDAs

**Clause 7 (Contractual Penalty):** Hoffmann (EUR 75k, max 225k) and Crawford (USD 50k, max 150k) both include penalty clauses — both should have triggered escalation per the playbook.

Escalation trigger: "Any penalty clause must be reviewed by senior legal"

**Clause 12 (Governing law):** Mantafield (Texas), Pacificant (Singapore), Crawford (England & Wales) — all non-German jurisdictions. Escalation should have been triggered for each.

Pattern: US and APAC counterparties never accept German law

WHAT A LIVING PLAYBOOK SHOULD LEARN FROM THESE NDAS

📊 "Clause 7 (Penalty) was deviated from in 2 of 10 contracts. Escalation was not recorded in either case. Consider whether the escalation trigger reflects real practice."

📊 "Affiliate consent requirements appear in 100% of UK-counterparty NDAs. Consider adding a UK-specific fallback rule to Clause 4."

📊 "The Preferred 5-year confidentiality period was not achieved in any of the 10 sample NDAs. Consider promoting Fallback 1 (3–4 years) to the new standard position."

# User Story

## **User stories — The Living Playbook**

Organized by user type, prioritized for your 24-hour build. **Bold \= must-have for demo.**

---

### **Business user (Sarah, Procurement)**

**US-01 · Ask a plain-language question** As a business user, I want to ask the playbook a question in plain English so that I get a clear, actionable answer without reading legal documents.

*Acceptance criteria:*

* I can type a free-text question ("do I need to escalate this penalty clause?")  
* The answer uses no legal jargon  
* The answer includes a clear action ("yes, escalate" / "this is acceptable at Fallback 1")  
* The source clause is cited in one line below the answer

---

**US-02 · Get an instant escalation decision** As a business user, I want to know immediately whether a clause requires senior legal sign-off so that I don't accidentally accept something I shouldn't.

*Acceptance criteria:*

* If `always_escalate` is true, the answer leads with a visible escalation flag  
* The flag is present regardless of the penalty amount or framing  
* I can forward the answer directly to the lawyer (copy link or share)

---

**US-03 · Ask follow-up questions in context** As a business user, I want to continue the conversation without re-explaining the situation so that I can explore fallback options quickly.

*Acceptance criteria:*

* The system remembers the clause and counterparty from the previous message  
* I can ask "what if they reduce it to EUR 25k?" and get a relevant answer  
* I never have to re-paste contract text mid-conversation

---

US-04 · Understand why a position exists As a business user, I want to understand the business reason behind a playbook position so that I can explain it credibly to a counterparty.

*Acceptance criteria:*

* I can ask "why do we care about this clause?"  
* The answer draws from the `why_it_matters` field in plain language  
* No legal citation or clause number is required from me

---

### **In-house lawyer (Marcus, Senior Legal)**

**US-05 · Review how the AI interpreted the playbook** As a lawyer, I want to see exactly how the AI has structured and understood each clause so that I can verify it is correct before it is used in production.

*Acceptance criteria:*

* I can open any clause and see the full JSON interpretation side-by-side with the original playbook text  
* I can edit any field directly (preferred position, red line, escalation trigger)  
* Every edit is saved with my name and a timestamp

---

**US-06 · Review and approve an Evolve suggestion** As a lawyer, I want to see proposed playbook updates generated from negotiation patterns so that I can keep the playbook current without doing the analysis myself.

*Acceptance criteria:*

* Each suggestion shows: what pattern was detected, which contracts support it, what change is proposed, and the confidence level  
* I can Accept, Edit, or Reject the suggestion  
* Nothing changes in the playbook until I explicitly accept  
* Accepted changes increment the version number and log my approval

---

**US-07 · See the negotiation history for any clause** As a lawyer, I want to see how a specific clause has been negotiated across past contracts so that I can make informed decisions about updating the playbook position.

*Acceptance criteria:*

* Each clause shows a list of past outcomes (contract ID, counterparty, result, date, whether escalated)  
* I can filter by jurisdiction or outcome  
* I can see at a glance which clauses have never achieved the Preferred position

---

**US-08 · Upload a new playbook type** As a lawyer, I want to upload a different contract playbook (e.g. software licensing) so that the same system works across all our contract types without involving IT.

*Acceptance criteria:*

* I can upload a Word or Excel file  
* The system extracts clause structure automatically and presents it for my review  
* I can approve, edit, or reject each extracted clause before the playbook goes live  
* The new playbook is available to business users within the same interface

---

US-09 · Monitor the playbook health dashboard As a lawyer, I want a single view of all clauses showing current position, last negotiation outcome, and open Evolve suggestions so that I always know the state of the playbook.

*Acceptance criteria:*

* Each clause shows: current position (Preferred / Fallback 1 / Fallback 2), last counterparty, status (OK / Review pending / Evolve suggestion / Escalated)  
* Clauses with open items are sorted to the top  
* I can open any clause detail from this view

---

### **The agent (background system)**

**US-10 · Automatically extract negotiation outcomes from email** As the system, I want to monitor incoming NDA-related email threads so that negotiation outcomes are captured without anyone logging them manually.

*Acceptance criteria:*

* The agent identifies NDA negotiation threads by subject, keywords, and attachments  
* For each thread it extracts: counterparty, clauses discussed, outcome reached, whether escalation occurred  
* Low-confidence extractions are flagged for lawyer review before being committed  
* High-confidence extractions are written directly to `negotiation_history`

---

**US-11 · Surface a playbook update only when the data supports it** As the system, I want to propose a playbook update only when a pattern is statistically meaningful so that the lawyer's attention is never wasted on noise.

*Acceptance criteria:*

* A suggestion is generated only when a deviation appears in 2 or more contracts, or in 100% of a specific counterparty category  
* Each suggestion includes a confidence score  
* The agent never modifies the playbook directly — it only creates a pending suggestion

---

**US-12 · Notify the lawyer when action is required** As the system, I want to notify the lawyer when an Evolve suggestion is ready or an escalation has not been acknowledged so that nothing falls through the cracks.

*Acceptance criteria:*

* Notification is sent via email or Slack (configurable)  
* The notification includes a direct link to the item requiring action  
* The agent does not send more than one reminder per item per 48 hours

---

### **New joiner / paralegal**

US-13 · Onboard to a playbook without reading the full document As a new joiner, I want to learn our negotiation positions by asking questions conversationally so that I can become productive without reading a 30-page Word document first.

*Acceptance criteria:*

* I can ask "what are our red lines on liability?" and get a clear answer  
* I can ask "what does Fallback 1 mean for governing law?" and get a plain explanation  
* I never need to know a clause number or category to get a useful answer

---

### **Priority stack for your demo**

| Priority | User stories |
| ----- | ----- |
| Must demo | US-01, US-02, US-06, US-07, US-10 |
| Should demo | US-05, US-08, US-11 |
| Nice to show | US-03, US-09, US-12 |
| Cut if needed | US-04, US-13 |

US-10 (email extraction) is your showstopper moment — it's the one story no other team has. Make sure it's in the live demo.

# Solution

Solution

* Why?  
* How?  
* Win Strategy (Business model)  
* How to interact with a playbook naturally?  
* Can it work for different contract playbooks?  
* How should knowledge be structured?  
* How does the playbook stay current?

# Business Modell

Business Modell

# Differentiators

## **The Differentiators**

**Every team here will build a chatbot that talks to a playbook. We built something different: a system that listens.**

Most solutions treat the playbook as a static knowledge base you query. Ours treats it as a living organism that feeds on your organization's actual negotiation behavior — not documents you remember to upload, but the emails your lawyers are already sending, the threads already in your inbox, the outcomes already happening every day.

The knowledge was never missing. It was just in the wrong place.

Other tools make the playbook searchable. Ours makes it self-aware.

---

### **1\. The playbook learns from email — silently**

The system connects to your inbox, identifies NDA negotiation threads, and automatically extracts outcomes: which clause was disputed, what the counterparty accepted, whether the team escalated. That signal gets written into the playbook's knowledge base without anyone logging anything manually. The playbook gets smarter every time a contract closes — even if nobody touches the tool.

### **2\. An agent that works in the background**

This isn't a tool you open. It's a layer that runs quietly — watching for new contracts, detecting deviations from playbook positions, and surfacing only when something is genuinely worth a lawyer's attention. No dashboards to check. No manual updates. No "remember to log the outcome." The system does the work; the lawyer makes the final call.

### **3\. The playbook evolves — with data, not gut feel**

The system analyzes every negotiated contract, detects when your team consistently deviates from the stated playbook position, and proposes a concrete update — backed by evidence. Not "someone thinks we should change Clause 7." But: *"Your team accepted a penalty clause in 3 of the last 4 negotiations with German counterparties. Here is a suggested update — approve or edit."* The lawyer stays in control. The playbook stays current.

### **4\. The playbook evolves — with the law, not just your deals**

Every month, an automated agent queries the Legal Data Analytics API — a curated database of over 170,000 German court decisions. It runs a semantic search for new case law on confidentiality obligations, exceptions to disclosure, and trade secret protection. When it finds something relevant, the model identifies which playbook clause is affected, generates a precise clause-level diff, and routes it to legal counsel for approval. Only after sign-off does the change go live. A playbook that reflects both your negotiation reality and the current legal landscape — fully traceable, fully under lawyer control.

### **5\. Built for two audiences, not one**

A lawyer and a procurement manager need completely different things from the same knowledge. The lawyer needs to audit how the AI interpreted the playbook, correct it, and approve updates. The procurement manager needs to ask "do I need to escalate this?" in plain English and get a one-line answer. Most tools pick one audience and leave the other behind. We built both — in the same system, powered by the same knowledge base.

### **6\. Works for any playbook — not just this one**

The engine doesn't know it's processing an NDA. Feed it a software licensing playbook, a supplier agreement playbook, a data processing agreement playbook — the same ingestion, the same reasoning, the same Evolve loop. One workflow. Any contract type. No rebuilding from scratch

---

**The result:**

A playbook that was published two years ago and has quietly processed 50 negotiation outcomes in the background is more accurate than one that was manually updated last week.

That's the compounding advantage. That's what *living* actually means.

---

*"Most tools solve the negotiation. We also solve the decay."*

# MVP

# Implementation

Implementation

# Requirements

\# Livebook — Product Requirements Document

\*Siemens Legal Hackathon 2026 · Version 1.0 · Confidential\*

\---

\> Every team here will build a chatbot that talks to a playbook.  
\> We built something different: \*\*a system that listens.\*\*  
\>  
\> Other tools make the playbook searchable. Livebook makes it self-aware.

\---

\#\# Requirements summary

| Section | Total | Approved | Skipped |  
|---|---|---|---|  
| FR-01 · Playbook ingestion | 6 | 6 | 0 |  
| FR-02 · Knowledge schema | 4 | 4 | 0 |  
| FR-03 · Business user interface (chat) | 6 | 6 | 0 |  
| FR-04 · Lawyer interface | 6 | 5 | 1 |  
| FR-05 · Email agent | 6 | 4 | 2 |  
| FR-06 · Evolve feature | 9 | 4 | 5 |  
| \*\*Total\*\* | \*\*37\*\* | \*\*29\*\* | \*\*8\*\* |

\---

\#\# FR-01 · Playbook ingestion

Covers how existing playbook documents enter the Livebook system and are prepared for AI reasoning.

| ID | Requirement | Status |  
|---|---|---|  
| FR-01.1 | Livebook must accept an existing playbook document as input and make its contents available for further processing. | ✅ Approved |  
| FR-01.2 | Livebook must automatically analyze the contents of an uploaded playbook and extract the clause structure — including positions, red lines, and escalation rules — into a structured, machine-readable format. | ✅ Approved |  
| FR-01.3 | Before the extracted clause structure becomes active and usable in Livebook, a lawyer must be able to review it and confirm that the system has interpreted the playbook correctly. | ✅ Approved |  
| FR-01.4 | During the review process, the lawyer must be able to correct any extracted field before approving it. | ✅ Approved |  
| FR-01.5 | Livebook must be able to process any type of contract playbook — not just NDAs — without requiring any changes to the system itself. | ✅ Approved |  
| FR-01.6 | For each extracted clause, Livebook must automatically assess confidence based on completeness — if any required field is missing (preferred position, fallback positions, red line, escalation trigger, keywords), the clause is flagged as incomplete and surfaced to the lawyer for priority review. | ✅ Approved |

\#\#\# Notes

\*\*FR-01.6 — Confidence model:\*\* Confidence is determined by a completeness check only (Option B). The required fields per clause are: preferred position, fallback 1, fallback 2, red line, escalation trigger, always-escalate flag, and keywords. If any field is missing, confidence is automatically low. No AI self-assessment is used.

\---

\#\# FR-02 · Knowledge schema

Defines how all playbook knowledge is stored internally — the universal data structure that powers every feature in Livebook.

| ID | Requirement | Status |  
|---|---|---|  
| FR-02.1 | All playbook knowledge extracted from a document must be stored as a structured, consistent data format containing the following fields for every clause: clause ID, name, preferred position, fallback 1, fallback 2, red line, escalation trigger, always-escalate flag, keywords, negotiation history, and metadata (version number, approved by, last updated). | ✅ Approved |  
| FR-02.2 | The knowledge structure must be identical regardless of the type of playbook that was uploaded — the same fields apply whether the playbook covers NDAs, software licensing, supplier agreements, or any other contract type. | ✅ Approved |  
| FR-02.3 | Every change made to a clause — whether by a lawyer manually or triggered by an approved Evolve suggestion — must record who approved it, when, and what the previous version contained. | ✅ Approved |  
| FR-02.4 | Livebook must retain the full history of every clause across all versions, allowing a lawyer to view any previous state of a clause and restore it if needed. | ✅ Approved |

\#\#\# Required fields schema

Every clause must contain the following fields. A clause is flagged as incomplete (low confidence) if any of these are missing:

| Field | Description |  
|---|---|  
| \`clause\_id\` | Unique identifier (e.g. C07) |  
| \`name\` | Clause name (e.g. "Contractual Penalty") |  
| \`why\_it\_matters\` | Business rationale in plain language |  
| \`preferred\` | What Livebook's client ideally wants |  
| \`fallback\_1\` | What they can live with |  
| \`fallback\_2\` | The minimum they will accept |  
| \`red\_line\` | What they will never accept under any circumstances |  
| \`escalation\_trigger\` | The condition that requires senior legal sign-off |  
| \`always\_escalate\` | Boolean — does this clause always require escalation regardless of context |  
| \`keywords\` | Terms used to recognize this clause in incoming contracts |  
| \`negotiation\_history\` | Array of past outcomes (see FR-05, FR-06) |  
| \`meta.version\` | Integer — increments on every approved change |  
| \`meta.approved\_by\` | Name of the lawyer who last approved |  
| \`meta.last\_updated\` | Timestamp of last approved change |  
| \`meta.pending\_evolve\` | Boolean — flags clauses with an open Evolve suggestion |

\---

\#\# FR-03 · Business user interface (chat)

Covers the conversational interface for non-legal users — procurement managers, sales leads, and anyone who needs playbook guidance without a legal background.

| ID | Requirement | Status |  
|---|---|---|  
| FR-03.1 | Livebook must provide a conversational interface where business users can ask questions about the playbook in natural language and receive answers without any legal or technical knowledge. | ✅ Approved |  
| FR-03.2 | All answers provided to business users must be written in plain language, free of legal jargon, and immediately actionable — the user must always know exactly what to do next after reading an answer. | ✅ Approved |  
| FR-03.3 | Every answer provided to a business user must include a one-line reference indicating which clause the answer is based on and which position level was applied. | ✅ Approved |  
| FR-03.4 | If a clause requires escalation under any circumstance, the answer must lead with a visible escalation warning before any other content — it must be impossible to miss. | ✅ Approved |  
| FR-03.5 | Livebook must maintain the context of a conversation across follow-up questions within a session, so the user never has to re-explain the situation when asking a related question. | ✅ Approved |  
| FR-03.6 | Livebook must allow a business user to share or export any answer — either as a shareable link or as plain text — so they can forward guidance to a lawyer or colleague without leaving the chat interface. | ✅ Approved |

\---

\#\# FR-04 · Lawyer interface

Covers the dashboard and tools available to lawyers for reviewing, editing, approving, and monitoring playbook knowledge.

| ID | Requirement | Status |  
|---|---|---|  
| FR-04.1 | Livebook must provide a dashboard where a lawyer can view all clauses in the playbook at a glance, showing the current position level for each clause, the most recent counterparty it was negotiated with, and its current status. | ✅ Approved |  
| FR-04.2 | The lawyer must be able to open any clause from the dashboard and view its full structured data alongside the original text from the source playbook document. | \~\~Skipped\~\~ |  
| FR-04.3 | The lawyer must be able to edit any clause field directly from the interface without needing to re-upload or re-ingest the playbook. | ✅ Approved |  
| FR-04.4 | Clauses with open items — pending lawyer approval, Evolve suggestions waiting for decision, or unacknowledged escalations — must be automatically sorted to the top of the dashboard. | ✅ Approved |  
| FR-04.5 | The lawyer must be able to review, approve, edit, or reject any Evolve suggestion from the dashboard — and nothing in the playbook changes until the lawyer has explicitly approved. | ✅ Approved |  
| FR-04.6 | The lawyer must be able to view the complete negotiation history for any clause — all past outcomes, counterparties, jurisdictions, and dates — and filter by jurisdiction or outcome. | ✅ Approved |

\#\#\# Clause status definitions

| Status | Meaning |  
|---|---|  
| OK | No open items. Clause is current and approved. |  
| Review pending | Newly ingested or edited clause awaiting lawyer confirmation. |  
| Evolve suggestion | Pattern detected — proposed update waiting for lawyer decision. |  
| Escalated | One or more contracts involving this clause triggered the escalation rule and have not been acknowledged. |

\---

\#\# FR-05 · Email agent

Covers how Livebook captures negotiation knowledge from email conversations automatically — without requiring any manual logging from the user.

| ID | Requirement | Status |  
|---|---|---|  
| FR-05.1 | Livebook must provide a dedicated email address where lawyers and business users can forward NDA-related email conversations, and the system must automatically process those emails to extract negotiation outcomes. | ✅ Approved |  
| FR-05.2 | For each forwarded email thread, Livebook must extract and identify: the counterparty name, which clauses were discussed, what outcome was reached (preferred / fallback 1 / fallback 2 / red line breached), and whether the negotiation required escalation to senior legal. | ✅ Approved |  
| FR-05.3 | High-confidence extractions must be written automatically to negotiation history without requiring lawyer approval. | \~\~Skipped\~\~ |  
| FR-05.4 | All extracted outcomes from forwarded emails must be reviewed and approved by a lawyer before being written to the negotiation history, ensuring only accurate information enters the playbook. | ✅ Approved |  
| FR-05.5 | The email agent must run continuously in the background without requiring any manual trigger — as soon as an email is received at the Livebook address, processing begins. | ✅ Approved |  
| FR-05.6 | When an extracted outcome requires lawyer review, Livebook must notify the lawyer via email or Slack with a direct link to the item awaiting review. | \~\~Skipped\~\~ |

\#\#\# Notes

\*\*FR-05.1 — Email address:\*\* The dedicated Livebook address (e.g. \`learn@livebook.ai\`) is the single point of entry for all email-based knowledge capture. No inbox access or OAuth connection to existing accounts is required.

\*\*FR-05.3 skipped:\*\* All extractions go through lawyer review regardless of confidence level. This simplifies the trust model and keeps lawyers in control at every step.

\---

\#\# FR-06 · Evolve feature

Covers how Livebook detects patterns in negotiation history and proposes playbook updates — with lawyer approval always required before any change takes effect.

| ID | Requirement | Status |  
|---|---|---|  
| FR-06.1 | Livebook must continuously analyze the negotiation history for each clause and identify when the outcome differs from the stated playbook position. | ✅ Approved |  
| FR-06.2 | Livebook must only generate an Evolve suggestion when a pattern is statistically meaningful — either a deviation appears in 2 or more contracts, or consistently across a specific counterparty category. | \~\~Skipped\~\~ |  
| FR-06.2a | Livebook must analyze how each clause has been negotiated across all contracts regardless of client or counterparty, and generate a suggestion when consistent deviation appears in 2 or more contracts. | \~\~Skipped\~\~ |  
| FR-06.2b | Livebook must analyze how each clause has been negotiated between the same client and counterparty across multiple contracts, and generate a suggestion when an inconsistency or repeated deviation is detected. | \~\~Skipped\~\~ |  
| FR-06.3 | Each Evolve suggestion must include: the detected pattern in plain language, the specific contracts that support it, the proposed change to the playbook, and a confidence level (low / medium / high). | ✅ Approved |  
| FR-06.4 | Livebook must never modify the playbook automatically — every proposed change requires explicit lawyer approval before it takes effect. | ✅ Approved |  
| FR-06.5 | When a lawyer approves an Evolve suggestion, Livebook must automatically update the relevant clause, increment the version number, and record the approving lawyer's name and timestamp. | ✅ Approved |  
| FR-06.6 | When a lawyer rejects an Evolve suggestion, Livebook must archive the rejection so the system does not re-surface the same suggestion on the next analysis run. | ✅ Approved |

\#\#\# Notes

\*\*FR-06.2, FR-06.2a, FR-06.2b skipped:\*\* The specific pattern detection logic (thresholds, dimensions, cross-contract analysis) is out of scope for the hackathon build. The Evolve feature will be demonstrated using pre-loaded negotiation data from the 10 sample NDAs.

\---

\#\# Out of scope — hackathon build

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

\---

\*A playbook that was published two years ago and has quietly processed 50 negotiation outcomes in the background is more accurate than one that was manually updated last week. That's the compounding advantage. That's what living actually means.\*

# Specifications

# Questions

Questions

Business related

Product related

Development related

# TODO

# JudgingCriteria/Pitch

priority to excel

1. pitch  
2. business case  
3. usability/ux  
4. technical innovation

Win Strategy  
How to score against each judging criterion

30%  
Pitch / Presentation

Open with a concrete user scenario: "Sarah, Head of Procurement, has 10 minutes before a call. She asks: 'Do I need to escalate the penalty clause?' The Living Playbook answers in 3 seconds — with the exact clause reference." Then show the demo.  
30%  
Technical innovation

Show: structured JSON/ontology extracted from the playbook, AI clause analysis with cited reasoning, and a human-in-the-loop approval flow for playbook updates. Use the Anthropic API directly. Bonus: show it works on a second, completely different playbook.  
20%  
Business case

Siemens negotiates thousands of contracts per year. Playbook staleness \= legal risk. ROI framing: X% faster review time, Y% fewer unnecessary escalations, Z% reduction in onboarding time for new lawyers. Scalable to all contract types \= massive addressable market.  
20%  
UX / usability

Two distinct interfaces: (1) Lawyer view — inspect how AI structured the playbook, approve or correct updates. (2) Business view — conversational chat, plain language, no legal jargon. Show both in your demo. This is explicitly required in the brief and most teams will miss it.

| Criteria | Percentage | Details |
| :---- | :---- | :---- |
| **Pitch / Presentation / Team-Work** | **30%** | How convincing was the pitch? Did they get their point across? General way of presenting? Did the team do well together? How well they fit the challenge goal?,… |
| **Business Case / Business Model / Practicability**  | **20%** | Is the solution viable? Grounded in reality? How mature is their solution? Thought through? Does it make sense? What is the Business Model? ROI? Market analysis? Business case analysis,… |
| **Technical Innovation / Implementation / State-of-the-Artness** | **30%** | Technical Innovation, Usage of State-of-the-art Technology, Integration of technologies, Balance of legal and technical finesse, Knowledge of tools and tech stack, Knowledge of legal information,… |
| **Usability / UX / Creativity / Interdisciplinarity** | **20%** | Usability, UX Design, Creative User Interface, Way of Interaction with Product, “out-of-the-box”-thinking, … |

