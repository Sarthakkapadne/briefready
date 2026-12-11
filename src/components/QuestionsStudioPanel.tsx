"use client";

import { useState } from "react";
import { Check, Clipboard, MessageSquareQuote } from "lucide-react";
import { exportAsEmail, exportAsWhatsApp } from "../lib/compose/exporters";
import type { Question, QuestionPriority, VersionSnapshot } from "../lib/schema";

interface QuestionsStudioPanelProps {
  version: VersionSnapshot;
  onJumpToSourceItem: (itemId: string) => void;
}

const PRIORITY_STYLE: Record<QuestionPriority, string> = {
  blocking: "border-rose-300 bg-rose-50 text-rose-900",
  important: "border-amber-300 bg-amber-50 text-amber-900",
  nice: "border-slate-300 bg-slate-100 text-slate-800",
};

export function QuestionsStudioPanel({
  version,
  onJumpToSourceItem,
}: QuestionsStudioPanelProps) {
  const [tone, setTone] = useState<"whatsapp" | "email" | "formal">("whatsapp");
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    version.questions.filter((q) => !q.resolved).map((q) => q.id)
  );
  const [copied, setCopied] = useState(false);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const formattedMessage =
    tone === "whatsapp"
      ? exportAsWhatsApp(version.questions, selectedIds)
      : exportAsEmail(version.questions, selectedIds, tone);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
      <section className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#14181F]">
              Prioritized Client Questions ({version.questions.length})
            </h2>
            <p className="text-xs text-[#5C6473]">
              Every question is strictly linked to an Unclear or Missing item—no
              generic filler.
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Message tone"
            className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {(["whatsapp", "email", "formal"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tone === t}
                onClick={() => setTone(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-all ${
                  tone === t
                    ? "bg-white text-[#14181F] shadow-xs"
                    : "text-[#4A5260] hover:text-[#14181F]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <ul className="space-y-3">
          {version.questions.map((q: Question) => {
            const isChecked = selectedIds.includes(q.id);
            return (
              <li
                key={q.id}
                className={`rounded-lg border p-3.5 transition-colors ${
                  q.resolved
                    ? "border-emerald-200 bg-emerald-50/40 opacity-75"
                    : "border-[var(--border-hairline)] bg-[var(--bg-paper)]/60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isChecked && !q.resolved}
                    disabled={Boolean(q.resolved)}
                    onChange={() => toggleId(q.id)}
                    aria-label={`Include question ${q.id}`}
                    className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#14181F]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#5C6473]">
                        {q.id}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${PRIORITY_STYLE[q.priority]}`}
                      >
                        {q.priority}
                      </span>
                      {q.resolved && (
                        <span className="rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                          Answered in reply
                        </span>
                      )}
                      {q.linkedItemIds.map((itemId) => (
                        <button
                          key={itemId}
                          type="button"
                          onClick={() => onJumpToSourceItem(itemId)}
                          className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#1E3A5F] ring-1 ring-[var(--border-hairline)] hover:ring-[#1E3A5F]"
                        >
                          linked: {itemId}
                        </button>
                      ))}
                    </div>

                    <p
                      className={`mt-2 text-sm font-medium ${
                        q.resolved
                          ? "text-[#5C6473] line-through"
                          : "text-[#14181F]"
                      }`}
                    >
                      {q.tones[tone]}
                    </p>
                    <p className="mt-1 text-xs text-[#5C6473]">
                      Why: {q.reason}
                    </p>

                    {q.quickOptions && q.quickOptions.length > 0 && !q.resolved && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {q.quickOptions.map((opt, idx) => (
                          <span
                            key={idx}
                            className="rounded-md border border-[var(--border-hairline)] bg-white px-2 py-0.5 text-[11px] text-[#4A5260]"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Live Copy Preview */}
      <aside className="flex flex-col rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            <h3 className="text-xs font-semibold tracking-wide text-[#14181F] uppercase">
              Ready-to-Send Preview ({tone})
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14181F] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Clipboard className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied!" : "Copy Message"}
          </button>
        </div>

        <pre className="flex-1 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 font-sans text-xs leading-relaxed whitespace-pre-wrap text-[#14181F]">
          {formattedMessage}
        </pre>
      </aside>
    </div>
  );
}
