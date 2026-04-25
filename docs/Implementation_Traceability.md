# Livebook Implementation Traceability

Siemens Legal Hackathon 2026. Zweck: implementierten Code gegen Challenge-PDF,
Requirements und OpenSpec-Aufgabenstellung matchen.

## Quellen

| Quelle | Pfad |
|---|---|
| Challenge-PDF | `/Users/joeldebeljak/own_repos/hackathon/munich-hacking-legal-2026/challenges/siemens/Siemens Munich_Hacking_Legal_2026_Challenge.pdf` |
| Requirements | `docs/Livebook_Requirements_v1.md` |
| Product notes | `docs/Livebook_Doc.md` |
| OpenSpec changes | `openspec/changes/*` |
| Backend | `backend/src/routes/*`, `backend/src/main.rs` |
| Web UI | `frontend/livebook-ui/src/*` |
| Word add-in | `frontend/addin/src/*` |

## Challenge-Kern aus PDF

PDF sagt: Nicht Bulk Contract Review bauen. Ziel ist Playbook Engine.

| PDF-Thema | Bedeutung fuer Loesung | Implementierung |
|---|---|---|
| Playbook "talk" | Business user fragt natuerlich und bekommt klare Antwort. | Chat UI + `POST /question` mit strukturiertem Answer JSON. |
| Playbook "think" | Playbook wird AI-ready, strukturiert, auditierbar. | Upload von PDF/DOCX/XLSX, Extraktion in Clause JSON, Schema-Normalisierung. |
| Playbook "grow" | Playbook lernt aus Nutzung/Negotiation Data, aber nur mit Human Approval. | Email Queue, Tabular Review Insights, Evolve Suggestions, Lawyer Review. |
| Playbook "scale" | Workflow fuer andere Playbooks, nicht NDA-only. | Multi-playbook Metadaten, `law_type`, `party_name`, generisches Schema, Upload-Modus create/update. |
| Lawyers stay in control | AI darf Playbook nicht selbst aendern. | `review_status`, Approve/Reject, Evolve Approval, Email Approval, Escalation Queue. |
| No black boxes | Nutzer sehen Warum/Quelle/Evidenz. | Clause refs, position_used, raw source, evidence/rationale, version diffs. |
| No vendor lock-in | Keine harte Bindung an proprietaere Plattform. | Teilweise: offene REST/JSON-Struktur, aber OpenAI ist aktuell zentral fuer Chat/Ingestion. |

## Systemueberblick

```text
Web UI / Word Add-in
        |
        v
Next.js rewrites / HTTPS add-in proxy
        |
        v
Rust Axum backend on :3020
        |
        v
JSON stores: playbook.json, versions, raw source, queues, suggestions
        |
        v
OpenAI Responses API where configured, local fallback for email/tabular review
```

| Ebene | Tech | Code |
|---|---|---|
| Backend API | Rust, Axum, Tokio, Utoipa Swagger | `backend/src/main.rs`, `backend/src/routes/*` |
| Web App | Next.js 16, React 19, Tailwind/shadcn-style UI | `frontend/livebook-ui/src/app/page.tsx`, `frontend/livebook-ui/src/components/*` |
| Word Add-in | Office taskpane, vanilla TS | `frontend/addin/src/main.ts`, `frontend/addin/src/api.ts` |
| API docs | Swagger UI + OpenAPI JSON | `/swagger-ui`, `/api-doc/openapi.json` |
| Storage | Local JSON files | `backend/playbook/playbook.json`, `backend/playbook/playbook_versions.json`, `backend/evolve_suggestions.json` |

## Implementierte Workflows

