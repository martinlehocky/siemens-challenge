# Livebook — Business Model
**Siemens Legal Hackathon 2026 · Internal Tool · Confidential**

---

> *A playbook that was published two years ago and has quietly processed 50 negotiation outcomes in the background is more accurate than one that was manually updated last week. That's the compounding advantage. That's what living actually means.*

---

## 1. The Problem We Are Solving

Siemens Legal manages hundreds of NDA negotiations per year across geographies, business units, and counterparty types. The knowledge that guides those negotiations lives in a **Word document on a SharePoint drive**.

That document has three fundamental flaws:

**Stuck in documents.** You have to read through pages of text to find the answer to a simple question. There is no way to just *ask* the playbook something. Business users — procurement managers, sales leads, project owners — either skip the playbook entirely or interrupt lawyers with questions the playbook already answers.

**Not AI-friendly.** No AI tool can read and reason reliably over a Word table or Excel sheet the way a human can. The knowledge is locked in a format that only humans can interpret slowly, one clause at a time.

**Frozen in time.** Every NDA negotiation Siemens conducts generates new insight — *"This clause worked with Westfield," "Crawford Reid always pushes back on penalties," "Rheinberg requires arbitration in Frankfurt."* None of that feeds back into the playbook. It goes out of date the moment it is published.

---

## 2. What Livebook Is

Livebook is an **internal legal operations platform** built for and deployed within Siemens. It is not a product sold to the market. It is the infrastructure that makes Siemens' own playbook intelligent, interactive, and self-improving.

The core idea: a lawyer uploads the existing NDA playbook (Word, Excel). Livebook transforms it into a structured, AI-ready knowledge base. From that point on, two audiences interact with it in fundamentally different ways — and the system gets smarter with every negotiation that passes through it.

Think of it as the difference between a **printed cookbook on a shelf** and a **smart kitchen assistant** that knows every recipe, answers questions in plain language, learns from every meal you cook, and always lets the chef have the final say.

---

## 3. Who Uses Livebook and How

### Business Users — Procurement, Sales, Project Leads

These users need answers, not legal education. They interact with Livebook through a **plain-language chat interface**. They ask questions like:

- *"Can we accept a 5-year confidentiality period?"*
- *"The counterparty wants unilateral — is that okay?"*
- *"They won't include the independently developed exception. What do we do?"*

Livebook answers instantly, in jargon-free language, citing exactly which clause and position level the answer is based on (FR-03.3). If a clause requires escalation, that warning appears first — it cannot be missed (FR-03.4). Users can export or share any answer as a link or plain text without leaving the interface (FR-03.6).

**What this eliminates:** trivial legal interruptions. Business users stop emailing lawyers with questions the playbook already answers.

### Lawyers — Inhouse Legal Team at Siemens

Lawyers interact with Livebook through a **structured dashboard**. They see every clause, its current status, recent negotiation history, and any open items requiring their attention (FR-04.1). Clauses flagged for review surface automatically at the top (FR-04.4).

Lawyers can edit any clause field directly without re-uploading the document (FR-04.3). They review and approve every change before it takes effect — whether that change was proposed by the AI (Evolve) or ingested from an email thread. **Nothing in the playbook changes without explicit lawyer sign-off** (FR-06.4).

**What this eliminates:** manual playbook maintenance. The system flags outdated positions, proposes updates based on real negotiation data, and handles the version-tracking automatically.

---

## 4. The Four Core Capabilities

### Talk — The Playbook Answers Questions
The conversational interface converts the static playbook into a system any employee can query in natural language. Every answer is grounded in a specific clause and position level, not in AI guesswork.

### Think — Structured Knowledge the AI Can Reason Over
Livebook converts the playbook into a universal structured schema (FR-02): every clause stores its preferred position, two fallback positions, red line, escalation trigger, keywords, and full negotiation history. This structure is identical regardless of contract type — the same schema works for NDAs, supplier agreements, software licenses, or any other playbook Siemens feeds in (FR-01.5, FR-02.2).

