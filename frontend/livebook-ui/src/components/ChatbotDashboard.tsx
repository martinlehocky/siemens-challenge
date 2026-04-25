"use client";

import { useState, useRef, useEffect } from "react";
import { decodeSharePayload, encodeSharePayload } from "@/lib/shareEncoding";
import { useAuth } from "../app/context/AuthContext";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  clause_ref?: string;
  position_used?: string;
  escalation_required?: boolean;
  next_action?: string;
}

interface QuestionAnswer {
  answer: string;
  clause_ref: string;
  position_used: string;
  escalation_required: boolean;
  next_action: string;
}

interface EscalationFormState {
  lawyerName: string;
  lawyerEmail: string;
  reason: string;
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: "1",
    role: "user",
    content:
      "What is the liability cap for software license agreements in EMEA?",
    timestamp: "10:23 AM",
  },
  {
    id: "2",
    role: "assistant",
    content: `According to **NDA-08 — Other Liabilities: Indemnification and Limitation of Liability**, here is our position on liability caps:

**Standard Position**
Use the preferred liability and indemnification position in the playbook.

**Fallback Position**
If the counterparty pushes back, review the fallback positions before accepting changes.

**Red Line**
Do not accept liability terms that exceed the red-line position without Legal Counsel review.

Would you like me to generate contract language for the Standard Position?`,
    timestamp: "10:24 AM",
    clause_ref: "NDA-08 — Other Liabilities: Indemnification and Limitation of Liability",
    position_used: "preferred",
  },
];

