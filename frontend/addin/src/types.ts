export type Audience = "business" | "lawyer";

export interface QuestionResponse {
  answer: string;
  grounding: string[];
  suggestedClause: string | null;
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