### 1. Playbook Ingestion und Strukturierung

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-01.1 Upload Playbook | Implementiert | `POST /playbook` nimmt multipart `file` an. | `backend/src/routes/playbook.rs` |
| FR-01.2 Struktur extrahieren | Implementiert | PDF/DOCX/XLSX Text wird extrahiert, OpenAI erzeugt Clause JSON nach Schema. | `post_playbook`, `extract_uploaded_playbook_text`, `build_playbook_json_with_openai` |
| FR-01.3 Lawyer Review vor Nutzung | Implementiert | Neu extrahierte Clauses bekommen `meta.review_status`. Business Upload bleibt pending, Lawyer Upload kann approved starten. | `stamp_uploaded_playbook`, `normalize_clause_with_created_at` |
| FR-01.4 Felder korrigieren | Implementiert | `PATCH /playbook/{clause_id}` + editierbare Felder in Review/Lawyer UI. | `patch_playbook_clause`, `ReviewPage`, `LawyerDashboard`, `PlaybookRules` |
| FR-01.5 Andere Playbook-Typen | Implementiert / Demo-scope | Generisches Schema plus `playbook_name`, `party_name`, `law_type`, create/update. | `PlaybookUploadModal`, `normalize_law_type`, `PlaybookRules` |
| FR-01.6 Confidence/Completeness | Implementiert | `low_confidence` true, wenn required fields fehlen. | `is_clause_low_confidence` |

Aktueller lokaler Datenstand: `backend/playbook/playbook.json` enthaelt 14 Clauses, alle `approved`, keine `low_confidence` Clauses.

### 2. Knowledge Schema und Audit

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-02.1 Einheitliches Clause Schema | Implementiert | Clause JSON mit ID, name, positions, red_line, escalation_trigger, keywords, history, meta. | `build_playbook_json_with_openai`, `normalize_clause_with_created_at` |
| FR-02.2 Identisch fuer Vertragsarten | Implementiert | Gleiches Clause-Objekt fuer alle Playbooks, Zusatzmetadaten trennen Domains. | `normalize_playbook_value` |
| FR-02.3 Jede Aenderung auditieren | Implementiert | Version increment, snapshot, approved_by, timestamp, action. | `append_clause_history_entry`, `increment_meta_version` |
| FR-02.4 Historie und Restore | Implementiert | `GET /playbook/{clause_id}/history`, `POST /restore/{version}`. | `get_clause_history`, `restore_clause_version`, `PlaybookHistory` |

Persistente Stores:

| Store | Inhalt |
|---|---|
| `backend/playbook/playbook.json` | Aktuelle Clause-Struktur |
| `backend/playbook/raw_source_segments.json` | Raw source pro Clause |
| `backend/playbook/playbook_versions.json` | Playbook-Level Versionen |
| `backend/evolve_suggestions.json` | Pending/approved/rejected Evolve Suggestions |
| `backend/email_queue.json` | Email Review Queue, falls vorhanden |
| `backend/tabular_reviews.json` | Tabular Review Sessions, falls vorhanden |
| `backend/escalation_queue.json` | Chat/Tabular Escalations, falls vorhanden |

### 3. Business Chat: Playbook "talk"

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-03.1 Natural-language Q&A | Implementiert | `POST /question` beantwortet aus approved Clauses. | `backend/src/routes/question.rs`, `ChatbotDashboard` |
| FR-03.2 Plain language + action | Implementiert | Prompt verlangt plain-language answer + `next_action`. | `answer_question` |
| FR-03.3 Clause reference | Implementiert | Response enthaelt `clause_ref` und `position_used`; UI zeigt Badge. | `QuestionAnswer`, `ChatbotDashboard` |
| FR-03.4 Escalation warning | Implementiert | Backend erzwingt Override bei `always_escalate`/Trigger; UI zeigt Warning. | `enforce_escalation_override`, `Notice tone="danger"` |
| FR-03.5 Conversation context | Implementiert | Letzte 10 History Turns gehen an Backend. | `ChatbotDashboard`, `answer_question` |
| FR-03.6 Share/export | Implementiert / teilweise | Copy implementiert. Share-Encoding-Lib vorhanden; sichtbarer Share-Button in aktueller UI nicht erkennbar. | `shareEncoding.ts`, `ChatbotDashboard`, `share/page.tsx` |

Wichtig: Chat nutzt nur Clauses mit `meta.review_status == "approved"`. Pending AI-Extraktionen werden nicht fuer Business Antworten verwendet.

