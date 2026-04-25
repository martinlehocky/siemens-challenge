import {
  applyReviewInsights,
  askLivebook,
  loadStructuredPlaybook,
  reviewContractText,
  submitFeedback,
} from "./api";
import {
  initializeOffice,
  insertTextAfterSelection,
  isMockOffice,
  readDocumentText,
  readSelectedText,
} from "./office";
import type {
  PlaybookClause,
  QuestionResponse,
  StructuredPlaybook,
  TabularReviewRow,
  TabularReviewSession,
} from "./types";

type Tab = "review" | "ask" | "playbook" | "evolve";
type Status = "idle" | "loading" | "success" | "error";
type ContractSource = "selection" | "document";

interface State {
  ready: boolean;
  activeTab: Tab;
  selectedText: string;
  contractText: string;
  contractSource: ContractSource;
  question: string;
  answer: QuestionResponse | null;
  askStatus: Status;
  structured: StructuredPlaybook | null;
  playbookStatus: Status;
  search: string;
  reviewSession: TabularReviewSession | null;
  reviewStatus: Status;
  selectedRowId: string | null;
  outcomeFilter: string;
  insight: string;
  feedbackStatus: Status;
  feedbackTicket: string;
  applyStatus: Status;
  notice: string;
  error: string;
}

const root = document.getElementById("root");

const state: State = {
  ready: false,
  activeTab: "review",
  selectedText: "",
  contractText: "",
  contractSource: "document",
  question: "Does this wording trigger an NDA playbook red line?",
  answer: null,
  askStatus: "idle",
  structured: null,
  playbookStatus: "idle",
  search: "",
  reviewSession: null,
  reviewStatus: "idle",
  selectedRowId: null,
  outcomeFilter: "all",
  insight: "Counterparty accepted a fallback position that should be added to negotiation history.",
  feedbackStatus: "idle",
  feedbackTicket: "",
  applyStatus: "idle",
  notice: "",
  error: "",
};

initializeOffice()
  .then(() => {
    state.ready = true;
    render();
  })
  .catch((error: Error) => {
    state.ready = true;
    state.error = error.message;
    render();
  });

render();

function render() {
  if (!root) return;
  const mockMode = isMockOffice();
  root.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <div class="brand-mark" aria-hidden="true">${icon("file")}</div>
        <div>
          <p class="eyebrow">Siemens Livebook</p>
          <h1>Contract review</h1>
        </div>
        <span class="runtime-pill">${mockMode ? "Mock" : state.ready ? "Word" : "Loading"}</span>
      </header>
      <nav class="tabs" aria-label="Livebook modes">
        ${tabButton("review", "Review", "check")}
        ${tabButton("ask", "Ask", "message")}
        ${tabButton("playbook", "Playbook", "book")}
        ${tabButton("evolve", "Evolve", "branch")}
      </nav>
      ${state.error ? `<div class="alert" role="alert">${icon("alert")}<span>${escapeHtml(state.error)}</span></div>` : ""}
      ${state.notice ? `<div class="success-box top-notice">${icon("success")}<span>${escapeHtml(state.notice)}</span></div>` : ""}
      <main>${panelHtml()}</main>
    </div>
  `;
  bindEvents();
}

function tabButton(tab: Tab, label: string, iconName: string) {
  return `
    <button type="button" data-tab="${tab}" class="${state.activeTab === tab ? "active" : ""}">
      ${icon(iconName)}
      ${label}
    </button>
  `;
}

function panelHtml() {
  if (state.activeTab === "review") return reviewPanel();
  if (state.activeTab === "ask") return askPanel();
  if (state.activeTab === "playbook") return playbookPanel();
  return evolvePanel();
}

function reviewPanel() {
  const rows = filteredReviewRows();
  const selectedRow = currentRow();
  const session = state.reviewSession;
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Compare</p>
          <h2>Word contract vs. playbook</h2>
        </div>
        <div class="toolbar">
          <button class="icon-button" type="button" data-action="read-selection" title="Read selected text">
            ${icon("clipboard")}
          </button>
          <button class="icon-button" type="button" data-action="read-document" title="Read whole document">
            ${icon("document")}
          </button>
        </div>
      </div>

      <div class="review-source">
        <div class="source-header">
          <span>${state.contractSource === "selection" ? "Selection" : "Document"}</span>
          <strong>${wordCount(state.contractText)} words</strong>
        </div>
        <p>${escapeHtml(previewText(state.contractText || "Read the full Word document or a selected clause before running the comparison."))}</p>
      </div>

      <button class="primary-button" type="button" data-action="review-contract" ${state.reviewStatus === "loading" ? "disabled" : ""}>
        ${state.reviewStatus === "loading" ? icon("loader", "spin") : icon("scan")}
        Run contract review
      </button>

      ${session ? metricsHtml(session) : ""}

      ${
        session
          ? `
            <div class="filter-row">
              <input class="search-input" id="search" value="${escapeAttr(state.search)}" placeholder="Search clause, counterparty, evidence..." />
              <select id="outcomeFilter" class="select-input">
                ${outcomeOption("all", "All outcomes")}
                ${outcomeOption("preferred", "Preferred")}
                ${outcomeOption("fallback_1", "Fallback 1")}
                ${outcomeOption("fallback_2", "Fallback 2")}
                ${outcomeOption("red_line_breached", "Red Line")}
              </select>
            </div>
            <div class="session-line">
              <span>${escapeHtml(session.contracts[0]?.counterparty ?? "Unknown counterparty")}</span>
              <span>${rows.length} reviewed rows</span>
            </div>
            <div class="review-list">${rows.map(reviewRowCard).join("")}</div>
            ${selectedRow ? reviewDetail(selectedRow) : ""}
          `
          : `<div class="empty-state">${icon("scan")}<span>Run a review to see red lines, fallbacks, evidence, and escalation risk.</span></div>`
      }
    </section>
  `;
}

