"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, FileCheck2, FlaskConical, RotateCcw } from "lucide-react";

interface AppHeaderProps {
  versionNumber?: number;
  onResetSession?: () => void;
}

export function AppHeader({ versionNumber, onResetSession }: AppHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="no-print z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-paper)]/95 backdrop-blur-md md:sticky md:top-0">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14181F] text-[#FAF9F6] shadow-sm sm:h-9 sm:w-9">
              <ShieldCheck className="h-4 w-4 text-emerald-400 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-sm font-semibold tracking-tight text-[#14181F] sm:text-base">
                BriefReady
              </span>
              <span className="hidden text-[10px] font-medium tracking-wide text-[#5C6473] uppercase sm:block sm:text-[11px]">
                Assumption Firewall
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="ml-1 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 sm:ml-6"
          >
            <Link
              href="/"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 ${
                pathname === "/"
                  ? "bg-white text-[#14181F] shadow-xs"
                  : "text-[#4A5260] hover:text-[#14181F]"
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Workspace
            </Link>
            <Link
              href="/proof"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 ${
                pathname === "/proof"
                  ? "bg-white text-[#14181F] shadow-xs"
                  : "text-[#4A5260] hover:text-[#14181F]"
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Proof Mode
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-medium text-emerald-900 md:inline-flex"
            title="Zero database storage. PII is masked before LLM calls; session state stays in your browser."
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            Stateless · No DB · Browser-only
          </span>

          {versionNumber !== undefined && (
            <span className="rounded-full border border-[var(--border-strong)] bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#14181F]">
              v{versionNumber}
            </span>
          )}

          {onResetSession && (
            <button
              type="button"
              onClick={onResetSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-medium text-[#14181F] transition-colors hover:bg-[var(--bg-subtle)] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New request
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
