export type Audience = "business" | "lawyer";

export interface QuestionResponse {
  answer: string;
  grounding: string[];
  suggestedClause: string | null;
  clauseRef?: string;
  positionUsed?: string;
  escalationRequired?: boolean;
  nextAction?: string;
}

export interface PlaybookClause {
  id: string;
  title: string;
  whyItMatters: string;
  watchFor: string;
  preferred: string;
  fallback: string;
  redLine: string;
  escalationTrigger: string;
  rawExcerpt: string;
}

export interface StructuredPlaybook {
  source: string;
  updatedAt: string;
  clauses: PlaybookClause[];
}

export interface FeedbackResponse {
  id: string;
  status: string;
}

export interface TabularReviewSession {
  session_id: string;
  created_at: string;
  status: string;
  playbook_hash: string;
  playbook_clause_count: number;
  contracts: TabularReviewContract[];
  rows: TabularReviewRow[];
  metrics: TabularReviewMetrics;
  applied_at?: string | null;
}

export interface TabularReviewContract {
  contract_id: string;
  file_name: string;
  counterparty: string;
  matched_clause_count: number;
}

export interface TabularReviewRow {
  row_id: string;
  contract_id: string;
  file_name: string;
  counterparty: string;
  clause_id: string;
  clause_name: string;
  playbook_version: number;
  clause_type: string;
  outcome: "preferred" | "fallback_1" | "fallback_2" | "red_line_breached";
  deviation_score: number;
  confidence: "low" | "medium" | "high";
  evidence: string;
  rationale: string;
  applied: boolean;
}

export interface TabularReviewMetrics {
  contract_count: number;
  matched_clause_count: number;
  average_deviation: number;
  red_line_breaches: number;
  fallback_rows: number;
}
