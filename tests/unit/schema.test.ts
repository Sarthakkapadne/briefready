import { describe, expect, test } from "bun:test";
import {
  BriefLineSchema,
  ItemSchema,
  QuestionSchema,
  ReviewRequestInputSchema,
} from "../../src/lib/schema";

describe("Schema & Evidence Lock Contracts", () => {
  test("rejects confirmed item with verified: false", () => {
    const result = ItemSchema.safeParse({
      id: "I1",
      category: "Deliverable",
      statement: "Build a website",
      status: "confirmed",
      quote: "Build a website",
      source: "request",
      spanIds: ["S1"],
      offsets: [0, 15],
      reason: "Explicitly stated",
      origin: "llm",
      verified: false,
    });
    expect(result.success).toBe(false);
  });

  test("rejects confirmed item without quote or valid offsets", () => {
    const noQuote = ItemSchema.safeParse({
      id: "I1",
      category: "Deliverable",
      statement: "Build a website",
      status: "confirmed",
      source: "request",
      spanIds: ["S1"],
      reason: "Explicitly stated",
      origin: "llm",
      verified: true,
    });
    expect(noQuote.success).toBe(false);

    const badOffsets = ItemSchema.safeParse({
      id: "I1",
      category: "Deliverable",
      statement: "Build a website",
      status: "confirmed",
      quote: "Build a website",
      source: "request",
      spanIds: ["S1"],
      offsets: [5, 5],
      reason: "Explicitly stated",
      origin: "llm",
      verified: true,
    });
    expect(badOffsets.success).toBe(false);
  });

  test("rejects unclear item without quote and rejects missing item with quote", () => {
    const unclearNoQuote = ItemSchema.safeParse({
      id: "I2",
      category: "Design/Brand",
      statement: "Modern style",
      status: "unclear",
      source: "request",
      spanIds: ["S1"],
      reason: "Vague term",
      origin: "code",
      verified: true,
    });
    expect(unclearNoQuote.success).toBe(false);

    const missingWithQuote = ItemSchema.safeParse({
      id: "I3",
      category: "Budget",
      statement: "Budget not mentioned",
      status: "missing",
      quote: "$500",
      source: "request",
      spanIds: [],
      reason: "Not found",
      origin: "code",
      verified: true,
    });
    expect(missingWithQuote.success).toBe(false);
  });

  test("enforces input limits (15..10000 chars, rejects whitespace-only)", () => {
    expect(ReviewRequestInputSchema.safeParse({ text: "   short   " }).success).toBe(false);
    expect(
      ReviewRequestInputSchema.safeParse({ text: "Build an app" }).success
    ).toBe(false);
    expect(
      ReviewRequestInputSchema.safeParse({ text: " ".repeat(100) }).success
    ).toBe(false);
    expect(
      ReviewRequestInputSchema.safeParse({ text: "a".repeat(10001) }).success
    ).toBe(false);
    expect(
      ReviewRequestInputSchema.safeParse({
        text: "Build a modern website quickly.",
      }).success
    ).toBe(true);
  });

  test("requires sourceItemId on BriefLine and linkedItemIds on Question", () => {
    expect(
      BriefLineSchema.safeParse({
        id: "B1",
        section: "Deliverables",
        text: "Website",
        kind: "confirmed",
        sourceItemId: "",
      }).success
    ).toBe(false);

    expect(
      QuestionSchema.safeParse({
        id: "Q1",
        text: "What is your budget?",
        priority: "blocking",
        reason: "Need budget",
        linkedItemIds: [],
        tones: {
          whatsapp: "Budget?",
          email: "What is your budget?",
          formal: "Please confirm budget.",
        },
      }).success
    ).toBe(false);
  });
});
