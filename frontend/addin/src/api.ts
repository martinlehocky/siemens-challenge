import type {
  Audience,
  ChatTurn,
  CreateEscalationResponse,
  PlaybookClause,
  PlaybookSummary,
  QuestionResponse,
  TabularReviewSession,
} from "./types";

declare const __LIVEBOOK_API_URL__: string;

const API_BASE = __LIVEBOOK_API_URL__.replace(/\/$/, "");

function url(path: string) {
  return API_BASE ? `${API_BASE}${path}` : `/api${path}`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}

interface BackendQuestionAnswer {
  answer: string;
  clause_ref: string;
  position_used: string;
  escalation_required: boolean;
  next_action: string;
}

export async function askLivebook(input: {
  question: string;
  selectedText: string | null;
  audience: Audience;
  history: ChatTurn[];
}): Promise<QuestionResponse> {
  const selectedContext = input.selectedText
    ? `\n\nWord document context:\n${input.selectedText}`
    : "";
  const audienceContext =
    input.audience === "lawyer"
      ? "\n\nAnswer for a lawyer and make the grounding auditable."
      : "\n\nAnswer in plain language for a business user.";
  const answer = await requestJson<BackendQuestionAnswer>("/question", {
    method: "POST",
    body: JSON.stringify({
      q: `${input.question}${selectedContext}${audienceContext}`,
      history: input.history,
    }),
  });

  return {
    answer: answer.answer,
    grounding: [
      `Clause: ${answer.clause_ref}`,
      `Position used: ${answer.position_used}`,
    ],
    suggestedClause: deriveSuggestedClause(answer.answer),
    clauseRef: answer.clause_ref,
    positionUsed: answer.position_used,
    escalationRequired: answer.escalation_required,
    nextAction: answer.next_action,
  };
}

export async function createEscalation(input: {
  question: string;
  answer: QuestionResponse;
  reason: string;
}): Promise<CreateEscalationResponse> {
  return requestJson<CreateEscalationResponse>("/escalations", {
    method: "POST",
    body: JSON.stringify({
      created_by: {
        user_id: "word-addin-business-user",
        display_name: "Business User",
        email: "business.user@siemens.com",
        role: "business_user",
      },
      created_from: {
        source: "word_addin",
        session_id: `word-addin-${new Date().toISOString().slice(0, 10)}`,
        message_id: String(Date.now()),
      },
      lawyer: {
        user_id: "legal.counsel@siemens.com",
        display_name: "Legal Counsel",
        email: "legal.counsel@siemens.com",
      },
      question: input.question,
      answer: input.answer.answer,
      clause_ref: input.answer.clauseRef ?? "Unknown clause",
      position_used: input.answer.positionUsed ?? "preferred",
      escalation_reason: input.reason || input.answer.nextAction || "Review Word add-in answer.",
      next_action: input.answer.nextAction ?? "Review escalation before responding.",
    }),
  });
}

export async function listReviewSessions(): Promise<TabularReviewSession[]> {
  return requestJson<TabularReviewSession[]>("/tabular-review");
}

export async function reviewContractText(input: {
  contractText: string;
  fileName: string;
}): Promise<TabularReviewSession> {
  return requestJson<TabularReviewSession>("/tabular-review/text", {
    method: "POST",
    body: JSON.stringify({
      contract_text: input.contractText,
      file_name: input.fileName,
    }),
  });
}

export async function applyReviewInsights(input: {
  sessionId: string;
  includeLowConfidence: boolean;
}): Promise<TabularReviewSession> {
  return requestJson<TabularReviewSession>(
    `/tabular-review/${encodeURIComponent(input.sessionId)}/apply-insights`,
    {
      method: "POST",
      body: JSON.stringify({ include_low_confidence: input.includeLowConfidence }),
    },
  );
}

export async function loadPlaybookData(): Promise<{
  clauses: PlaybookClause[];
  playbooks: PlaybookSummary[];
}> {
  const [clauses, playbooks] = await Promise.all([
    requestJson<PlaybookClause[]>("/playbook"),
    requestJson<PlaybookSummary[]>("/playbooks"),
  ]);
  return { clauses, playbooks };
}

export async function loadPlaybookClause(clauseId: string): Promise<PlaybookClause> {
  return requestJson<PlaybookClause>(`/playbook/${encodeURIComponent(clauseId)}`);
}

function deriveSuggestedClause(answer: string) {
  const lines = answer
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const clauseLine = lines.find((line) => /clause|wording|language/i.test(line));
  return clauseLine ?? null;
}