### 4. Lawyer Interface: Transparenz und Kontrolle

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-04.1 Dashboard | Implementiert | Clause Liste mit Status, Preferred-Auszug, Last Counterparty. | `LawyerDashboard` |
| FR-04.2 Structured + original source | Implementiert, obwohl Requirements v1 als skipped markiert | Detail zeigt Structured Data und `raw_source_segment`. | `get_playbook_clause`, `LawyerDashboard` |
| FR-04.3 Inline Edit | Implementiert | Felder direkt editierbar und per PATCH gespeichert. | `saveDraft`, `patch_playbook_clause` |
| FR-04.4 Open items sort/top | Implementiert | Review Queue priorisiert pending/low confidence; Dashboard zeigt Status. | `sort_clause_review`, `ReviewPage` |
| FR-04.5 Evolve approve/edit/reject | Implementiert | Suggestion editierbar, approve/reject Endpoints. | `approve_evolve`, `reject_evolve`, `LawyerDashboard` |
| FR-04.6 Negotiation history filter | Implementiert | Filter nach Jurisdiction und Outcome. | `filteredNegotiations`, `jurisdictions` |

### 5. Email Agent: Playbook "listens"

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-05.1 Dedicated email entry | Implementiert als API-Simulation | `POST /email/ingest` statt echter Inbox. UI zeigt `learn@livebook.ai`. | `email.rs`, `LawyerDashboard` |
| FR-05.2 Extract counterparty/clauses/outcome/escalation | Implementiert | OpenAI extraction + deterministic fallback. | `extract_email_outcome_with_openai`, `extract_email_outcome_locally` |
| FR-05.3 Auto-write high confidence | Nicht implementiert / bewusst skipped | Alles geht durch Lawyer Review. | `approve_email_queue` |
| FR-05.4 Lawyer Review vor History Write | Implementiert | Approve schreibt `negotiation_history`; Reject aendert nichts. | `approve_email_queue`, `reject_email_queue` |
| FR-05.5 Background agent | Teilweise | Tokio loop verarbeitet Queue-Metadaten; echte Mailbox wird nicht gepollt. | `run_email_processing_loop` |
| FR-05.6 Lawyer notification | Nicht implementiert fuer Email | Keine echte Email/Slack Notification fuer Email Insight. | - |

Aktueller lokaler Datenstand: keine `email_queue.json` Eintraege.

### 6. Evolve: Playbook "grow"

| Requirement | Status | Implementierung | Code |
|---|---|---|---|
| FR-06.1 Analyse Negotiation History | Implementiert | Deviations aus `negotiation_history` erzeugen Suggestions. | `run_evolve_analysis` |
| FR-06.2 Threshold logic | Teilweise / vereinfacht | Jeder non-preferred Outcome kann Suggestion erzeugen; Confidence nach Contract Count. | `run_evolve_analysis` |
| FR-06.3 Suggestion Inhalt | Implementiert | Pattern, contracts, proposed change, confidence. | Evolve JSON in `run_evolve_analysis` |
| FR-06.4 Keine Auto-Modifikation | Implementiert | Nur pending Suggestion, kein Apply ohne Approve. | `get_evolve`, `approve_evolve` |
| FR-06.5 Approve updated Clause + Version | Implementiert | Deep merge, version++, history, pending=false. | `approve_evolve` |
| FR-06.6 Reject archive | Implementiert | Status rejected + fingerprint skip. | `reject_evolve`, rejected set |

Aktueller lokaler Datenstand: keine Evolve Suggestions, weil `negotiation_history` aktuell leer ist.

### 7. Tabular Review: Negotiated NDAs als Insight-Quelle

Nicht Kernziel laut PDF, aber sinnvoll als "sample negotiated NDAs feed back into playbook".

| Funktion | Status | Implementierung | Code |
|---|---|---|---|
| Upload negotiated contracts | Implementiert | PDF/DOCX multipart oder Text aus Word Add-in. | `post_tabular_review`, `post_tabular_review_text` |
| Clause-by-clause rows | Implementiert | Outcome, deviation score, confidence, evidence, rationale. | `TabularReviewRow`, `rows_from_extraction` |
| Apply insights | Implementiert | Schreibt History Entries und startet Evolve. | `apply_tabular_review_insights` |
| Business upload escalation | Implementiert | Deviations aus Business Upload koennen Review Item erzeugen. | `maybe_escalate_business_tabular_review` |
| UI | Implementiert | KPI strip, Filter, resizable table, detail panel. | `TabularReview` |

