"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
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
    content: `According to **Playbook Rule 4.2 — Liability & Indemnification (EMEA)**, here is our position on liability caps for software license agreements:

**Standard Position**
Liability is capped at **100% of the annual license fees**.

**Fallback Position**
If the customer pushes back, we can agree to **200% of annual fees**, but only for gross negligence and willful misconduct.

**Red Line**
We never accept unlimited liability. Any request for uncapped liability must be escalated to Legal Counsel for approval.

Would you like me to generate contract language for the Standard Position?`,
    timestamp: "10:24 AM",
  },
];

export default function ChatbotDashboard() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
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

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    // Simulate AI response
    setTimeout(() => {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: `I've found the relevant playbook rule for your question. Let me know if you need the full contract clause or want to escalate this to Legal Counsel for a tailored review.`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }, 1200);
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
            disabled={!input.trim()}
            className="flex-shrink-0 w-12 h-12 rounded-xl bg-siemens text-white flex items-center justify-center hover:bg-siemens-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <i className="ri-send-plane-fill text-lg"></i>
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
