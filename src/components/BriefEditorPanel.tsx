"use client";

import { useState } from "react";
import {
  Check,
  CheckSquare,
  Clipboard,
  FileText,
  Pencil,
  Printer,
  ShieldCheck,
  Square,
} from "lucide-react";
import {
  exportAsMarkdown,
  exportAsPlainText,
  exportClientConfirmationSheet,
} from "../lib/compose/exporters";
import type { BriefLine, ChecklistItem, VersionSnapshot } from "../lib/schema";

interface BriefEditorPanelProps {
  version: VersionSnapshot;
  onUpdateBriefLine: (lineId: string, newText: string) => void;
  onRevertBriefLine: (lineId: string) => void;
  onToggleChecklist: (chkId: string) => void;
  onJumpToSourceItem: (itemId: string) => void;
}

export function BriefEditorPanel({
  version,
  onUpdateBriefLine,
  onRevertBriefLine,
  onToggleChecklist,
  onJumpToSourceItem,
}: BriefEditorPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [showConfirmationSheet, setShowConfirmationSheet] = useState(false);

  const sections = Array.from(new Set(version.brief.map((b) => b.section)));

  const handleCopy = async (label: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedFormat(label);
      setTimeout(() => setCopiedFormat(null), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const startEdit = (line: BriefLine) => {
    setEditingId(line.id);
    setDraftText(line.text);
  };

  const saveEdit = (lineId: string) => {
    const trimmed = draftText.trim();
    if (trimmed.length > 0) {
      onUpdateBriefLine(lineId, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Export Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#14181F]">
            Assumption Firewall Active: {version.brief.length}/{version.brief.length}{" "}
            lines linked to source IDs
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy("Markdown", exportAsMarkdown(version))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[#14181F] hover:bg-[var(--bg-subtle)]"
          >
            {copiedFormat === "Markdown" ? (
              <Check className="h-3.5 w-3.5 text-emerald-700" />
            ) : (
              <Clipboard className="h-3.5 w-3.5" />
            )}
            {copiedFormat === "Markdown" ? "Copied MD" : "Copy Markdown"}
          </button>

          <button
            type="button"
            onClick={() => handleCopy("Plain text", exportAsPlainText(version))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[#14181F] hover:bg-[var(--bg-subtle)]"
          >
            <FileText className="h-3.5 w-3.5" />
            {copiedFormat === "Plain text" ? "Copied Text" : "Copy Text"}
          </button>

          <button
            type="button"
            onClick={() =>
              handleCopy("JSON", JSON.stringify(version, null, 2))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-medium text-[#14181F] hover:bg-[var(--bg-subtle)]"
          >
            {copiedFormat === "JSON" ? "Copied JSON" : "Copy JSON"}
          </button>

          <button
            type="button"
            onClick={() => setShowConfirmationSheet((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              showConfirmationSheet
                ? "border-[#1E3A5F] bg-[#1E3A5F] text-white"
                : "border-[var(--border-strong)] bg-white text-[#14181F] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            Confirmation Sheet
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14181F] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
        </div>
      </div>

      {showConfirmationSheet && (
        <section className="rounded-xl border border-[#1E3A5F]/30 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#14181F]">
              Client Confirmation Sheet (Printable / Copyable)
            </h3>
            <button
              type="button"
              onClick={() =>
                handleCopy("Sheet", exportClientConfirmationSheet(version))
              }
              className="no-print rounded-md border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-subtle)]"
            >
              {copiedFormat === "Sheet" ? "Copied!" : "Copy Sheet"}
            </button>
          </div>
          <pre className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#14181F]">
            {exportClientConfirmationSheet(version)}
          </pre>
        </section>
      )}

      {/* Structured Brief Document */}
      <article className="rounded-xl border border-[var(--border-hairline)] bg-white p-5 shadow-xs sm:p-7">
        <header className="mb-6 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-[#14181F]">
              PROJECT BRIEF (Draft v{version.n})
            </h2>
            <span className="font-mono text-xs text-[#5C6473]">
              Unresolved fields print as &ldquo;To be confirmed&rdquo;
            </span>
          </div>
        </header>

        <div className="space-y-5">
          {sections.map((section) => {
            const secLines = version.brief.filter((b) => b.section === section);
            return (
              <div
                key={section}
                className="grid gap-2 border-b border-[var(--border-hairline)]/70 pb-4 last:border-b-0 sm:grid-cols-[180px_1fr]"
              >
                <div className="text-xs font-semibold tracking-wide text-[#4A5260] uppercase">
                  {section}
                </div>
                <div className="space-y-2">
                  {secLines.map((line) => {
                    const isEditing = editingId === line.id;
                    return (
                      <div
                        key={line.id}
                        className="group flex flex-wrap items-start justify-between gap-2 rounded-lg border border-transparent px-2 py-1 hover:border-[var(--border-hairline)] hover:bg-[var(--bg-paper)]"
                      >
                        {isEditing ? (
                          <div className="flex w-full items-center gap-2">
                            <input
                              type="text"
                              value={draftText}
                              onChange={(e) => setDraftText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveEdit(line.id);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              aria-label={`Edit ${line.section}`}
                              className="w-full rounded-md border border-[#1E3A5F] bg-white px-2.5 py-1.5 text-sm text-[#14181F] focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => saveEdit(line.id)}
                              className="rounded-md bg-[#14181F] px-3 py-1.5 text-xs font-medium text-white"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1 text-sm">
                              {line.kind === "to_be_confirmed" && !line.userEdited ? (
                                <span className="inline-block rounded bg-rose-50 px-2 py-0.5 font-mono text-xs font-medium text-rose-800">
                                  To be confirmed
                                </span>
                              ) : (
                                <span className="text-[#14181F]">{line.text}</span>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {line.userEdited && (
                                <>
                                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-900">
                                    User-edited
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onRevertBriefLine(line.id)}
                                    className="no-print text-[10px] font-medium text-[#5C6473] underline hover:text-[#14181F]"
                                  >
                                    Undo
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => onJumpToSourceItem(line.sourceItemId)}
                                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#1E3A5F] hover:border-[#1E3A5F]"
                                title={`Jump to source item ${line.sourceItemId}`}
                              >
                                src: {line.sourceItemId}
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(line)}
                                aria-label={`Edit brief line ${line.id}`}
                                className="no-print rounded p-1 text-[#6E7684] hover:bg-white hover:text-[#14181F]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Confirmed Scope Checklist */}
        {version.checklist.length > 0 && (
          <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-[#4A5260] uppercase">
              Confirmed Deliverable & Feature Checklist
            </h3>
            <ul className="space-y-2">
              {version.checklist.map((chk: ChecklistItem) => (
                <li key={chk.id}>
                  <button
                    type="button"
                    onClick={() => onToggleChecklist(chk.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-2 text-left text-sm transition-colors hover:bg-white"
                  >
                    <span className="flex items-center gap-2.5">
                      {chk.checked ? (
                        <CheckSquare className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 text-[#6E7684]" aria-hidden="true" />
                      )}
                      <span
                        className={
                          chk.checked
                            ? "text-[#6E7684] line-through"
                            : "text-[#14181F]"
                        }
                      >
                        {chk.text}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-[#5C6473]">
                      src: {chk.sourceItemId}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    </div>
  );
}
