import { z } from "zod";

export const StatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type Status = z.infer<typeof StatusSchema>;

export const CategorySchema = z.enum([
  "Goal",
  "Audience",
  "Deliverable",
  "Page/Screen",
  "Feature",
  "Content",
  "Design/Brand",
  "Platform/Tech",
  "Date/Deadline",
  "Budget",
  "Responsibility",
  "Constraint",
  "Revision/Process",
  "Acceptance/Done",
]);
export type Category = z.infer<typeof CategorySchema>;

export const ItemSourceSchema = z.enum(["request", "reply"]);
export type ItemSource = z.infer<typeof ItemSourceSchema>;

export const ItemOriginSchema = z.enum(["llm", "code", "critic"]);
export type ItemOrigin = z.infer<typeof ItemOriginSchema>;

export const ItemSchema = z
  .object({
    id: z.string().min(1),
    category: CategorySchema,
    statement: z.string().min(1),
    status: StatusSchema,
    quote: z.string().optional(),
    source: ItemSourceSchema,
    spanIds: z.array(z.string()).default([]),
    offsets: z
      .tuple([z.number().int().nonnegative(), z.number().int().nonnegative()])
      .optional(),
    vagueTerms: z.array(z.string()).optional(),
    reason: z.string().min(1),
    origin: ItemOriginSchema,
    verified: z.boolean(),
  })
  .superRefine((item, ctx) => {
    if (item.status === "confirmed" && !item.verified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirmed items must have verified === true (Evidence Lock).",
      });
    }
    if (
      (item.status === "confirmed" || item.status === "unclear") &&
      (!item.quote || item.quote.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Items with status "${item.status}" must cite a non-empty quote.`,
      });
    }
    if (item.status === "unclear" && !item.verified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Unclear items citing a quote must pass Evidence Lock verification.",
      });
    }
    if (
      item.status === "confirmed" &&
      (!item.offsets || item.offsets[1] <= item.offsets[0])
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirmed items must have valid character offsets [start, end].",
      });
    }
    if (item.status === "missing" && item.quote && item.quote.trim().length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Missing items cannot carry a quote.",
      });
    }
  });
export type Item = z.infer<typeof ItemSchema>;

export const QuestionPrioritySchema = z.enum(["blocking", "important", "nice"]);
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;

export const QuestionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  priority: QuestionPrioritySchema,
  reason: z.string().min(1),
  linkedItemIds: z.array(z.string().min(1)).min(1),
  quickOptions: z.array(z.string()).optional(),
  tones: z.object({
    whatsapp: z.string().min(1),
    email: z.string().min(1),
    formal: z.string().min(1),
  }),
  resolved: z.boolean().optional(),
  resolvedByItemId: z.string().optional(),
});
export type Question = z.infer<typeof QuestionSchema>;

export const ReadingSchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  quote: z.string().min(1),
  itemId: z.string().optional(),
  illustrative: z.literal(true),
  readings: z
    .array(
      z.object({
        label: z.string().min(1),
        impact: z.string().min(1),
      })
    )
    .min(2),
});
export type Reading = z.infer<typeof ReadingSchema>;

export const TensionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  severity: z.enum(["high", "medium"]),
  itemIds: z.array(z.string()),
  quotes: z.array(z.string()),
});
export type Tension = z.infer<typeof TensionSchema>;

export const DecisionDimensionSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().min(1).max(14),
  name: z.string().min(1),
  category: CategorySchema,
  weight: z.number().int().min(1).max(2),
  status: z.enum(["settled", "partial", "open"]),
  itemIds: z.array(z.string()),
});
export type DecisionDimension = z.infer<typeof DecisionDimensionSchema>;

export const BriefLineSchema = z.object({
  id: z.string().min(1),
  section: z.string().min(1),
  text: z.string().min(1),
  kind: z.enum(["confirmed", "to_be_confirmed", "open_decision"]),
  sourceItemId: z.string().min(1),
  userEdited: z.boolean().default(false),
  originalText: z.string().optional(),
});
export type BriefLine = z.infer<typeof BriefLineSchema>;

export const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  checked: z.boolean(),
  sourceItemId: z.string().min(1),
  userEdited: z.boolean().default(false),
});
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;

export const VerificationReportSchema = z.object({
  passed: z.number().int().nonnegative(),
  downgraded: z.number().int().nonnegative(),
  dropped: z.number().int().nonnegative(),
  added: z.number().int().nonnegative(),
  droppedReasons: z.array(z.string()),
  quoteValidityRate: z.number().min(0).max(1),
});
export type VerificationReport = z.infer<typeof VerificationReportSchema>;

export const ReadinessMeterSchema = z.object({
  settledCount: z.number().int().nonnegative().max(14),
  totalDimensions: z.literal(14),
  weightedCoverage: z.number().min(0).max(100),
  reworkRisk: z.enum(["Low", "Medium", "High"]),
  blockingOpenCount: z.number().int().nonnegative(),
  disclaimer: z.string().min(1),
});
export type ReadinessMeter = z.infer<typeof ReadinessMeterSchema>;

export const SpanSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
  source: ItemSourceSchema,
});
export type Span = z.infer<typeof SpanSchema>;

export const PiiKindSchema = z.enum(["email", "phone", "url", "name"]);
export type PiiKind = z.infer<typeof PiiKindSchema>;

export const PrivacySummarySchema = z.object({
  maskedText: z.string(),
  maskedCount: z.number().int().nonnegative(),
  tokens: z.array(
    z.object({
      token: z.string(),
      kind: PiiKindSchema,
    })
  ),
  injectionFlagged: z.boolean(),
  injectionMatches: z.array(z.string()),
  language: z.enum(["english", "hinglish", "other"]),
  nonRequestWarning: z.string().nullable(),
});
export type PrivacySummary = z.infer<typeof PrivacySummarySchema>;

export const ReplyDiffSchema = z.object({
  resolvedItemIds: z.array(z.string()),
  addedItemIds: z.array(z.string()),
  stillOpenItemIds: z.array(z.string()),
  newlyContradictoryIds: z.array(z.string()),
  summary: z.string(),
});
export type ReplyDiff = z.infer<typeof ReplyDiffSchema>;

export const ContextConfigSchema = z.object({
  role: z.enum(["freelancer", "small-team"]).default("freelancer"),
  projectType: z.string().max(60).default("general"),
});
export type ContextConfig = z.infer<typeof ContextConfigSchema>;

export const VersionSnapshotSchema = z.object({
  n: z.number().int().positive(),
  createdAt: z.string(),
  requestText: z.string(),
  replyText: z.string().optional(),
  spans: z.array(SpanSchema),
  privacy: PrivacySummarySchema,
  items: z.array(ItemSchema),
  dimensions: z.array(DecisionDimensionSchema),
  tensions: z.array(TensionSchema),
  readings: z.array(ReadingSchema),
  brief: z.array(BriefLineSchema),
  checklist: z.array(ChecklistItemSchema),
  questions: z.array(QuestionSchema),
  verifyReport: VerificationReportSchema,
  readiness: ReadinessMeterSchema,
  mode: z.enum(["llm", "deterministic-fallback"]),
  diff: ReplyDiffSchema.optional(),
});
export type VersionSnapshot = z.infer<typeof VersionSnapshotSchema>;

export const SessionSchema = z.object({
  id: z.string().min(1),
  context: ContextConfigSchema,
  versions: z.array(VersionSnapshotSchema).min(1),
});
export type Session = z.infer<typeof SessionSchema>;

export const ScopeCheckResultSchema = z.object({
  verdict: z.enum(["in_scope", "out_of_scope", "needs_confirmation"]),
  reason: z.string().min(1),
  matchedBriefLineIds: z.array(z.string()),
  suggestedReply: z.string().min(1),
  messageSignals: z.array(z.string()),
});
export type ScopeCheckResult = z.infer<typeof ScopeCheckResultSchema>;

export const ReviewRequestInputSchema = z.object({
  text: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 15, {
      message: "Please paste at least 15 characters from the client request.",
    })
    .refine((s) => s.length <= 10000, {
      message: "Request exceeds the 10,000-character limit. Please trim it first.",
    }),
  context: ContextConfigSchema.optional(),
});

export const ReplyRequestInputSchema = z.object({
  session: SessionSchema,
  replyText: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 5, {
      message: "Please paste the client's reply (at least 5 characters).",
    })
    .refine((s) => s.length <= 10000, {
      message: "Client reply exceeds the 10,000-character limit.",
    }),
});

export const ScopeCheckInputSchema = z.object({
  session: SessionSchema,
  laterMessage: z
    .string()
    .transform((s) => s.trim())
    .refine((s) => s.length >= 5 && s.length <= 5000, {
      message: "Message must be between 5 and 5,000 characters.",
    }),
});
