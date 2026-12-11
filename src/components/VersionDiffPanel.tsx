"use client";

import { ArrowRight, CheckCircle2, PlusCircle, AlertCircle } from "lucide-react";
import type { Session } from "../lib/schema";

interface VersionDiffPanelProps {
  session: Session;
}

export function VersionDiffPanel({ session }: VersionDiffPanelProps) {
  if (session.versions.length < 2) {
    return (
      <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-8 text-center text-sm text-[#5C6473]">
        Submit a client reply in the <strong>Reply Loop</strong> tab to generate
        Brief v2 and compare version diffs.
      </div>
    );
  }

  const vPrev = session.versions[session.versions.length - 2];
  const vCurr = session.versions[session.versions.length - 1];
  const diff = vCurr.diff;

  const resolvedPrevItems = vPrev.items.filter((i) =>
    diff?.resolvedItemIds.includes(i.id)
  );
  const addedCurrItems = vCurr.items.filter((i) =>
    diff?.addedItemIds.includes(i.id)
  );
  const stillOpenItems = vCurr.items.filter((i) =>
    diff?.stillOpenItemIds.includes(i.id)
  );

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#14181F]">
              Version Diff: v{vPrev.n} → v{vCurr.n}
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6473]">
              {diff?.summary ?? "Comparison between consecutive brief versions."}
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3.5 py-2 text-xs">
            <span>
              v{vPrev.n}: <strong>{vPrev.readiness.weightedCoverage}%</strong> (
              {vPrev.readiness.settledCount}/14)
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[#5C6473]" />
            <span className="text-emerald-900">
              v{vCurr.n}: <strong>{vCurr.readiness.weightedCoverage}%</strong> (
              {vCurr.readiness.settledCount}/14)
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-emerald-900">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase">
              Resolved ({resolvedPrevItems.length})
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {resolvedPrevItems.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-emerald-200 bg-white p-2.5"
              >
                <span className="font-mono text-[10px] text-[#5C6473]">
                  {item.id} · {item.category}
                </span>
                <p className="mt-0.5 text-[#4A5260] line-through">
                  {item.statement}
                </p>
              </li>
            ))}
            {resolvedPrevItems.length === 0 && (
              <li className="text-[#5C6473]">No items resolved in this update.</li>
            )}
          </ul>
        </div>

        <div className="rounded-xl border border-[#1E3A5F]/25 bg-slate-50/70 p-4">
          <div className="mb-3 flex items-center gap-2 text-[#1E3A5F]">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase">
              Added from Reply ({addedCurrItems.length})
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {addedCurrItems.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-white p-2.5"
              >
                <span className="font-mono text-[10px] text-[#5C6473]">
                  {item.id} · {item.category} ({item.status})
                </span>
                <p className="mt-0.5 font-medium text-[#14181F]">
                  {item.statement}
                </p>
                {item.quote && (
                  <p className="mt-1 font-mono text-[11px] text-[#4A5260]">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-amber-900">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            <h3 className="text-xs font-bold uppercase">
              Still Open ({stillOpenItems.length})
            </h3>
          </div>
          <ul className="space-y-2 text-xs">
            {stillOpenItems.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-amber-200 bg-white p-2.5"
              >
                <span className="font-mono text-[10px] text-[#5C6473]">
                  {item.id} · {item.category}
                </span>
                <p className="mt-0.5 text-[#14181F]">{item.statement}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