Risiko fuer Pitch: Als "insight capture from sample contracts" darstellen, nicht als Bulk Contract Review Tool.

### 8. Escalation Review

| Requirement/Spec | Status | Implementierung | Code |
|---|---|---|---|
| Chat escalation item | Implementiert | `POST /escalations` persistiert review item. | `create_escalation`, `queue_escalation` |
| Notification metadata | Implementiert als mock/sent/fail adapter | Kein echter Mailversand ausser env-gesteuerter Status. | `notify_lawyer` |
| Review queue | Implementiert | `/review` merged Clauses + Escalations. | `ReviewPage` |
| Resolve/decline | Implementiert | Reviewer + timestamp werden gespeichert. | `resolve_escalation`, `decline_escalation` |

### 9. Word Add-in

| Funktion | Status | Implementierung | Code |
|---|---|---|---|
| Review Word selection/document | Implementiert | Liest Word selection/body, sendet Text an `/tabular-review/text`. | `frontend/addin/src/main.ts`, `office.ts`, `api.ts` |
| Ask Livebook from Word | Implementiert | Sendet Frage + selected text context an `/question`. | `askLivebook` |
| Escalate from Word | Implementiert | Erstellt Escalation Item. | `createEscalation` |
| Playbook Browse | Implementiert | Laedt Clauses + Playbooks. | `loadPlaybookData` |
| Apply review insights | Implementiert | Ruft `/apply-insights` auf. | `applyReviewInsights` |

Word Add-in war in Requirements v1 out of scope, ist aber als Differentiator vorhanden.

## API Traceability

| Endpoint | Zweck | Requirements |
|---|---|---|
| `POST /playbook` | Playbook upload + extraction | FR-01, FR-02 |
| `GET /playbook` | Clause dashboard list | FR-04.1 |
| `PATCH /playbook` | Bulk upsert | FR-02, admin/dev |
| `GET /playbooks` | Multi-playbook selector | Scale |
| `GET /playbooks/{id}/versions` | Playbook version timeline | FR-02.4 |
| `GET /playbook/review` | Pending/low-confidence review queue | FR-01.3, FR-01.6 |
| `GET /playbook/{clause_id}` | Clause detail + raw source | FR-04.2 |
| `PATCH /playbook/{clause_id}` | Inline edit | FR-04.3 |
| `POST /playbook/{clause_id}/approve` | Lawyer approval | Human-in-loop |
| `POST /playbook/{clause_id}/decline` | Reject extracted clause | Human-in-loop |
| `GET /playbook/{clause_id}/history` | Clause audit trail | FR-02.4 |
| `POST /playbook/{clause_id}/restore/{version}` | Restore old version | FR-02.4 |
| `POST /question` | Business Q&A | FR-03 |
| `GET /evolve` | Pending suggestions | FR-06 |
| `POST /evolve/{id}/approve` | Apply suggestion after approval | FR-06.4/06.5 |
| `POST /evolve/{id}/reject` | Archive rejected suggestion | FR-06.6 |
| `POST /email/ingest` | Email insight extraction | FR-05.1/05.2 |
| `GET /email/queue` | Lawyer review of email insights | FR-05.4 |
| `POST /email/queue/{id}/approve` | Write email outcome to history | FR-05.4 |
| `POST /email/queue/{id}/reject` | Reject email outcome | FR-05.4 |
| `POST /tabular-review` | Upload negotiated contracts | Grow / sample NDA insights |
| `POST /tabular-review/text` | Word Add-in text review | Word workflow |
| `POST /tabular-review/{id}/apply-insights` | Write reviewed contract outcomes to history | FR-06 input |
| `POST /escalations` | Create lawyer escalation | FR-03.4, review queue |
| `GET /escalations` | Escalation queue | Human-in-loop |

## OpenSpec Mapping

