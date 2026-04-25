"use client";

import { useRef, useEffect, useState } from "react";
import { useChat } from "../app/context/ChatContext";
import { useAuth } from "../app/context/AuthContext";
import type { AssessmentData } from "../app/context/ChatContext";

function AssessmentBadge({ value }: { value: string }) {
  const lower = value.toLowerCase();
  if (lower === "yes") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold uppercase tracking-wide border border-green-200">
        <span className="w-2 h-2 rounded-full bg-green-500"></span>
        Yes
      </span>
    );
  }
  if (lower === "no") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wide border border-red-200">
        <span className="w-2 h-2 rounded-full bg-red-500"></span>
        No
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-bold uppercase tracking-wide border border-amber-200">
      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
      {value.toUpperCase()}
    </span>
  );
}

function AssessmentCard({ data }: { data: AssessmentData }) {
  const [refOpen, setRefOpen] = useState(false);

  return (
    <div className="space-y-3">
      {/* Assessment Badge */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          Assessment
        </span>
        <AssessmentBadge value={data.applicable} />
      </div>

      {/* Description */}
      {data.description && (
        <p className="text-sm text-slate-800 leading-relaxed">
          {data.description}
        </p>
      )}

      {/* Collapsible Reference */}
      {data.reference && (
        <div className="rounded-lg border border-slate-200 overflow-hidden">
          <button
            onClick={() => setRefOpen(!refOpen)}
            className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <i className="ri-book-open-line"></i>
              Reference from Playbook
            </span>
            <i
              className={`ri-arrow-down-s-line text-slate-400 transition-transform ${
                refOpen ? "rotate-180" : ""
              }`}
            ></i>
          </button>
          {refOpen && (
            <div className="px-3 py-3 bg-white">
              <p className="text-sm text-slate-700 leading-relaxed italic border-l-2 border-siemens pl-3">
                &ldquo;{data.reference}&rdquo;
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EscalationBanner({
  onEscalate,
  onDismiss,
}: {
  onEscalate: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
      <div className="flex items-start gap-2">
        <i className="ri-error-warning-line text-amber-600 mt-0.5"></i>
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-800">
            This response mentions a red line or escalation trigger.
          </p>
          <p className="text-xs text-amber-600 mt-0.5">
            Consider sending to Legal Counsel for review.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onEscalate}
            className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 transition-colors"
          >
            Escalate to Legal
          </button>
          <button
            onClick={onDismiss}
            className="text-xs text-amber-600 hover:text-amber-800 underline"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}

function MessageActions({
  onEscalate,
}: {
  onEscalate: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
      >
        <i className="ri-more-line text-sm"></i>
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg border border-slate-200 shadow-lg z-20 py-1">
            <button
              onClick={() => {
                setOpen(false);
                onEscalate();
              }}
              className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
            >
              <i className="ri-arrow-up-line text-amber-500"></i>
              Escalate to Legal
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function MessageContent({ message }: { message: { content: string; assessment?: AssessmentData } }) {
  if (message.assessment) {
    return <AssessmentCard data={message.assessment} />;
  }

  return (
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
  );
}

export default function ChatbotDashboard() {
  const { messages, input, setInput, isLoading, sendMessage, lastEscalationSuggestion, clearEscalationSuggestion } = useChat();
  const { addEscalation } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const question = input.trim();
    setInput("");
    sendMessage(question);
  };

  const handleEscalate = (question: string, aiResponse: string, relatedClauseId?: string) => {
    addEscalation({ question, aiResponse, status: "pending", relatedClauseId });
    clearEscalationSuggestion();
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

        {messages.map((message, index) => {
          const isLastAssistant =
            message.role === "assistant" &&
            index === messages.length - 1 &&
            lastEscalationSuggestion !== null;

          return (
            <div key={message.id} className="space-y-1">
              <div
                className={`flex gap-4 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-siemens-pale flex items-center justify-center">
                    <i className="ri-sparkling-line text-siemens text-sm"></i>
                  </div>
                )}
                <div className="flex flex-col gap-1 max-w-2xl">
                  <div
                    className={`group relative px-5 py-4 rounded-2xl text-sm leading-relaxed ${
                      message.role === "user"
                        ? "bg-siemens text-white rounded-br-md"
                        : "bg-white border border-slate-200 text-slate-800 rounded-bl-md shadow-sm"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MessageActions
                          onEscalate={() =>
                            handleEscalate(
                              messages[index - 1]?.content || "",
                              message.content || `${message.assessment?.applicable}: ${message.assessment?.description}`,
                              undefined
                            )
                          }
                        />
                      </div>
                    )}
                    <MessageContent message={message} />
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

                  {/* Auto-suggestion banner for last assistant message */}
                  {isLastAssistant && lastEscalationSuggestion && (
                    <EscalationBanner
                      onEscalate={() =>
                        handleEscalate(
                          lastEscalationSuggestion.question,
                          lastEscalationSuggestion.aiResponse,
                          lastEscalationSuggestion.relatedClauseId
                        )
                      }
                      onDismiss={clearEscalationSuggestion}
                    />
                  )}
                </div>
                {message.role === "user" && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                    <i className="ri-user-line text-slate-600 text-sm"></i>
                  </div>
                )}
              </div>
            </div>
          );
        })}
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
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 w-12 h-12 rounded-xl bg-siemens text-white flex items-center justify-center hover:bg-siemens-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <i className="ri-send-plane-fill text-lg"></i>
            )}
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
