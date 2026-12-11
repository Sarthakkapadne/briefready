"use client";

import { useState } from "react";
import {
  AlertOctagon,
  Compass,
  Info,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Item, Status, VersionSnapshot } from "../lib/schema";
import { StatusBadge } from "./StatusBadge";

interface ReviewPanelProps {
  version: VersionSnapshot;
  selectedItem: Item | null;
  onSelectItem: (item: Item) => void;
}

export function ReviewPanel({
  version,
  selectedItem,
  onSelectItem,
}: ReviewPanelProps) {
  const [filter, setFilter] = useState<"all" | Status>("all");

  const counts = {
    all: version.items.length,
    confirmed: version.items.filter((i) => i.status === "confirmed").length,
    unclear: version.items.filter((i) => i.status === "unclear").length,
    missing: version.items.filter((i) => i.status === "missing").length,
  };

  const visibleItems =
    filter === "all"
      ? version.items
      : version.items.filter((i) => i.status === filter);

  return (
    <div className="space-y-6">
      {/* Quick Section Anchors for fast scanning */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-[#5C6473]">Jump to:</span>
        <a
          href="#evidence-items"
          className="rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-1 font-medium text-[#14181F] hover:border-[#1E3A5F]"
        >
          Items ({version.items.length})
        </a>
        {version.tensions.length > 0 && (
          <a
            href="#tension-radar"
            className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 font-medium text-rose-900 hover:border-rose-400"
          >
            Tensions ({version.tensions.length})
          </a>
        )}
        {version.readings.length > 0 && (
          <a
            href="#gap-simulator"
            className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 hover:border-amber-400"
          >
            Gap Simulator ({version.readings.length})
          </a>
        )}
        <a
          href="#decision-map"
          className="rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-1 font-medium text-[#14181F] hover:border-[#1E3A5F]"
        >
          Decision Map ({version.readiness.settledCount}/14)
        </a>
      </div>

      {/* Tension Radar (Improvement 1) */}
      {version.tensions.length > 0 && (
        <section
          id="tension-radar"
          aria-label="Tension Radar"
          className="rounded-xl border border-rose-300 bg-rose-50/70 p-4"
        >
          <div className="mb-2.5 flex items-center gap-2 text-rose-950">
            <AlertOctagon className="h-4 w-4 text-rose-700" aria-hidden="true" />
            <h3 className="text-xs font-bold tracking-wide uppercase">
              Tension Radar ({version.tensions.length} detected)
            </h3>
          </div>
          <div className="space-y-2.5">
            {version.tensions.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-rose-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-rose-950">{t.title}</span>
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 uppercase">
                    {t.severity}
                  </span>
                </div>
                <p className="mt-1 leading-relaxed text-[#4A5260]">
                  {t.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Extracted Items + Why-This-Label Explainer */}
      <section
        id="evidence-items"
        aria-label="Extracted evidence items"
        className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#14181F]">
              Evidence-Locked Extraction
            </h2>
            <p className="text-xs text-[#5C6473]">
              <strong>Confirmed</strong> means explicitly stated by the client—not
              verified feasible.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter extracted items by status"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
          >
            {(["all", "confirmed", "unclear", "missing"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={filter === tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-all ${
                  filter === tab
                    ? "bg-white text-[#14181F] shadow-xs"
                    : "text-[#4A5260] hover:text-[#14181F]"
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>
        </div>

        {/* Why-This-Label Active Inspector */}
        {selectedItem && (
          <div
            aria-live="polite"
            className="mb-4 rounded-lg border border-[#1E3A5F]/25 bg-slate-50/90 p-3.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                <span className="font-semibold text-[#14181F]">
                  Why-This-Label ({selectedItem.id})
                </span>
                <StatusBadge status={selectedItem.status} />
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#5C6473]">
                <span>origin: {selectedItem.origin}</span>
                <span>·</span>
                <span>source: {selectedItem.source}</span>
                {selectedItem.verified && (
                  <span className="inline-flex items-center gap-1 text-emerald-800">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    verifier passed
                  </span>
                )}
              </div>
            </div>
            <p className="mt-1.5 text-[#333A45]">{selectedItem.reason}</p>
            {selectedItem.quote && (
              <p className="mt-1.5 font-mono text-[11px] text-[#1E3A5F]">
                Cited phrase: &ldquo;{selectedItem.quote}&rdquo;
              </p>
            )}
          </div>
        )}

        <ul className="space-y-2.5">
          {visibleItems.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectItem(item)}
                  className={`w-full rounded-lg border p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                    isSelected
                      ? "border-[#1E3A5F] bg-slate-50/80 ring-1 ring-[#1E3A5F]/20"
                      : "border-[var(--border-hairline)] bg-[var(--bg-paper)]/50 hover:border-[var(--border-strong)] hover:bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#5C6473]">
                        {item.id}
                      </span>
                      <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[#333A45]">
                        {item.category}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <span className="font-mono text-[10px] text-[#6E7684]">
                      {item.source === "reply" ? "from reply" : "from request"}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium text-[#14181F]">
                    {item.statement}
                  </p>

                  {item.quote ? (
                    <p className="mt-1.5 border-l-2 border-[var(--border-strong)] pl-2.5 font-mono text-xs text-[#4A5260]">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs italic text-rose-800">
                      No quote found — flagged as Missing by Decision Map
                    </p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Expectation Gap Simulator (Improvement 1) */}
      {version.readings.length > 0 && (
        <section
          id="gap-simulator"
          aria-label="Expectation Gap Simulator"
          className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#14181F]">
                Expectation Gap Simulator
              </h3>
            </div>
            <span className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              Illustrative readings, not assumptions
            </span>
          </div>
          <p className="mb-3 text-xs text-[#5C6473]">
            Plausible interpretations for vague phrases are shown only to inform
            your client questions—they never enter the brief automatically.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {version.readings.map((reading) => (
              <div
                key={reading.id}
                className="rounded-lg border border-amber-200/80 bg-white p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-amber-900">
                    &ldquo;{reading.term}&rdquo;
                  </span>
                  <span className="text-[10px] font-medium text-[#6E7684]">
                    in &ldquo;{reading.quote}&rdquo;
                  </span>
                </div>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {reading.readings.map((opt, idx) => (
                    <li
                      key={idx}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-2.5 py-2"
                    >
                      <span className="block font-semibold text-[#14181F]">
                        Reading {idx + 1}: {opt.label}
                      </span>
                      <span className="mt-0.5 block text-[#4A5260]">
                        {opt.impact}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 14-Dimension Decision Map */}
      <section
        id="decision-map"
        aria-label="14-Dimension Decision Map"
        className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#14181F]">
              Decision Map (14 Project Dimensions)
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5C6473]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {version.readiness.settledCount}/14 Settled ·{" "}
              {version.readiness.weightedCoverage}% weighted coverage
            </span>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {version.dimensions.map((dim) => {
            const pillClass =
              dim.status === "settled"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : dim.status === "partial"
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-rose-200 bg-rose-50 text-rose-900";

            return (
              <div
                key={dim.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)]/60 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] text-[#6E7684]">
                    {String(dim.number).padStart(2, "0")}.{" "}
                  </span>
                  <span className="font-medium text-[#14181F]">{dim.name}</span>
                  {dim.weight === 2 && (
                    <span className="ml-1.5 rounded bg-slate-200/80 px-1 py-0.5 text-[9px] font-semibold text-slate-700 uppercase">
                      2x key
                    </span>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${pillClass}`}
                >
                  {dim.status}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
