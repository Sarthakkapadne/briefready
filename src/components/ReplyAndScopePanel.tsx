"use client";

import { useState } from "react";
import { GitCommitHorizontal, ShieldAlert, Send, CheckCircle2, AlertTriangle } from "lucide-react";
import type { ScopeCheckResult, Session } from "../lib/schema";

interface ReplyAndScopePanelProps {
  session: Session;
  onSubmitReply: (replyText: string) => Promise<void>;
  isSubmittingReply: boolean;
}

export function ReplyAndScopePanel({
  session,
  onSubmitReply,
  isSubmittingReply,
}: ReplyAndScopePanelProps) {
  const [replyText, setReplyText] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);

  const [laterMessage, setLaterMessage] = useState("");
  const [scopeResult, setScopeResult] = useState<ScopeCheckResult | null>(null);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [isCheckingScope, setIsCheckingScope] = useState(false);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyError(null);
    if (replyText.trim().length < 5) {
      setReplyError("Please paste at least 5 characters of the client's reply.");
      return;
    }
    try {
      await onSubmitReply(replyText);
      setReplyText("");
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Failed to apply reply.");
    }
  };

  const handleScopeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setScopeError(null);
    if (laterMessage.trim().length < 5) {
      setScopeError("Paste at least 5 characters of the later client message.");
      return;
    }
    setIsCheckingScope(true);
    try {
      const res = await fetch("/api/scope-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session, laterMessage }),
      });
      const json = (await res.json()) as { result?: ScopeCheckResult; error?: string };
      if (!res.ok || !json.result) {
        throw new Error(json.error ?? "Scope check failed.");
      }
      setScopeResult(json.result);
    } catch (err) {
      setScopeError(err instanceof Error ? err.message : "Scope check failed.");
    } finally {
      setIsCheckingScope(false);
    }
  };

  const latest = session.versions[session.versions.length - 1];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Improvement 2: Reply Loop */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCommitHorizontal className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#14181F]">
              Reply Loop (Update Brief to v{latest.n + 1})
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setReplyText(
                "Need 5 pages (Home, About, Services, Blog, Contact). Deadline is May 15. Budget is $2,500. I will provide all copy and logo."
              )
            }
            className="rounded border border-[var(--border-strong)] bg-[var(--bg-paper)] px-2 py-1 text-[11px] font-medium text-[#14181F] hover:bg-[var(--bg-subtle)]"
          >
            Load sample reply
          </button>
        </div>
        <p className="mb-3 text-xs text-[#5C6473]">
          Paste your client&apos;s answers. BriefReady verifies every quote against
          the reply, promotes resolved items from Missing/Unclear to Confirmed, and
          generates a v{latest.n} → v{latest.n + 1} diff.
        </p>

        <form onSubmit={handleReplySubmit} className="space-y-3">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={6}
            placeholder="Paste the client's email or WhatsApp reply here..."
            aria-label="Client reply text"
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-paper)] p-3 text-sm text-[#14181F] placeholder:text-[#6E7684] focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
          />
          {replyError && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {replyError}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmittingReply}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14181F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {isSubmittingReply
              ? "Verifying reply & building v2..."
              : `Run Reply Loop → v${latest.n + 1}`}
          </button>
        </form>
      </section>

      {/* Stretch U13: Scope-Creep Tripwire */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#14181F]">
              Scope-Creep Tripwire
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setLaterMessage(
                "Also can you add a full mobile app in React Native and Stripe subscription billing?"
              )
            }
            className="rounded border border-[var(--border-strong)] bg-[var(--bg-paper)] px-2 py-1 text-[11px] font-medium text-[#14181F] hover:bg-[var(--bg-subtle)]"
          >
            Load creep example
          </button>
        </div>
        <p className="mb-3 text-xs text-[#5C6473]">
          Paste any later client message to compare it against Brief v{latest.n}.
          Flags whether it is In Scope, Out of Scope, or Needs Confirmation.
        </p>

        <form onSubmit={handleScopeCheck} className="space-y-3">
          <textarea
            value={laterMessage}
            onChange={(e) => setLaterMessage(e.target.value)}
            rows={4}
            placeholder="Paste a new mid-project client message..."
            aria-label="Later client message for scope check"
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-paper)] p-3 text-sm text-[#14181F] placeholder:text-[#6E7684] focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
          />
          {scopeError && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {scopeError}
            </p>
          )}
          <button
            type="submit"
            disabled={isCheckingScope}
            className="inline-flex items-center gap-2 rounded-lg border border-[#14181F] bg-white px-4 py-2 text-xs font-semibold text-[#14181F] transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-60"
          >
            {isCheckingScope ? "Checking scope..." : "Check against Brief"}
          </button>
        </form>

        {scopeResult && (
          <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 text-xs">
            <div className="flex items-center gap-2">
              {scopeResult.verdict === "in_scope" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-rose-700" />
              )}
              <span className="font-bold uppercase">
                {scopeResult.verdict.replace(/_/g, " ")}
              </span>
            </div>
            <p className="mt-1.5 text-[#333A45]">{scopeResult.reason}</p>
            <div className="mt-2.5 rounded border border-[var(--border-hairline)] bg-white p-2.5">
              <span className="block text-[10px] font-semibold text-[#5C6473] uppercase">
                Suggested Client Reply
              </span>
              <p className="mt-1 text-[#14181F]">{scopeResult.suggestedReply}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
