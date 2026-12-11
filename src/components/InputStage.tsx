"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Loader2,
} from "lucide-react";
import { preprocessInput } from "../lib/pipeline/stage0";
import { SAMPLE_REQUESTS } from "../lib/samples";
import type { ContextConfig } from "../lib/schema";

interface InputStageProps {
  onSubmit: (text: string, context: ContextConfig) => Promise<void>;
  isLoading: boolean;
  progressLabel: string | null;
  error: string | null;
}

export function InputStage({
  onSubmit,
  isLoading,
  progressLabel,
  error,
}: InputStageProps) {
  const [text, setText] = useState("");
  const [role, setRole] = useState<ContextConfig["role"]>("freelancer");
  const [projectType, setProjectType] = useState("general");
  const [showPrivacyPreview, setShowPrivacyPreview] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  const livePreview = useMemo(() => {
    if (text.trim().length < 5) return null;
    return preprocessInput(text, "request").privacy;
  }, [text]);

  const charCount = text.length;
  const trimmedLen = text.trim().length;
  const overSoftCap = charCount > 6000;
  const overHardCap = charCount > 10000;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100_000) {
      setLocalError("Please choose a .txt or .eml file under 100KB.");
      return;
    }
    const content = await file.text();
    // Strip basic quoted email history lines starting with >
    const cleaned = content
      .split("\n")
      .filter((line) => !line.trim().startsWith(">"))
      .join("\n")
      .slice(0, 10000);
    setText(cleaned);
    setLocalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (trimmedLen < 15) {
      setLocalError("Please paste at least 15 characters from the client request.");
      return;
    }
    if (overHardCap) {
      setLocalError("Request exceeds the 10,000-character limit.");
      return;
    }
    await onSubmit(text, { role, projectType });
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-white px-3 py-1 text-xs font-medium text-[#1E3A5F] shadow-2xs">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          The only brief tool that cannot make things up
        </p>
        <h1
          className="mt-3 text-3xl font-semibold tracking-tight text-[#14181F] sm:text-4xl"
          style={{ fontFamily: '"Iowan Old Style", "Palatino Linotype", Georgia, serif' }}
        >
          Turn a messy client message into a quote-verified brief.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A5260]">
          Paste a WhatsApp thread, email, or call note. Every Confirmed item cites
          an exact verbatim quote; anything unstated becomes{" "}
          <strong className="font-semibold text-[#14181F]">To be confirmed</strong>.
        </p>
      </div>

      {/* Realistic Sample Bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#5C6473]">Try a sample:</span>
        {SAMPLE_REQUESTS.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => {
              setText(sample.text);
              setLocalError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-white px-3 py-1 text-xs font-medium text-[#14181F] transition-colors hover:border-[#1E3A5F] hover:bg-[var(--bg-subtle)]"
          >
            <span>{sample.label}</span>
            <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] text-[#5C6473]">
              {sample.tag}
            </span>
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border-strong)] bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="client-request-input"
            className="text-xs font-semibold tracking-wide text-[#14181F] uppercase"
          >
            Client Request
          </label>
          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-2.5 py-1 text-[11px] font-medium text-[#4A5260] hover:text-[#14181F]">
              <Upload className="h-3 w-3" aria-hidden="true" />
              Drop .txt / .eml
              <input
                type="file"
                accept=".txt,.eml,text/plain"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            <span
              className={`font-mono text-xs ${
                overHardCap
                  ? "font-bold text-rose-700"
                  : overSoftCap
                    ? "text-amber-700"
                    : "text-[#5C6473]"
              }`}
            >
              {charCount.toLocaleString()} / 10,000 chars
            </span>
          </div>
        </div>

        <textarea
          id="client-request-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLocalError(null);
          }}
          rows={7}
          placeholder='Paste a client message here — e.g. "Build a modern website quickly."'
          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 text-sm leading-relaxed text-[#14181F] placeholder:text-[#6E7684] focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
        />

        {overSoftCap && !overHardCap && (
          <p className="mt-1.5 text-xs text-amber-800">
            Heads up: long request (&gt;6,000 chars). Pipeline remains fast, max
            limit is 10,000 chars.
          </p>
        )}

        {/* Privacy Shield Live Preview */}
        {livePreview && (
          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14181F]">
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>
                  Privacy Shield Preview ({livePreview.maskedCount} PII item
                  {livePreview.maskedCount === 1 ? "" : "s"} masked before AI)
                </span>
                {livePreview.language === "hinglish" && (
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-900">
                    Hinglish detected
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacyPreview((s) => !s)}
                className="text-[11px] font-medium text-[#1E3A5F] hover:underline"
              >
                {showPrivacyPreview ? "Hide preview" : "Show preview"}
              </button>
            </div>

            {livePreview.injectionFlagged && (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
                <span>
                  Injection Guard flagged override text (
                  {livePreview.injectionMatches.join(", ")})—will be quarantined as
                  inert data.
                </span>
              </div>
            )}

            {showPrivacyPreview && (
              <pre className="mt-2 max-h-28 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-white p-2.5 font-mono text-[11px] whitespace-pre-wrap text-[#4A5260]">
                {livePreview.maskedText}
              </pre>
            )}
          </div>
        )}

        {/* Optional Context Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-medium text-[#5C6473]">
              Question tone context (never adds facts):
            </span>
            <select
              aria-label="Your role"
              value={role}
              onChange={(e) => setRole(e.target.value as ContextConfig["role"])}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-medium text-[#14181F]"
            >
              <option value="freelancer">Solo Freelancer</option>
              <option value="small-team">Small Studio / Team</option>
            </select>
            <select
              aria-label="Project type hint"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-medium text-[#14181F]"
            >
              <option value="general">General Project</option>
              <option value="website">Marketing Website</option>
              <option value="webapp">Web / Mobile App</option>
              <option value="brand">Brand & Design</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading || overHardCap}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14181F] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{progressLabel ?? "Running pipeline..."}</span>
              </>
            ) : (
              <>
                <span>Review request</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {(localError || error) && (
          <p className="mt-3 text-xs font-medium text-rose-700" role="alert">
            {localError ?? error}
          </p>
        )}
      </form>
    </section>
  );
}