### Grow — The Playbook Learns from Real Negotiations
When a lawyer or business user forwards an NDA-related email thread to `learn@livebook.ai`, the email agent automatically extracts the counterparty name, which clauses were negotiated, what outcome was reached, and whether escalation occurred (FR-05.2). The extracted outcome goes to lawyer review before being written to history (FR-05.4). No inbox access or OAuth integration required — one email address is the single entry point.

### Evolve — The Playbook Proposes Its Own Updates
Livebook continuously analyzes negotiation history. When it detects a consistent pattern — for example, Siemens accepting Fallback 2 on penalty clauses in more than two contracts — it generates an Evolve suggestion (FR-06.1, FR-06.3). Each suggestion includes the detected pattern in plain language, the specific contracts that support it, the proposed change, and a confidence level. A lawyer approves or rejects it. If approved, the clause is automatically updated, versioned, and timestamped with the approving lawyer's name (FR-06.5).

---

## 5. Internal Business Case

### The Cost of the Status Quo

A senior inhouse lawyer at a company of Siemens' scale costs approximately **€150–250 per hour** in fully-loaded terms. Conservative estimate: legal handles 10 playbook-related queries per day that Livebook could answer automatically. That is **€750–1,250 per day** in senior legal time spent on questions the playbook already answers — approximately **€190,000–320,000 per year**, assuming 250 working days.

This does not account for the cost of inconsistent negotiation outcomes when the playbook is not consulted, the risk of accepting positions the playbook classifies as red lines, or the compounding cost of a playbook that is never updated.

### The Compounding Advantage

Every negotiation Siemens runs feeds the system. After 10 contracts ingested, the negotiation history gives lawyers real pattern data. After 50, the playbook reflects Siemens' actual negotiation behavior — not the theoretical positions written two years ago. This is not a one-time efficiency gain. **The value of Livebook increases with every use.**

Static tools do not have this property. A Word document processed 50 times is still the same Word document.

### Scalability Without Rebuilding

The same playbook engine that processes an NDA playbook works identically for supplier agreements, software licensing, or any other contract type — with no changes to the underlying system (FR-01.5). Siemens runs playbooks across multiple contract categories. The cost of the initial build amortizes across every playbook that gets ingested.

### Estimated Operating Cost

| Component | Estimated Annual Cost |
|---|---|
| LLM API usage (ingestion + chat queries) | €15,000–40,000 |
| Cloud hosting (storage, compute, email agent) | €8,000–15,000 |
| Internal engineering maintenance (0.5 FTE) | €50,000–80,000 |
| **Total estimated annual run cost** | **€73,000–135,000** |

Compared to the conservative €190,000+ annual cost of the status quo, the ROI is positive in the first year. This does not yet factor in risk reduction — a single avoided red-line breach in a significant NDA can represent multiples of the annual operating cost.

---

## 6. Design Principles (Aligned with Siemens Requirements)

**No vendor lock-in.** Livebook does not depend on any single AI provider. The knowledge schema is a portable, open-standards JSON structure. If Siemens switches LLM providers, the structured data remains intact and usable.

**No black boxes.** Every answer the system gives traces back to a specific clause, a specific position level, and the source text from the original playbook. Lawyers can always audit what the AI knows and why it said what it said.

**Lawyers stay in control.** No change to the playbook takes effect without explicit lawyer approval. The Evolve feature proposes; it never decides. The email agent extracts; it never writes. The human is always the final gate.

**Plain language for business users, transparency for lawyers.** The same underlying knowledge powers two completely different interfaces — one optimized for actionability without jargon, one optimized for auditability and control.

---

## 7. Data Governance and Compliance

### Where Data Lives
All playbook knowledge, negotiation history, and user interactions are stored within Siemens' own cloud infrastructure (or on-premises, depending on deployment preference). No negotiation data leaves the Siemens environment. The email agent processes forwarded threads without requiring access to Siemens' existing mail infrastructure — the dedicated `learn@livebook.ai` address operates as an isolated ingestion endpoint.