| OpenSpec change | Status aus Tasks | Haupt-Code |
|---|---|---|
| `playbook-review-flow` | Abgehakt | `playbook.rs`, `review/page.tsx` |
| `chat-enhancements` | Abgehakt | `question.rs`, `ChatbotDashboard.tsx` |
| `lawyer-dashboard` | Abgehakt | `playbook.rs`, `LawyerDashboard.tsx` |
| `email-agent` | Abgehakt | `email.rs`, `LawyerDashboard.tsx` |
| `email-derived-insights` | Abgehakt | `email.rs`, `LawyerDashboard.tsx` |
| `evolve-feature` | Abgehakt | `evolve.rs`, `LawyerDashboard.tsx` |
| `clause-versioning` | Abgehakt | `playbook.rs`, `PlaybookHistory.tsx` |
| `chat-escalation-review` | Abgehakt | `escalation.rs`, `review/page.tsx`, `ChatbotDashboard.tsx` |
| `tabular-review-batch-contracts` | Abgehakt | `tabular_review.rs`, `TabularReview.tsx`, add-in |

## Demo-Check gegen Aufgabenstellung

| Demo-Schritt | Zeigt PDF-Ziel | Erwartetes Ergebnis |
|---|---|---|
| Upload Playbook | "make playbook think/scale" | Structured Clauses entstehen, Review Queue zeigt pending/low confidence. |
| Lawyer approves/editiert Clause | Lawyers stay in control | Nur approved Clauses werden fuer Chat genutzt. |
| Business fragt Chat | "make playbook talk" | Plain-language answer + clause ref + next action. |
| Ask escalation/red-line question | No missed escalation | Warning sichtbar, Escalate Button erzeugt Review Item. |
| Email ingest via API | "system listens" | Queue Item mit counterparty/clauses/outcomes/evidence. |
| Lawyer approves email insight | Playbook grows | Negotiation history bekommt source-tagged Eintrag. |
| Evolve Suggestions ansehen | Self-improving resource | Pending suggestion mit evidence/contracts/confidence. |
| Approve/Edit/Reject Evolve | Human final say | Playbook aendert sich nur nach Approval. |
| Version History oeffnen | No black box | Diff, snapshot, restore sichtbar. |
| Word Add-in laufen lassen | Downstream AI app powered by engine | Selection/document review + Ask + Escalate aus Word. |

## Bekannte Luecken und Risiken

| Thema | Status | Risiko / Pitch-Formulierung |
|---|---|---|
| Vendor lock-in | Teilweise | REST/JSON offen, aber Chat und Playbook-Ingestion haengen aktuell an OpenAI Responses API. Email/Tabular haben lokale Fallbacks. |
| API key handling | Riskant | In `backend/src/main.rs` ist ein API-Key hardcoded. Vor Abgabe/Repo-Share entfernen, env var nutzen, Key rotieren. |
| Echte Inbox | Nicht gebaut | `POST /email/ingest` simuliert dedizierte Adresse. Kein IMAP/OAuth/Webhook. Als "ingest endpoint for forwarded email service" pitchen. |
| Echte Slack/Email Notification | Mock | Escalation notification ist adapter/mock-basiert. |
| Persistenz | Demo-only | JSON Files statt DB. Gut fuer Hackathon, nicht production-ready. |
| Evolve Statistik | Vereinfacht | Pattern detection ist simple deviation-based, nicht echte statistische Analyse. Requirements markieren threshold-heavy Logic ohnehin als skipped. |
| Current seed data | Leer fuer learn-loop | Lokal keine negotiation history, email queue, tabular sessions oder evolve suggestions. Fuer Demo erst Insight einspielen. |
| Contract review framing | Sensibel | Tabular Review nicht als Hauptprodukt verkaufen. Besser: "negotiated NDA sample ingestion feeding playbook evolution". |

## Kurze Schlussbewertung

Implementation matched Challenge stark bei "talk", "think", "grow with human approval",
Transparenz und Lawyer Control. Scale ist als generischer Upload/Schema-Workflow sichtbar.
Groesste Gaps: echte Inbox/Notifications, Vendor-lock-in Guardrail, production persistence,
und aktuell leere Learn-Loop-Daten.
