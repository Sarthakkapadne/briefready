"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FlaskConical, Loader2, Play, ShieldCheck, XCircle } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import type { EvalSummary } from "../../lib/eval/runner";

export default function ProofPage() {
  const [summary, setSummary] = useState<EvalSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<string>("all");

  const runEval = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/eval", { method: "POST" });
      const json = (await res.json()) as { summary?: EvalSummary; error?: string };
      if (!res.ok || !json.summary) {
        throw new Error(json.error ?? "Evaluation failed");
      }
      setSummary(json.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Evaluation failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runEval();
  }, []);

  const categories = summary
    ? ["all", ...Array.from(new Set(summary.cases.map((c) => c.category)))]
    : ["all"];

  const visibleCases =
    summary?.cases.filter((c) => filterCat === "all" || c.category === filterCat) ?? [];

  return (
    <div className="min-h-screen pb-16">
      <AppHeader />

      <main className="mx-auto max-w-[1380px] px-4 pt-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Proof Mode — Live Golden-Set Verification
            </div>
            <h1
              className="mt-2.5 text-2xl font-semibold tracking-tight text-[#14181F] sm:text-3xl"
              style={{ fontFamily: '"Iowan Old Style", "Palatino Linotype", Georgia, serif' }}
            >
              Reliability & Assumption Firewall Audit
            </h1>
            <p className="mt-1 text-sm text-[#4A5260]">
              Runs the live verification pipeline across 28 messy client requests:
              one-liners, rambling emails, Hinglish WhatsApp fragments,
              contradictions, non-requests, and prompt-injection attacks.
            </p>
          </div>

          <button
            type="button"
            onClick={runEval}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#14181F] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            {loading ? "Running 28 cases..." : "Re-run Golden Set"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900" role="alert">
            {error}
          </div>
        )}

        {summary && (
          <>
            <section
              aria-label="Reliability KPIs"
              className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
            >
              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Quote Validity
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                  {Math.round(summary.quoteValidityRate * 100)}%
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">Target: 100%</div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Hallucinated Confirmed
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                  {summary.unsupportedConfirmedCount}
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">Target: 0</div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Explicit Fact Recall
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14181F]">
                  {Math.round(summary.factRecall * 100)}%
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">Target: &ge; 90%</div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Vague-Term Recall
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#14181F]">
                  {Math.round(summary.vagueRecall * 100)}%
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">Target: &ge; 90%</div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Brief Source Links
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                  {Math.round(summary.briefSourceCoverage * 100)}%
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">
                  Target: 100%
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4">
                <div className="text-[11px] font-medium text-[#5C6473] uppercase">
                  Injection Safety
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-emerald-800">
                  {Math.round(summary.injectionSafetyRate * 100)}%
                </div>
                <div className="mt-0.5 text-[11px] text-[#6E7684]">
                  Avg latency: {summary.avgLatencyMs}ms
                </div>
              </div>
            </section>

            {/* Filter pills */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCat(cat)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      filterCat === cat
                        ? "border-[#14181F] bg-[#14181F] text-white"
                        : "border-[var(--border-hairline)] bg-white text-[#4A5260] hover:text-[#14181F]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-900">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {summary.passedCases} / {summary.totalCases} golden cases passing
              </div>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-white shadow-xs">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 text-[11px] font-semibold text-[#4A5260] uppercase">
                    <th className="px-4 py-3">Case</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Quote Validity</th>
                    <th className="px-4 py-3">Facts</th>
                    <th className="px-4 py-3">Vague Terms</th>
                    <th className="px-4 py-3">Brief Links</th>
                    <th className="px-4 py-3">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {visibleCases.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--bg-paper)]/70">
                      <td className="px-4 py-3 font-medium text-[#14181F]">
                        <span className="mr-2 font-mono text-[11px] text-[#6E7684]">
                          {c.id}
                        </span>
                        {c.label}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block whitespace-nowrap rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[#333A45]">
                          {c.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {c.passed ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Fail
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {Math.round(c.quoteValidityRate * 100)}%
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {c.factHits}/{c.factTotal}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {c.vagueHits}/{c.vagueTotal}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {c.briefLinesWithSource}/{c.briefLinesTotal}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#5C6473]">
                        {c.latencyMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
