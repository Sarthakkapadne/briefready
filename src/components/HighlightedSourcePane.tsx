"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, ShieldAlert, Quote } from "lucide-react";
import type { Item, VersionSnapshot } from "../lib/schema";

interface HighlightedSourcePaneProps {
  version: VersionSnapshot;
  selectedItem: Item | null;
}

function renderHighlightedSegments(
  text: string,
  activeItem: Item | null,
  sourceType: "request" | "reply",
  markRef: React.RefObject<HTMLElement | null>
) {
  if (
    !activeItem ||
    activeItem.source !== sourceType ||
    !activeItem.offsets ||
    activeItem.offsets[1] <= activeItem.offsets[0] ||
    activeItem.offsets[1] > text.length
  ) {
    return <span>{text}</span>;
  }

  const [start, end] = activeItem.offsets;
  const before = text.slice(0, start);
  const match = text.slice(start, end);
  const after = text.slice(end);

  const highlightClass =
    activeItem.status === "confirmed"
      ? "bg-emerald-200/80 text-emerald-950 ring-2 ring-emerald-500/60"
      : "bg-amber-200/85 text-amber-950 ring-2 ring-amber-500/60";

  return (
    <>
      <span>{before}</span>
      <mark
        ref={markRef}
        aria-label={`Highlighted quote for ${activeItem.id}`}
        className={`rounded px-1 py-0.5 font-medium transition-all ${highlightClass}`}
      >
        {match}
      </mark>
      <span>{after}</span>
    </>
  );
}

export function HighlightedSourcePane({
  version,
  selectedItem,
}: HighlightedSourcePaneProps) {
  const [showMasked, setShowMasked] = useState(false);
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (selectedItem?.offsets && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [selectedItem]);

  return (
    <aside
      aria-label="Original client wording"
      className="flex flex-col rounded-xl border border-[var(--border-hairline)] bg-white shadow-xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
          <h2 className="text-xs font-semibold tracking-wide text-[#14181F] uppercase">
            Client Evidence Source
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowMasked((prev) => !prev)}
          disabled={version.privacy.maskedCount === 0}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-white px-2.5 py-1 text-[11px] font-medium text-[#14181F] transition-colors hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
          title="Toggle between original text and Privacy Shield masked text sent to AI"
        >
          {showMasked ? (
            <>
              <EyeOff className="h-3 w-3" aria-hidden="true" />
              Showing Masked ({version.privacy.maskedCount})
            </>
          ) : (
            <>
              <Eye className="h-3 w-3" aria-hidden="true" />
              Original ({version.privacy.maskedCount} PII masked)
            </>
          )}
        </button>
      </div>

      {version.privacy.injectionFlagged && (
        <div className="flex items-start gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
          <div>
            <span className="font-semibold">Injection Guard Active:</span> Override
            phrases ({version.privacy.injectionMatches.join(", ")}) were treated as
            untrusted data and blocked from auto-confirming facts.
          </div>
        </div>
      )}

      {version.privacy.nonRequestWarning && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
          {version.privacy.nonRequestWarning}
        </div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#5C6473]">
            <span>Primary Request ({version.spans.filter((s) => s.source === "request").length} spans)</span>
            {selectedItem && selectedItem.source === "request" && selectedItem.offsets && (
              <span className="font-mono text-[10px] text-[#1E3A5F]">
                offsets [{selectedItem.offsets[0]}:{selectedItem.offsets[1]}]
              </span>
            )}
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-[#14181F]">
            {showMasked
              ? version.privacy.maskedText
              : renderHighlightedSegments(
                  version.requestText,
                  selectedItem,
                  "request",
                  markRef
                )}
          </div>
        </div>

        {version.replyText && (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-emerald-900">
              <span>Client Reply (v{version.n})</span>
              {selectedItem && selectedItem.source === "reply" && selectedItem.offsets && (
                <span className="font-mono text-[10px]">
                  offsets [{selectedItem.offsets[0]}:{selectedItem.offsets[1]}]
                </span>
              )}
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-[#14181F]">
              {renderHighlightedSegments(
                version.replyText,
                selectedItem,
                "reply",
                markRef
              )}
            </div>
          </div>
        )}

        <p className="text-[11px] leading-relaxed text-[#5C6473]">
          Click any extracted requirement on the right to jump to its exact verbatim
          quote and inspect why it received its label.
        </p>
      </div>
    </aside>
  );
}
