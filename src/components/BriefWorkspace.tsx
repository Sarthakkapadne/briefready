"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Gauge,
  GitCompare,
  MessageSquare,
  Reply,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { SessionSchema, type ContextConfig, type Item, type Session, type VersionSnapshot } from "../lib/schema";
import { AppHeader } from "./AppHeader";
import { BriefEditorPanel } from "./BriefEditorPanel";
import { HighlightedSourcePane } from "./HighlightedSourcePane";
import { InputStage } from "./InputStage";
import { QuestionsStudioPanel } from "./QuestionsStudioPanel";
import { ReplyAndScopePanel } from "./ReplyAndScopePanel";
import { ReviewPanel } from "./ReviewPanel";
import { VersionDiffPanel } from "./VersionDiffPanel";

type WorkspaceTab = "review" | "brief" | "questions" | "reply" | "versions";

const STORAGE_KEY = "briefready.session.v1";

export function BriefWorkspace() {
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("review");
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Restore local browser-only session safely
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = SessionSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        setSession(parsed.data);
        const latest = parsed.data.versions[parsed.data.versions.length - 1];
        setSelectedItem(latest.items[0] ?? null);
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [session]);

  const handleReviewSubmit = async (text: string, context: ContextConfig) => {
    setIsLoading(true);
    setError(null);
    setProgressLabel("Privacy Shield & Signal Scan...");

    try {
      const res = await fetch("/api/review?stream=1", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ text, context }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error ?? `Request failed (${res.status})`);
      }

      const contentType = res.headers.get("content-type") ?? "";
      let version: VersionSnapshot | null = null;

      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const blocks = buffer.split("\n\n");
          buffer = blocks.pop() ?? "";

          for (const block of blocks) {
            const lines = block.split("\n");
            let eventName = "message";
            let dataStr = "";
            for (const line of lines) {
              if (line.startsWith("event:")) eventName = line.slice(6).trim();
              if (line.startsWith("data:")) dataStr += line.slice(5).trim();
            }
            if (!dataStr) continue;
            const payload = JSON.parse(dataStr) as {
              label?: string;
              version?: VersionSnapshot;
              error?: string;
            };
            if (eventName === "progress" && payload.label) {
              setProgressLabel(payload.label);
            } else if (eventName === "result" && payload.version) {
              version = payload.version;
            } else if (eventName === "error") {
              throw new Error(payload.error ?? "Pipeline error.");
            }
          }
        }
      } else {
        const json = (await res.json()) as { version?: VersionSnapshot };
        version = json.version ?? null;
      }

      if (!version) {
        throw new Error("No brief result returned.");
      }

      const newSession: Session = {
        id: `sess-${Date.now()}`,
        context,
        versions: [version],
      };
      setSession(newSession);
      setSelectedItem(version.items[0] ?? null);
      setActiveTab("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to review request.");
    } finally {
      setIsLoading(false);
      setProgressLabel(null);
    }
  };

  const handleSubmitReply = async (replyText: string) => {
    if (!session) return;
    setIsSubmittingReply(true);
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session, replyText }),
      });
      const json = (await res.json()) as {
        version?: VersionSnapshot;
        error?: string;
      };
      if (!res.ok || !json.version) {
        throw new Error(json.error ?? "Failed to update brief.");
      }
      const nextSession: Session = {
        ...session,
        versions: [...session.versions, json.version],
      };
      setSession(nextSession);
      setSelectedItem(json.version.items.find((i) => i.source === "reply") ?? null);
      setActiveTab("versions");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleUpdateBriefLine = (lineId: string, newText: string) => {
    if (!session) return;
    setSession((prev) => {
      if (!prev) return prev;
      const versions = [...prev.versions];
      const latest = versions[versions.length - 1];
      versions[versions.length - 1] = {
        ...latest,
        brief: latest.brief.map((line) =>
          line.id === lineId
            ? {
                ...line,
                originalText: line.originalText ?? line.text,
                text: newText,
                userEdited: true,
              }
            : line
        ),
      };
      return { ...prev, versions };
    });
  };

  const handleRevertBriefLine = (lineId: string) => {
    if (!session) return;
    setSession((prev) => {
      if (!prev) return prev;
      const versions = [...prev.versions];
      const latest = versions[versions.length - 1];
      versions[versions.length - 1] = {
        ...latest,
        brief: latest.brief.map((line) =>
          line.id === lineId && line.userEdited
            ? {
                ...line,
                text: line.originalText ?? line.text,
                userEdited: false,
              }
            : line
        ),
      };
      return { ...prev, versions };
    });
  };

  const handleToggleChecklist = (chkId: string) => {
    if (!session) return;
    setSession((prev) => {
      if (!prev) return prev;
      const versions = [...prev.versions];
      const latest = versions[versions.length - 1];
      versions[versions.length - 1] = {
        ...latest,
        checklist: latest.checklist.map((chk) =>
          chk.id === chkId ? { ...chk, checked: !chk.checked } : chk
        ),
      };
      return { ...prev, versions };
    });
  };

  const latestVersion = session?.versions[session.versions.length - 1] ?? null;

  const handleJumpToSourceItem = (itemId: string) => {
    if (!latestVersion) return;
    const match = latestVersion.items.find((i) => i.id === itemId);
    if (match) {
      setSelectedItem(match);
      setActiveTab("review");
    }
  };

  const handleReset = () => {
    setSession(null);
    setSelectedItem(null);
    setActiveTab("review");
    setError(null);
  };

  if (!session || !latestVersion) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <main>
          <InputStage
            onSubmit={handleReviewSubmit}
            isLoading={isLoading}
            progressLabel={progressLabel}
            error={error}
          />
        </main>
      </div>
    );
  }

  const riskBadgeClass =
    latestVersion.readiness.reworkRisk === "Low"
      ? "border-emerald-300 bg-emerald-50 text-emerald-900"
      : latestVersion.readiness.reworkRisk === "Medium"
        ? "border-amber-300 bg-amber-50 text-amber-900"
        : "border-rose-300 bg-rose-50 text-rose-900";

  const tabs: {
    id: WorkspaceTab;
    label: string;
    Icon: typeof SearchCheck;
    badge?: string | number;
  }[] = [
    {
      id: "review",
      label: "1. Review & Evidence",
      Icon: SearchCheck,
      badge: latestVersion.items.length,
    },
    {
      id: "brief",
      label: "2. Brief",
      Icon: FileText,
    },
    {
      id: "questions",
      label: "3. Questions",
      Icon: MessageSquare,
      badge: latestVersion.questions.filter((q) => !q.resolved).length,
    },
    {
      id: "reply",
      label: "4. Reply Loop & Scope Guard",
      Icon: Reply,
    },
    {
      id: "versions",
      label: "5. Versions",
      Icon: GitCompare,
      badge: session.versions.length > 1 ? `v${latestVersion.n}` : undefined,
    },
  ];

  return (
    <div className="min-h-screen pb-16">
      <AppHeader
        versionNumber={latestVersion.n}
        onResetSession={handleReset}
      />

      <main className="mx-auto max-w-[1380px] px-4 pt-5 sm:px-6">
        {/* Human Oversight & Readiness Summary Strip */}
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#14181F]">
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              AI-assisted draft: review before sending
            </span>
            <span className="hidden text-[#C8C3B8] sm:inline">|</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#4A5260]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Quote validity: {Math.round(latestVersion.verifyReport.quoteValidityRate * 100)}%
              {" · "}
              {latestVersion.verifyReport.dropped} dropped,{" "}
              {latestVersion.verifyReport.downgraded} downgraded
            </span>
            <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[#5C6473]">
              {latestVersion.mode === "llm"
                ? "LLM + Code Firewall"
                : "Deterministic Offline Mode"}
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-2 text-xs"
            title={latestVersion.readiness.disclaimer}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3 py-1 font-medium text-[#14181F]">
              <Gauge className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
              Settled {latestVersion.readiness.settledCount}/14 (
              {latestVersion.readiness.weightedCoverage}%)
            </span>
            <span
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${riskBadgeClass}`}
            >
              Rework risk: {latestVersion.readiness.reworkRisk}
            </span>
          </div>
        </div>

        {/* 5-Step Flow Navigation Tabs */}
        <div
          role="tablist"
          aria-label="BriefReady workflow steps"
          className="no-print mb-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1.5"
        >
          {tabs.map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  active
                    ? "bg-white text-[#14181F] shadow-xs"
                    : "text-[#4A5260] hover:bg-white/60 hover:text-[#14181F]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
                {badge !== undefined && (
                  <span className="rounded-full bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[#14181F]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Step View */}
        {activeTab === "review" && (
          <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
            <HighlightedSourcePane
              version={latestVersion}
              selectedItem={selectedItem}
            />
            <ReviewPanel
              version={latestVersion}
              selectedItem={selectedItem}
              onSelectItem={setSelectedItem}
            />
          </div>
        )}

        {activeTab === "brief" && (
          <BriefEditorPanel
            version={latestVersion}
            onUpdateBriefLine={handleUpdateBriefLine}
            onRevertBriefLine={handleRevertBriefLine}
            onToggleChecklist={handleToggleChecklist}
            onJumpToSourceItem={handleJumpToSourceItem}
          />
        )}

        {activeTab === "questions" && (
          <QuestionsStudioPanel
            version={latestVersion}
            onJumpToSourceItem={handleJumpToSourceItem}
          />
        )}

        {activeTab === "reply" && (
          <ReplyAndScopePanel
            session={session}
            onSubmitReply={handleSubmitReply}
            isSubmittingReply={isSubmittingReply}
          />
        )}

        {activeTab === "versions" && <VersionDiffPanel session={session} />}
      </main>
    </div>
  );
}