### Access Control
The lawyer interface and the business user interface are separated by role. Lawyers have full read/write access to clause data and negotiation history. Business users can query the playbook and export answers — they cannot see raw clause structures or modify any data. Full audit logs record every read, write, approval, and rejection with timestamp and user identity.

### GDPR Alignment
Negotiation history records counterparty names and contract outcomes — not personal data in most cases. Where personal data of natural persons appears in email threads processed by the email agent, Livebook applies a retention limit and does not store raw email content beyond the extraction step. All data processing occurs within the EU or in Siemens-approved jurisdictions.

---

## 8. Adoption and Change Management

The single biggest risk to Livebook is not technical. It is behavioral: **lawyers and business users continuing to use the old process** because the new one requires a habit change.

### Reducing Friction for Business Users
The chat interface requires no training. A business user who has never heard of Livebook can get a correct, actionable answer to a playbook question on their first interaction. The email-forwarding model for knowledge capture also requires no behavioral change beyond forwarding an email thread — a workflow most users already understand.

### Reducing Friction for Lawyers
The lawyer dashboard surfaces only what requires attention — open Evolve suggestions, pending email extractions, unacknowledged escalations. Lawyers do not need to proactively maintain the system. The system comes to them with specific decisions to approve or reject, not with raw data to interpret.

### Pilot Strategy
Initial deployment with one legal team and one playbook type (NDA). Measure time-to-answer for business user queries before and after. Track escalation rate and compare to playbook-predicted escalation triggers. After 90 days, assess whether the negotiation history accumulating in the system reflects actual Siemens positions. Expand to additional playbook types based on results.

---

## 9. Skipped Requirements — Honest Accounting

The hackathon build covers 29 of 37 requirements. The 8 skipped items are explicitly documented and do not represent abandoned features — they represent deliberate scope decisions for the prototype phase.

| Skipped Item | Reason | Path to Resolution |
|---|---|---|
| Pattern detection thresholds (FR-06.2) | Complexity out of scope for demo | Define statistical thresholds based on real negotiation volume post-pilot |
| Lawyer notifications via email/Slack (FR-05.6) | Simplifies demo scope | Add as first post-hackathon feature; standard webhook integration |
| Original source text alongside extracted clause (FR-04.2) | UI complexity | Implement in lawyer dashboard v2 |
| Word add-in interface | Requirements session pending | High-value future feature for lawyer workflow |
| Automatic inbox monitoring (OAuth) | Email forwarding model preferred for enterprise compatibility | Revisit if forwarding adoption is low |
| User authentication and role management | Not required for hackathon demonstration | Required before production deployment |
| Real-time streaming responses | Nice to have | Low-effort addition to chat interface |
| Multi-language support | English and German sufficient for demo | Add German UI strings for full Siemens deployment |

---

## 10. What Livebook Is Not

**It is not a contract review tool.** Livebook does not compare incoming contracts against the playbook or flag deviations automatically. That is a downstream application that could be powered by the Livebook knowledge schema — but it is not what Livebook itself does.

**It is not a replacement for lawyers.** Every change to the playbook requires lawyer approval. Every escalation still goes to a human. Livebook removes the trivial work so lawyers can focus on decisions that actually require legal judgment.

**It is not a demo that only works for one document.** The ingestion engine, knowledge schema, and chat interface work for any playbook, any contract type, without rebuilding the system.

---

## 11. Summary

| Dimension | Livebook |
|---|---|
| **Type** | Internal legal operations platform (not a product) |
| **Owner** | Siemens Legal |
| **Primary users** | Business users (chat) + Lawyers (dashboard) |
| **Core value** | Playbook becomes queryable, auditable, and self-improving |
| **Compounding advantage** | Value increases with every negotiation processed |
| **ROI trigger** | Positive in Year 1 vs. cost of status quo |
| **Data residency** | Siemens infrastructure, EU-compliant |
| **Vendor dependency** | None — open standards, portable knowledge schema |
| **Lawyer control** | Absolute — no playbook change without explicit approval |
| **Scalability** | Any contract playbook, no rebuild required |

---

*Siemens Legal Hackathon 2026 · Livebook Team · Version 1.0 · Confidential*
