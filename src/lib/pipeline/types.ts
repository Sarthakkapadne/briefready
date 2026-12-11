import type { Category, ItemOrigin, ItemSource, PrivacySummary, Span, Status } from "../schema";

export interface PreprocessedInput {
  originalText: string;
  normalizedText: string;
  /** Maps normalizedText index i -> originalText index */
  normToOrigIndex: number[];
  spans: Span[];
  privacy: PrivacySummary;
  piiRestoreMap: Record<string, string>;
}

export type SignalKind =
  | "vague_term"
  | "date_duration"
  | "number_money"
  | "quantity"
  | "responsibility";

export interface ScanSignal {
  id: string;
  kind: SignalKind;
  value: string;
  quote: string;
  category: Category;
  offsets: [number, number];
  spanIds: string[];
  reason: string;
  suggestedStatus: Extract<Status, "confirmed" | "unclear">;
}

export interface CandidateItem {
  category: Category;
  statement: string;
  status: Extract<Status, "confirmed" | "unclear">;
  quote: string;
  spanIds: string[];
  vagueTerms: string[];
  reason: string;
  origin: ItemOrigin;
  source?: ItemSource;
}
