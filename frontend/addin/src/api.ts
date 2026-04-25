import type {
  Audience,
  FeedbackResponse,
  QuestionResponse,
  StructuredPlaybook,
  TabularReviewSession,
} from "./types";

declare const __LIVEBOOK_API_URL__: string;

const API_BASE = __LIVEBOOK_API_URL__.replace(/\/$/, "");

const mockQuestionResponse: QuestionResponse = {
  answer:
    "The selected wording should be checked against the NDA playbook's red lines before acceptance. Livebook would flag one-sided confidentiality, missing standard exceptions, or unlimited obligations for lawyer review.",
  grounding: [
    "The NDA playbook asks users to identify deviations from preferred positions, use fallbacks, and escalate red lines.",
  ],
  suggestedClause:
    "Insert a mutual confidentiality obligation with standard exceptions for public, already-known, third-party, and independently developed information.",
};

const mockStructuredPlaybook: StructuredPlaybook = {
  source: "mock",
  updatedAt: new Date().toISOString(),
  clauses: [
    {
      id: "1",
      title: "Type of NDA",
      whyItMatters:
        "The NDA must protect both parties when Siemens also shares confidential information.",
      watchFor:
        "Counterparties may present unilateral NDAs that only protect their information.",
      preferred: "Use a bilateral NDA so both parties' information is equally protected.",
      fallback:
        "If the counterparty insists on a unilateral NDA, mirror the obligations or accept only when Siemens is the sole disclosing party.",
      redLine:
        "Do not accept a unilateral NDA where Siemens is only the receiving party while Siemens will share information.",
      escalationTrigger:
        "Escalate if the counterparty refuses to make the NDA bilateral and Siemens will share information.",
      rawExcerpt: "",
    },
    {
      id: "2",
      title: "Marking of Confidential Information",
      whyItMatters:
        "Marking rules define what information is protected and what obligations the recipient carries.",
      watchFor:
        "All-information definitions without marking or reasonable-person standards create an unmanageable burden.",
      preferred:
        "Confidential information should be marked at disclosure; oral disclosures should be confirmed in writing.",
      fallback:
        "Information may be confidential if marked or if its confidential nature would be evident to a reasonable person.",
      redLine:
        "Reject definitions that treat all information as confidential with no practical marking mechanism.",
      escalationTrigger:
        "Escalate if the counterparty insists all information is confidential with no exceptions or marking process.",
      rawExcerpt: "",
    },
  ],
};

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