function askPanel() {
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Talk</p>
          <h2>Ask the playbook</h2>
        </div>
        <button class="icon-button" type="button" data-action="read-selection" title="Read Word selection">
          ${icon("clipboard")}
        </button>
      </div>
      <div class="selection-box">
        <span>Selected text</span>
        <p>${escapeHtml(state.selectedText || "Read a Word selection or use mock mode to load sample NDA wording.")}</p>
      </div>
      <form class="question-form" data-form="ask">
        <label for="question">Question</label>
        <textarea id="question" rows="4">${escapeHtml(state.question)}</textarea>
        <button class="primary-button" type="submit" ${state.askStatus === "loading" ? "disabled" : ""}>
          ${state.askStatus === "loading" ? icon("loader", "spin") : icon("send")}
          Ask Livebook
        </button>
      </form>
      ${state.answer ? answerCard(state.answer) : ""}
    </section>
  `;
}

function answerCard(answer: QuestionResponse) {
  return `
    <article class="answer-card ${answer.escalationRequired ? "escalation" : ""}">
      ${
        answer.escalationRequired
          ? `<div class="escalation-banner">${icon("alert")}<span>Escalation required</span></div>`
          : ""
      }
      <div class="result-title">${icon("spark")}<span>Grounded answer</span></div>
      <p>${escapeHtml(answer.answer)}</p>
      <dl class="answer-meta">
        <div><dt>Clause</dt><dd>${escapeHtml(answer.clauseRef ?? "Not identified")}</dd></div>
        <div><dt>Position</dt><dd>${escapeHtml(formatLabel(answer.positionUsed ?? "unknown"))}</dd></div>
      </dl>
      ${answer.nextAction ? `<div class="next-action">${escapeHtml(answer.nextAction)}</div>` : ""}
      <div class="action-row">
        <button type="button" data-action="insert-answer">${icon("plus")}Insert answer</button>
        <button type="button" data-action="insert-clause">${icon("plus")}Insert clause</button>
      </div>
      ${groundingHtml(answer.grounding)}
    </article>
  `;
}

function playbookPanel() {
  const clauses = filteredClauses();
  const source = state.structured?.source ? ` from ${escapeHtml(state.structured.source)}` : "";
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Think</p>
          <h2>Structured playbook</h2>
        </div>
        <button class="icon-button" type="button" data-action="load-structured" title="Reload structured playbook">
          ${icon("refresh")}
        </button>
      </div>
      <input class="search-input" id="search" value="${escapeAttr(state.search)}" placeholder="Search clauses, fallbacks, red lines" />
      <div class="meta-line">${state.playbookStatus === "loading" ? "Loading playbook..." : `${clauses.length} clauses${source}`}</div>
      <div class="clause-list">${clauses.map(clauseCard).join("")}</div>
    </section>
  `;
}

