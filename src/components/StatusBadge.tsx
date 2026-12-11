"use client";

import { CheckCircle2, AlertTriangle, HelpCircle } from "lucide-react";
import type { Status } from "../lib/schema";

const CONFIG: Record<
  Status,
  { label: string; classes: string; Icon: typeof CheckCircle2 }
> = {
  confirmed: {
    label: "Confirmed",
    classes: "border-emerald-300 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2,
  },
  unclear: {
    label: "Unclear",
    classes: "border-amber-300 bg-amber-50 text-amber-900",
    Icon: AlertTriangle,
  },
  missing: {
    label: "Missing",
    classes: "border-rose-300 bg-rose-50 text-rose-900",
    Icon: HelpCircle,
  },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, classes, Icon } = CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-tight ${classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
