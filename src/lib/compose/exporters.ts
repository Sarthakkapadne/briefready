import type { Question, VersionSnapshot } from "../schema";

export function exportAsMarkdown(version: VersionSnapshot): string {
  const lines: string[] = [];
  lines.push(`# PROJECT BRIEF (v${version.n})`);
  lines.push("");
  lines.push(`> AI-assisted draft: review before sending. Every confirmed line cites a verified client quote.`);
  lines.push("");
  lines.push("## Original Request");
  lines.push("```text");
  lines.push(version.requestText);
  lines.push("```");
  lines.push("");

  const sections = Array.from(new Set(version.brief.map((b) => b.section)));
  for (const section of sections) {
    lines.push(`## ${section}`);
    const secLines = version.brief.filter((b) => b.section === section);
    for (const b of secLines) {
      const tag = b.userEdited
        ? " [User-edited]"
        : b.kind === "confirmed"
          ? ` [src: ${b.sourceItemId}]`
          : "";
      lines.push(`- ${b.text}${tag}`);
    }
    lines.push("");
  }

  if (version.checklist.length > 0) {
    lines.push("## Confirmed Scope Checklist");
    for (const c of version.checklist) {
      const box = c.checked ? "[x]" : "[ ]";
      lines.push(`- ${box} ${c.text} [src: ${c.sourceItemId}]`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export function exportAsPlainText(version: VersionSnapshot): string {
  const lines: string[] = [];
  lines.push(`PROJECT BRIEF (v${version.n})`);
  lines.push("=".repeat(32));
  lines.push("");
  for (const b of version.brief) {
    const tag = b.userEdited ? " (User-edited)" : ` [${b.sourceItemId}]`;
    lines.push(`${b.section}: ${b.text}${tag}`);
  }
  if (version.checklist.length > 0) {
    lines.push("");
    lines.push("CHECKLIST:");
    for (const c of version.checklist) {
      lines.push(`- [${c.checked ? "x" : " "}] ${c.text}`);
    }
  }
  return lines.join("\n");
}

export function exportAsWhatsApp(
  questions: Question[],
  selectedIds?: string[]
): string {
  const active = questions.filter(
    (q) => !q.resolved && (!selectedIds || selectedIds.includes(q.id))
  );
  if (active.length === 0) {
    return "All key project questions have been confirmed!";
  }
  const lines = [
    "Hi! Thanks for sharing the details. Before I lock the scope and timeline, could you quickly confirm these points?",
    "",
  ];
  active.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.tones.whatsapp}`);
  });
  return lines.join("\n");
}

export function exportAsEmail(
  questions: Question[],
  selectedIds?: string[],
  tone: "email" | "formal" = "email"
): string {
  const active = questions.filter(
    (q) => !q.resolved && (!selectedIds || selectedIds.includes(q.id))
  );
  const lines = [
    "Subject: Quick confirmations before finalizing your project brief",
    "",
    "Hi,",
    "",
    "Thank you for sending over your project request. To avoid assumptions and give you an accurate plan, could you please confirm the items below?",
    "",
  ];
  active.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${tone === "formal" ? q.tones.formal : q.tones.email}`);
  });
  lines.push("");
  lines.push("Once confirmed, I will update the project brief right away.");
  lines.push("Best regards,");
  return lines.join("\n");
}

export function exportClientConfirmationSheet(version: VersionSnapshot): string {
  const lines: string[] = [];
  lines.push(`# Client Confirmation Sheet — Project Brief v${version.n}`);
  lines.push("");
  lines.push("Please review confirmed points and check off your answers to the open questions below.");
  lines.push("");
  lines.push("## 1. Confirmed Scope (from your message)");
  const confirmed = version.brief.filter((b) => b.kind === "confirmed");
  if (confirmed.length === 0) {
    lines.push("- No fully confirmed specifications yet.");
  } else {
    for (const c of confirmed) {
      lines.push(`- [x] **${c.section}:** ${c.text}`);
    }
  }
  lines.push("");
  lines.push("## 2. Please Confirm");
  for (const q of version.questions.filter((q) => !q.resolved)) {
    lines.push(`- [ ] **(${q.priority.toUpperCase()})** ${q.text}`);
    if (q.quickOptions?.length) {
      lines.push(`  Options: ${q.quickOptions.map((o) => `[ ] ${o}`).join("  ")}`);
    }
  }
  return lines.join("\n");
}