function clauseCard(clause: PlaybookClause) {
  return `
    <article class="clause-card">
      <div class="clause-header"><span>${escapeHtml(clause.id)}</span><h3>${escapeHtml(clause.title)}</h3></div>
      ${field("Why it matters", clause.whyItMatters)}
      ${field("Preferred", clause.preferred, "green")}
      ${field("Fallback", clause.fallback, "amber")}
      ${field("Red line", clause.redLine, "red")}
      ${field("Escalation", clause.escalationTrigger)}
    </article>
  `;
}

function evolvePanel() {
  const row = currentRow();
  const proposedUpdate = buildProposedUpdate(state.insight, state.contractText, row);
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Grow</p>
          <h2>Capture negotiation insight</h2>
        </div>
        <button class="icon-button" type="button" data-action="read-selection" title="Read Word selection">
          ${icon("clipboard")}
        </button>
      </div>

      ${
        state.reviewSession
          ? `<button class="secondary-button" type="button" data-action="apply-insights" ${state.applyStatus === "loading" || Boolean(state.reviewSession.applied_at) ? "disabled" : ""}>
              ${state.applyStatus === "loading" ? icon("loader", "spin") : icon("branch")}
              ${state.reviewSession.applied_at ? "Insights already applied" : "Apply review insights"}
            </button>`
          : `<div class="empty-state">${icon("scan")}<span>Run a contract review first to create evidence-backed insights.</span></div>`
      }

      <form class="question-form" data-form="feedback">
        <label for="insight">Negotiation insight</label>
        <textarea id="insight" rows="5">${escapeHtml(state.insight)}</textarea>
        <div class="proposal-box">
          <span>Proposed playbook update</span>
          <p>${escapeHtml(proposedUpdate)}</p>
        </div>
        <button class="primary-button" type="submit" ${state.feedbackStatus === "loading" ? "disabled" : ""}>
          ${state.feedbackStatus === "loading" ? icon("loader", "spin") : icon("branch")}
          Create lawyer ticket
        </button>
      </form>
      ${state.feedbackTicket ? `<div class="success-box">${icon("success")}<span>${escapeHtml(state.feedbackTicket)}</span></div>` : ""}
    </section>
  `;
}

function metricsHtml(session: TabularReviewSession) {
  return `
    <dl class="metric-grid">
      ${metric("Clauses", session.metrics.matched_clause_count)}
      ${metric("Avg dev", session.metrics.average_deviation.toFixed(2))}
      ${metric("Fallbacks", session.metrics.fallback_rows)}
      ${metric("Red lines", session.metrics.red_line_breaches, session.metrics.red_line_breaches > 0 ? "danger" : "")}
    </dl>
  `;
}

function metric(label: string, value: string | number, tone = "") {
  return `<div class="metric ${tone}"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}</dd></div>`;
}

function outcomeOption(value: string, label: string) {
  return `<option value="${escapeAttr(value)}" ${state.outcomeFilter === value ? "selected" : ""}>${escapeHtml(label)}</option>`;
}

function reviewRowCard(row: TabularReviewRow) {
  const selected = currentRow()?.row_id === row.row_id;
  return `
    <button type="button" class="review-row ${selected ? "active" : ""}" data-row="${escapeAttr(row.row_id)}">
      <span class="outcome-pill ${toneForOutcome(row.outcome)}">${escapeHtml(formatLabel(row.outcome))}</span>
      <span class="review-row-title">${escapeHtml(row.clause_name)}</span>
      <span class="review-row-meta">${escapeHtml(row.clause_id)} · ${escapeHtml(formatLabel(row.confidence))}</span>
    </button>
  `;
}

function reviewDetail(row: TabularReviewRow) {
  return `
    <article class="detail-card">
      <div class="detail-header">
        <div>
          <p class="eyebrow">${escapeHtml(row.clause_id)} · v${row.playbook_version}</p>
          <h3>${escapeHtml(row.clause_name)}</h3>
        </div>
        <span class="outcome-pill ${toneForOutcome(row.outcome)}">${escapeHtml(formatLabel(row.outcome))}</span>
      </div>
      ${detailBlock("Contract evidence", row.evidence)}
      ${detailBlock("Rationale", row.rationale)}
      <div class="detail-grid">
        <div><span>Counterparty</span><strong>${escapeHtml(row.counterparty)}</strong></div>
        <div><span>Confidence</span><strong>${escapeHtml(formatLabel(row.confidence))}</strong></div>
        <div><span>Deviation</span><strong>${row.deviation_score}/3</strong></div>
      </div>
    </article>
  `;
}

function detailBlock(title: string, body: string) {
  return `
    <div class="detail-block">
      <span>${escapeHtml(title)}</span>
      <p>${escapeHtml(body || "No evidence captured.")}</p>
    </div>
  `;
}

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeTab = button.dataset.tab as Tab;
      state.error = "";
      state.notice = "";
      render();
      if (state.activeTab === "playbook" && !state.structured) void handleLoadStructured();
    });
  });

  document.querySelector<HTMLFormElement>('[data-form="ask"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    state.question = valueOf("question");
    void handleAsk();
  });

  document.querySelector<HTMLFormElement>('[data-form="feedback"]')?.addEventListener("submit", (event) => {
    event.preventDefault();
    state.insight = valueOf("insight");
    void handleSubmitFeedback();
  });

  document.getElementById("search")?.addEventListener("input", (event) => {
    state.search = (event.target as HTMLInputElement).value;
    render();
  });

  document.getElementById("outcomeFilter")?.addEventListener("change", (event) => {
    state.outcomeFilter = (event.target as HTMLSelectElement).value;
    render();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-row]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedRowId = button.dataset.row ?? null;
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "read-selection") void handleReadSelection();
      if (action === "read-document") void handleReadDocument();
      if (action === "review-contract") void handleReviewContract();
      if (action === "load-structured") void handleLoadStructured();
      if (action === "apply-insights") void handleApplyInsights();
      if (action === "insert-answer") void handleInsert(state.answer?.answer);
      if (action === "insert-clause") void handleInsert(state.answer?.suggestedClause);
    });
  });
}

async function handleReadSelection() {
  state.error = "";
  state.notice = "";
  try {
    const text = await readSelectedText();
    state.selectedText = text;
    state.contractText = text;
    state.contractSource = "selection";
  } catch (error) {
    state.error = messageFromError(error);
  }
  render();
}

async function handleReadDocument() {
  state.error = "";
  state.notice = "";
  try {
    state.contractText = await readDocumentText();
    state.contractSource = "document";
  } catch (error) {
    state.error = messageFromError(error);
  }
  render();
}

async function handleReviewContract() {
  if (!state.contractText.trim()) {
    await handleReadDocument();
    if (!state.contractText.trim()) return;
  }
  state.reviewStatus = "loading";
  state.error = "";
  state.notice = "";
  render();
  try {
    state.reviewSession = await reviewContractText({
      contractText: state.contractText,
      fileName: state.contractSource === "selection" ? "Word selection" : "Word document",
      mockMode: isMockOffice(),
    });
    state.selectedRowId = state.reviewSession.rows[0]?.row_id ?? null;
    state.reviewStatus = "success";
    state.notice = "Contract review created from Word content.";
  } catch (error) {
    state.reviewStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

async function handleAsk() {
  if (!state.question.trim()) return;
  state.askStatus = "loading";
  state.error = "";
  state.notice = "";
  render();
  try {
    state.answer = await askLivebook({
      question: state.question,
      selectedText: state.selectedText || state.contractText || null,
      audience: "business",
      mockMode: isMockOffice(),
    });
    state.askStatus = "success";
  } catch (error) {
    state.askStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

async function handleInsert(text: string | null | undefined) {
  if (!text?.trim()) return;
  state.error = "";
  state.notice = "";
  try {
    await insertTextAfterSelection(text.trim());
    state.notice = "Inserted into the Word document.";
  } catch (error) {
    state.error = messageFromError(error);
  }
  render();
}

async function handleLoadStructured() {
  state.playbookStatus = "loading";
  state.error = "";
  state.notice = "";
  render();
  try {
    state.structured = await loadStructuredPlaybook(isMockOffice());
    state.playbookStatus = "success";
  } catch (error) {
    state.playbookStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

async function handleApplyInsights() {
  if (!state.reviewSession) return;
  if (isMockOffice() && state.reviewSession.session_id.startsWith("TR-MOCK")) {
    state.reviewSession = {
      ...state.reviewSession,
      rows: state.reviewSession.rows.map((row) => ({ ...row, applied: true })),
      applied_at: new Date().toISOString(),
      status: "insights_applied",
    };
    state.notice = "Mock insights applied to negotiation history.";
    render();
    return;
  }

  state.applyStatus = "loading";
  state.error = "";
  state.notice = "";
  render();
  try {
    state.reviewSession = await applyReviewInsights({
      sessionId: state.reviewSession.session_id,
      includeLowConfidence: false,
    });
    state.applyStatus = "success";
    state.notice = "Insights added to negotiation history. Evolve suggestions are ready.";
  } catch (error) {
    state.applyStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

async function handleSubmitFeedback() {
  const proposedUpdate = buildProposedUpdate(state.insight, state.contractText, currentRow());
  state.feedbackStatus = "loading";
  state.error = "";
  state.notice = "";
  render();
  try {
    const response = await submitFeedback({
      question: state.question || "Negotiation insight from Word add-in",
      selectedText: state.contractText || state.selectedText || null,
      answer: currentRow()?.rationale ?? state.answer?.answer ?? state.insight,
      proposedUpdate,
      mockMode: isMockOffice(),
    });
    state.feedbackTicket = `${response.id} is ${response.status}`;
    state.feedbackStatus = "success";
  } catch (error) {
    state.feedbackStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

function filteredReviewRows() {
  const rows = state.reviewSession?.rows ?? [];
  const query = state.search.toLowerCase().trim();
  return rows.filter((row) => {
    const matchesOutcome = state.outcomeFilter === "all" || row.outcome === state.outcomeFilter;
    const matchesSearch =
      !query ||
      [
        row.counterparty,
        row.file_name,
        row.clause_id,
        row.clause_name,
        row.outcome,
        row.confidence,
        row.evidence,
        row.rationale,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);
    return matchesOutcome && matchesSearch;
  });
}

function currentRow() {
  const rows = filteredReviewRows();
  return (
    rows.find((row) => row.row_id === state.selectedRowId) ??
    state.reviewSession?.rows.find((row) => row.row_id === state.selectedRowId) ??
    rows[0] ??
    null
  );
}

function filteredClauses() {
  const clauses = state.structured?.clauses ?? [];
  const query = state.search.toLowerCase().trim();
  if (!query) return clauses;
  return clauses.filter((clause) =>
    [clause.id, clause.title, clause.preferred, clause.fallback, clause.redLine]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
}

function field(label: string, value: string, tone = "") {
  return `
    <div class="field ${tone}">
      <span>${escapeHtml(label)}</span>
      <p>${escapeHtml(value || "No extracted value yet.")}</p>
    </div>
  `;
}

function groundingHtml(items: string[]) {
  if (!items.length) return "";
  return `
    <details class="grounding">
      <summary>Show grounding</summary>
      <ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    </details>
  `;
}

function buildProposedUpdate(insight: string, contractText: string, row: TabularReviewRow | null) {
  const parts = [
    "Add review note:",
    insight.trim() || "Capture this negotiation pattern for lawyer review.",
  ];
  if (row) {
    parts.push(
      `Clause ${row.clause_id} ${row.clause_name}: ${formatLabel(row.outcome)} based on evidence "${row.evidence}".`,
    );
  }
  if (contractText.trim()) parts.push(`Observed wording: ${previewText(contractText.trim(), 420)}`);
  return parts.join(" ");
}

function toneForOutcome(outcome: TabularReviewRow["outcome"]) {
  if (outcome === "red_line_breached") return "red";
  if (outcome === "fallback_2") return "orange";
  if (outcome === "fallback_1") return "amber";
  return "green";
}

function formatLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function previewText(value: string, max = 520) {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max - 1).trim()}…`;
}

function wordCount(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function valueOf(id: string) {
  const element = document.getElementById(id) as HTMLTextAreaElement | HTMLInputElement | null;
  return element?.value ?? "";
}

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected Livebook error";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value: string) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}

function icon(name: string, className = "") {
  const attrs = `class="${className}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  const paths: Record<string, string> = {
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5Z"/>',
    branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    check: '<path d="M9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    document: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 15h6"/><path d="M9 11h2"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8"/><path d="M8 13h5"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    spark: '<path d="M12 3 9.6 8.6 4 11l5.6 2.4L12 19l2.4-5.6L20 11l-5.6-2.4Z"/>',
    success: '<path d="M20 6 9 17l-5-5"/>',
  };
  return `<svg ${attrs}>${paths[name] ?? paths.file}</svg>`;
}