export default function ChatbotDashboard() {
  const { openPlaybookClause } = useAuth();
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeEscalationId, setActiveEscalationId] = useState<string | null>(null);
  const [escalationForm, setEscalationForm] = useState<EscalationFormState>({
    lawyerName: "Legal Counsel",
    lawyerEmail: "legal.counsel@siemens.com",
    reason: "",
  });
  const [escalationStatus, setEscalationStatus] = useState<Record<string, string>>({});
  const [escalationSubmitting, setEscalationSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef(`chat-${Date.now()}`);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const shared = params.get("answer");
      if (!shared) return;
      try {
        const parsed = decodeSharePayload<QuestionAnswer>(shared);
        setMessages([
          {
            id: "shared",
            role: "assistant",
            content: parsed.answer,
            timestamp: "Shared",
            clause_ref: parsed.clause_ref,
            position_used: parsed.position_used,
            escalation_required: parsed.escalation_required,
            next_action: parsed.next_action,
          },
        ]);
      } catch {
        // Ignore malformed shared links.
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const priorMessages = messages;
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/backend/question", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          q: userMessage.content,
          history: priorMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const answer = (await response.json()) as QuestionAnswer;
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: answer.answer,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        clause_ref: answer.clause_ref,
        position_used: answer.position_used,
        escalation_required: answer.escalation_required,
        next_action: answer.next_action,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: err instanceof Error ? err.message : String(err),
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        escalation_required: true,
        next_action: "Ask Legal Counsel before relying on this answer.",
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setLoading(false);
    }
  };

  const formatAnswer = (message: Message) =>
    [
      message.content,
      message.clause_ref ? `Clause: ${message.clause_ref}` : null,
      message.position_used ? `Position: ${message.position_used}` : null,
      `Escalation: ${message.escalation_required ? "required" : "not required"}`,
      message.next_action ? `Next action: ${message.next_action}` : null,
    ]
      .filter(Boolean)
      .join("\n");

  const copyAnswer = async (message: Message) => {
    await navigator.clipboard.writeText(formatAnswer(message));
  };

  const shareAnswer = async (message: Message) => {
    const payload = encodeSharePayload({
      answer: message.content,
      clause_ref: message.clause_ref ?? "",
      position_used: message.position_used ?? "",
      escalation_required: Boolean(message.escalation_required),
      next_action: message.next_action ?? "",
    });
    const url = `${window.location.origin}/share?answer=${encodeURIComponent(payload)}`;
    await navigator.clipboard.writeText(url);
  };

  const questionFor = (message: Message) => {
    const answerIndex = messages.findIndex((item) => item.id === message.id);
    if (answerIndex <= 0) return "";
    for (let index = answerIndex - 1; index >= 0; index -= 1) {
      if (messages[index].role === "user") return messages[index].content;
    }
    return "";
  };

  const submitEscalation = async (message: Message) => {
    setEscalationSubmitting(true);
    setEscalationStatus((prev) => ({ ...prev, [message.id]: "Creating review item..." }));
    try {
      const response = await fetch("/api/backend/escalations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          created_by: {
            user_id: "local-business-user",
            display_name: "Business User",
            email: "business.user@siemens.com",
            role: "business_user",
          },
          created_from: {
            source: "chat",
            session_id: sessionIdRef.current,
            message_id: message.id,
          },
          lawyer: {
            user_id: escalationForm.lawyerEmail || "local-lawyer",
            display_name: escalationForm.lawyerName,
            email: escalationForm.lawyerEmail,
          },
          question: questionFor(message) || "Shared chat answer",
          answer: message.content,
          clause_ref: message.clause_ref ?? "Unknown clause",
          position_used: message.position_used ?? "preferred",
          escalation_reason: escalationForm.reason,
          next_action: message.next_action ?? "Review escalation before responding.",
        }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const result = (await response.json()) as {
        notification_result?: { status?: string; message?: string };
      };
      const notification = result.notification_result?.status ?? "queued";
      const note =
        notification === "failed"
          ? "Queued for review; notification failed."
          : `Queued for review; notification ${notification}.`;
      setEscalationStatus((prev) => ({ ...prev, [message.id]: note }));
      setActiveEscalationId(null);
      setEscalationForm((prev) => ({ ...prev, reason: "" }));
    } catch (err) {
      setEscalationStatus((prev) => ({
        ...prev,
        [message.id]: err instanceof Error ? err.message : String(err),
      }));
    } finally {
      setEscalationSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Livebook Chat</h2>
          <p className="text-sm text-slate-500">
            Ask about contract rules, clauses, and playbook positions
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-siemens-pale text-siemens-dark text-sm font-medium">
          <i className="ri-checkbox-circle-fill"></i>
          AI Online
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-siemens-pale flex items-center justify-center mb-4">
              <i className="ri-message-3-line text-3xl text-siemens"></i>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              Ask Livebook about contract rules...
            </h3>
            <p className="text-slate-500 max-w-md">
              I can help you find playbook rules, suggest contract language, and
              guide you through our legal positions.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-4 ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {message.role === "assistant" && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-siemens-pale flex items-center justify-center">
                <i className="ri-sparkling-line text-siemens text-sm"></i>
              </div>
            )}
            <div
              className={`max-w-2xl px-5 py-4 rounded-2xl text-sm leading-relaxed ${
                message.role === "user"
                  ? "bg-siemens text-white rounded-br-md"
                  : "bg-white border border-slate-200 text-slate-800 rounded-bl-md shadow-sm"
              }`}
            >
              {message.role === "assistant" && message.escalation_required && (
                <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                  <i className="ri-alarm-warning-line mr-2"></i>
                  Escalation required
                </div>
              )}
              <div className="whitespace-pre-wrap">
                {message.content.split("**").map((part, i) =>
                  i % 2 === 1 ? (
                    <strong key={i} className="font-semibold">
                      {part}
                    </strong>
                  ) : (
                    part
                  )
                )}
              </div>
              {message.role === "assistant" && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {message.clause_ref && (
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">
                      {message.clause_ref}
                    </span>
                  )}
                  {message.position_used && (
                    <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2 py-1 text-xs font-semibold text-cyan-700">
                      {message.position_used}
                    </span>
                  )}
                  {message.next_action && (
                    <p className="w-full rounded-lg bg-siemens-pale px-3 py-2 text-xs font-semibold text-siemens-dark">
                      {message.next_action}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => copyAnswer(message)}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-500"
                  >
                    <i className="ri-file-copy-line mr-1"></i>
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => shareAnswer(message)}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-500"
                  >
                    <i className="ri-share-line mr-1"></i>
                    Share
                  </button>
                  {message.clause_ref && (
                    <button
                      type="button"
                      onClick={() => openPlaybookClause(message.clause_ref ?? "")}
                      className="rounded-lg border border-siemens/30 bg-siemens-pale px-2 py-1 text-xs font-semibold text-siemens-dark"
                    >
                      <i className="ri-book-open-line mr-1"></i>
                      Open clause
                    </button>
                  )}
                  {message.escalation_required && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEscalationId((current) =>
                          current === message.id ? null : message.id
                        )
                      }
                      className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs font-semibold text-red-700"
                    >
                      <i className="ri-user-shared-line mr-1"></i>
                      Escalate
                    </button>
                  )}
                </div>
              )}
              {message.role === "assistant" &&
                message.escalation_required &&
                activeEscalationId === message.id && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void submitEscalation(message);
                    }}
                    className="mt-3 rounded-lg border border-red-100 bg-red-50/70 p-3"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-red-900">
                        Lawyer
                        <input
                          value={escalationForm.lawyerName}
                          onChange={(event) =>
                            setEscalationForm((prev) => ({
                              ...prev,
                              lawyerName: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-red-100 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-red-400"
                        />
                      </label>
                      <label className="text-xs font-semibold text-red-900">
                        Email
                        <input
                          type="email"
                          value={escalationForm.lawyerEmail}
                          onChange={(event) =>
                            setEscalationForm((prev) => ({
                              ...prev,
                              lawyerEmail: event.target.value,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-red-100 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-red-400"
                        />
                      </label>
                    </div>
                    <label className="mt-2 block text-xs font-semibold text-red-900">
                      Reason
                      <textarea
                        value={escalationForm.reason}
                        onChange={(event) =>
                          setEscalationForm((prev) => ({
                            ...prev,
                            reason: event.target.value,
                          }))
                        }
                        className="mt-1 h-20 w-full rounded-lg border border-red-100 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-red-400"
                        placeholder="Counterparty asks for a red-line position"
                      />
                    </label>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={escalationSubmitting}
                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Notify lawyer
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveEscalationId(null)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              {message.role === "assistant" && escalationStatus[message.id] && (
                <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                  {escalationStatus[message.id]}
                </p>
              )}
              <div
                className={`text-xs mt-2 ${
                  message.role === "user"
                    ? "text-siemens-pale"
                    : "text-slate-400"
                }`}
              >
                {message.timestamp}
              </div>
            </div>
            {message.role === "user" && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                <i className="ri-user-line text-slate-600 text-sm"></i>
              </div>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-slate-200 p-4 flex-shrink-0">
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto flex items-end gap-3"
        >
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about liability limits, indemnification, termination clauses..."
              className="w-full px-5 py-3.5 pr-12 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens transition-all"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-siemens transition-colors"
            >
              <i className="ri-attachment-2 text-lg"></i>
            </button>
          </div>
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="flex-shrink-0 w-12 h-12 rounded-xl bg-siemens text-white flex items-center justify-center hover:bg-siemens-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <i className={`${loading ? "ri-loader-4-line animate-spin" : "ri-send-plane-fill"} text-lg`}></i>
          </button>
        </form>
        <p className="text-center text-xs text-slate-400 mt-3">
          Livebook may produce inaccurate information. Always verify critical
          legal decisions with Legal Counsel.
        </p>
      </div>
    </div>
  );
}
