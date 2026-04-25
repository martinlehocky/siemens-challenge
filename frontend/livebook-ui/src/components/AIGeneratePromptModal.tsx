"use client";

import { useState } from "react";

type GeneratedRule = Record<string, unknown>;

interface AIGeneratePromptModalProps {
  open: boolean;
  onClose: () => void;
  onGenerated: (rule: GeneratedRule) => void;
  defaultPrompt?: string;
  clauseId: string;
  currentRule?: GeneratedRule;
}

export default function AIGeneratePromptModal({
  open,
  onClose,
  onGenerated,
  defaultPrompt = "",
  clauseId,
  currentRule,
}: AIGeneratePromptModalProps) {
  const [prompt, setPrompt] = useState(defaultPrompt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/playbook/generate-rule-custom", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          clause_id: clauseId,
          current_rule: currentRule || undefined,
        }),
      });

      const data = (await res.json()) as GeneratedRule & { error?: string };

      if (!res.ok) {
        setError(data.error || `Failed to generate rule (${res.status})`);
        return;
      }

      onGenerated(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose}></div>

      {/* Modal */}
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            <i className="ri-sparkling-line text-siemens mr-2"></i>
            Generate Rule with AI
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Describe what you want the rule to cover
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Create a rule about AI model training data rights. The vendor should retain ownership but grant us a perpetual license. Escalate if they ask for unlimited derivative works."
              rows={5}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-siemens/20 focus:border-siemens resize-none"
            />
            <p className="text-xs text-slate-400 mt-1">
              The AI will read the entire current playbook for style reference.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              <i className="ri-error-warning-line mr-1.5"></i>
              {error}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || loading}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-siemens text-white text-sm font-medium hover:bg-siemens-dark transition-colors disabled:opacity-50"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <i className="ri-sparkling-line"></i>
            )}
            Generate
          </button>
        </div>
      </div>
    </div>
  );
}
