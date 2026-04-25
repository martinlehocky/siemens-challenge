import { askLivebook, loadStructuredPlaybook, submitFeedback } from "./api";
import { initializeOffice, insertTextAfterSelection, isMockOffice, readSelectedText } from "./office";
import type { PlaybookClause, QuestionResponse, StructuredPlaybook } from "./types";

type Tab = "ask" | "verify" | "evolve";
type Status = "idle" | "loading" | "success" | "error";

interface State {
  ready: boolean;
  activeTab: Tab;
  selectedText: string;
  question: string;
  answer: QuestionResponse | null;
  askStatus: Status;
  structured: StructuredPlaybook | null;
  verifyStatus: Status;
  search: string;
  insight: string;
  feedbackStatus: Status;
  feedbackTicket: string;
  error: string;
}

const root = document.getElementById("root");

const state: State = {
  ready: false,
  activeTab: "ask",
  selectedText: "",
  question: "Does this wording trigger an NDA playbook red line?",
  answer: null,
  askStatus: "idle",
  structured: null,
  verifyStatus: "idle",
  search: "",
  insight: "Counterparty pushed for all exchanged information to be confidential without marking.",
  feedbackStatus: "idle",
  feedbackTicket: "",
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
          <h1>Word assistant</h1>
        </div>
        <span class="runtime-pill">${mockMode ? "Mock" : state.ready ? "Word" : "Loading"}</span>
      </header>
      <nav class="tabs" aria-label="Livebook modes">
        ${tabButton("ask", "Ask", "message")}
        ${tabButton("verify", "Verify", "check")}
        ${tabButton("evolve", "Evolve", "branch")}
      </nav>
      ${state.error ? `<div class="alert" role="alert">${icon("alert")}<span>${escapeHtml(state.error)}</span></div>` : ""}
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
  if (state.activeTab === "ask") return askPanel();
  if (state.activeTab === "verify") return verifyPanel();
  return evolvePanel();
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
    <article class="answer-card">
      <div class="result-title">${icon("spark")}<span>Grounded answer</span></div>
      <p>${escapeHtml(answer.answer)}</p>
      <div class="action-row">
        <button type="button" data-action="insert-answer">${icon("plus")}Insert answer</button>
        <button type="button" data-action="insert-clause">${icon("plus")}Insert clause</button>
      </div>
      ${groundingHtml(answer.grounding)}
    </article>
  `;
}

function verifyPanel() {
  const clauses = filteredClauses();
  const source = state.structured?.source ? ` from ${escapeHtml(state.structured.source)}` : "";
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Think</p>
          <h2>Verify interpretation</h2>
        </div>
        <button class="icon-button" type="button" data-action="load-structured" title="Reload structured playbook">
          ${icon("refresh")}
        </button>
      </div>
      <input class="search-input" id="search" value="${escapeAttr(state.search)}" placeholder="Search clauses, fallbacks, red lines" />
      <div class="meta-line">${state.verifyStatus === "loading" ? "Loading playbook..." : `${clauses.length} clauses${source}`}</div>
      <div class="clause-list">${clauses.map(clauseCard).join("")}</div>
    </section>
  `;
}

function clauseCard(clause: PlaybookClause) {
  return `
    <article class="clause-card">
      <div class="clause-header"><span>${escapeHtml(clause.id)}</span><h3>${escapeHtml(clause.title)}</h3></div>
      ${field("Preferred", clause.preferred, "green")}
      ${field("Fallback", clause.fallback, "amber")}
      ${field("Red line", clause.redLine, "red")}
      ${field("Escalation", clause.escalationTrigger)}
    </article>
  `;
}

function evolvePanel() {
  const proposedUpdate = buildProposedUpdate(state.insight, state.selectedText, state.answer?.answer);
  return `
    <section class="panel">
      <div class="panel-heading">
        <div>
          <p class="eyebrow">Grow</p>
          <h2>Propose an update</h2>
        </div>
        <button class="icon-button" type="button" data-action="read-selection" title="Read Word selection">
          ${icon("clipboard")}
        </button>
      </div>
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

function bindEvents() {
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeTab = button.dataset.tab as Tab;
      state.error = "";
      render();
      if (state.activeTab === "verify" && !state.structured) void handleLoadStructured();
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

  document.querySelectorAll<HTMLButtonElement>("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "read-selection") void handleReadSelection();
      if (action === "load-structured") void handleLoadStructured();
      if (action === "insert-answer") void handleInsert(state.answer?.answer);
      if (action === "insert-clause") void handleInsert(state.answer?.suggestedClause);
    });
  });
}

async function handleReadSelection() {
  state.error = "";
  try {
    state.selectedText = await readSelectedText();
  } catch (error) {
    state.error = messageFromError(error);
  }
  render();
}

async function handleAsk() {
  if (!state.question.trim()) return;
  state.askStatus = "loading";
  state.error = "";
  render();
  try {
    state.answer = await askLivebook({
      question: state.question,
      selectedText: state.selectedText || null,
      audience: state.activeTab === "verify" ? "lawyer" : "business",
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
  try {
    await insertTextAfterSelection(text.trim());
  } catch (error) {
    state.error = messageFromError(error);
  }
  render();
}

async function handleLoadStructured() {
  state.verifyStatus = "loading";
  state.error = "";
  render();
  try {
    state.structured = await loadStructuredPlaybook(isMockOffice());
    state.verifyStatus = "success";
  } catch (error) {
    state.verifyStatus = "error";
    state.error = messageFromError(error);
  }
  render();
}

async function handleSubmitFeedback() {
  const proposedUpdate = buildProposedUpdate(state.insight, state.selectedText, state.answer?.answer);
  state.feedbackStatus = "loading";
  state.error = "";
  render();
  try {
    const response = await submitFeedback({
      question: state.question || "Negotiation insight from Word add-in",
      selectedText: state.selectedText || null,
      answer: state.answer?.answer ?? state.insight,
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
      <ul>${items.map((item, index) => `<li key="${index}">${escapeHtml(item)}</li>`).join("")}</ul>
    </details>
  `;
}

function buildProposedUpdate(insight: string, selectedText: string, answer?: string) {
  const parts = ["Add review note:", insight.trim() || "Capture this negotiation pattern for lawyer review."];
  if (selectedText.trim()) parts.push(`Observed wording: ${selectedText.trim()}`);
  if (answer?.trim()) parts.push(`Livebook context: ${answer.trim()}`);
  return parts.join(" ");
}

function valueOf(id: string) {
  return (document.getElementById(id) as HTMLTextAreaElement | null)?.value ?? "";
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
    branch: '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    check: '<path d="M9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 15h6"/><path d="M9 11h2"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
    message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/><path d="M8 9h8"/><path d="M8 13h5"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    spark: '<path d="M12 3 9.6 8.6 4 11l5.6 2.4L12 19l2.4-5.6L20 11l-5.6-2.4Z"/>',
    success: '<path d="M20 6 9 17l-5-5"/>',
  };
  return `<svg ${attrs}>${paths[name] ?? paths.file}</svg>`;
}