async function requestText(path: string): Promise<string> {
  const response = await fetch(url(path));

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with ${response.status}`);
  }

  return response.text();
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
  mockMode: boolean;
}): Promise<QuestionResponse> {
  if (input.mockMode && !API_BASE) {
    await delay(350);
    return mockQuestionResponse;
  }

  try {
    const selectedContext = input.selectedText
      ? `\n\nSelected Word text:\n${input.selectedText}`
      : "";
    const audienceContext =
      input.audience === "lawyer"
        ? "\n\nAnswer for a lawyer and make the grounding auditable."
        : "\n\nAnswer in plain language for a business user.";
    const answer = await requestJson<BackendQuestionAnswer>("/question", {
      method: "POST",
      body: JSON.stringify({
        q: `${input.question}${selectedContext}${audienceContext}`,
      }),
    });
    return {
      answer: answer.answer,
      grounding: [
        `Clause: ${answer.clause_ref}`,
        `Position used: ${answer.position_used}`,
        ...(input.selectedText ? ["Selected Word text was included in the question context."] : []),
      ],
      suggestedClause: deriveSuggestedClause(answer.answer),
      clauseRef: answer.clause_ref,
      positionUsed: answer.position_used,
      escalationRequired: answer.escalation_required,
      nextAction: answer.next_action,
    };
  } catch (error) {
    if (input.mockMode) return mockQuestionResponse;
    throw error;
  }
}

export async function reviewContractText(input: {
  contractText: string;
  fileName: string;
  mockMode: boolean;
}): Promise<TabularReviewSession> {
  if (input.mockMode && !API_BASE) {
    await delay(450);
    return mockReviewSession(input.fileName);
  }

  try {
    return await requestJson<TabularReviewSession>("/tabular-review/text", {
      method: "POST",
      body: JSON.stringify({
        contract_text: input.contractText,
        file_name: input.fileName,
      }),
    });
  } catch (error) {
    if (input.mockMode) return mockReviewSession(input.fileName);
    throw error;
  }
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

export async function loadStructuredPlaybook(mockMode: boolean): Promise<StructuredPlaybook> {
  await delay(mockMode ? 250 : 100);
  return mockStructuredPlaybook;
}

export async function submitFeedback(input: {
  question: string;
  selectedText: string | null;
  answer: string;
  proposedUpdate: string;
  mockMode: boolean;
}): Promise<FeedbackResponse> {
  window.localStorage.setItem(
    "livebook:pendingFeedback",
    JSON.stringify({
      source: "word-addin",
      question: input.question,
      selectedText: input.selectedText,
      answer: input.answer,
      proposedUpdate: input.proposedUpdate,
      createdAt: new Date().toISOString(),
    }),
  );
  await delay(input.mockMode ? 300 : 100);
  return { id: "LB-LOCAL-001", status: "pending-lawyer-review" };
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function deriveSuggestedClause(answer: string) {
  const lines = answer
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const clauseLine = lines.find((line) => /clause|wording|language/i.test(line));
  return clauseLine ?? null;
}

function mockReviewSession(fileName: string): TabularReviewSession {
  const now = new Date().toISOString();
  return {
    session_id: "TR-MOCK-WORD",
    created_at: now,
    status: "ready",
    playbook_hash: "mock",
    playbook_clause_count: 14,
    contracts: [
      {
        contract_id: "TR-MOCK-WORD:word-document",
        file_name: fileName,
        counterparty: "Mock Counterparty",
        matched_clause_count: 3,
      },
    ],
    rows: [
      {
        row_id: "TRR-MOCK-1",
        contract_id: "TR-MOCK-WORD:word-document",
        file_name: fileName,
        counterparty: "Mock Counterparty",
        clause_id: "NDA-02",
        clause_name: "Marking of Confidential Information",
        playbook_version: 1,
        clause_type: "Confidentiality",
        outcome: "red_line_breached",
        deviation_score: 3,
        confidence: "high",
        evidence:
          "All information exchanged under this NDA is confidential, whether or not marked as confidential.",
        rationale:
          "The wording removes a practical marking mechanism and appears broader than the playbook red line.",
        applied: false,
      },
      {
        row_id: "TRR-MOCK-2",
        contract_id: "TR-MOCK-WORD:word-document",
        file_name: fileName,
        counterparty: "Mock Counterparty",
        clause_id: "NDA-07",
        clause_name: "Contractual Penalty",
        playbook_version: 1,
        clause_type: "Remedies",
        outcome: "fallback_2",
        deviation_score: 2,
        confidence: "medium",
        evidence: "Penalty amounts are capped but still require senior legal review.",
        rationale:
          "Penalty language is not automatically acceptable and must be escalated under the playbook.",
        applied: false,
      },
      {
        row_id: "TRR-MOCK-3",
        contract_id: "TR-MOCK-WORD:word-document",
        file_name: fileName,
        counterparty: "Mock Counterparty",
        clause_id: "NDA-11",
        clause_name: "Confidentiality Period",
        playbook_version: 1,
        clause_type: "Duration",
        outcome: "fallback_1",
        deviation_score: 1,
        confidence: "medium",
        evidence: "The confidentiality obligations continue for three years.",
        rationale: "Three years is below the preferred position but within the first fallback.",
        applied: false,
      },
    ],
    metrics: {
      contract_count: 1,
      matched_clause_count: 3,
      average_deviation: 2,
      red_line_breaches: 1,
      fallback_rows: 2,
    },
    applied_at: null,
  };
}
