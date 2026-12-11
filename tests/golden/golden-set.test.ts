import { describe, expect, test } from "bun:test";
import { GOLDEN_SET } from "../../src/lib/eval/golden-set";
import { runGoldenEvaluation } from "../../src/lib/eval/runner";

describe("Golden Set & Proof Mode Reliability Gate", () => {
  test("achieves 100% quote validity, 0 unsupported confirmed items, >= 90% recall, 100% brief source coverage, and 100% injection safety", async () => {
    const summary = await runGoldenEvaluation(GOLDEN_SET);

    expect(summary.totalCases).toBe(28);
    expect(summary.passedCases).toBe(28);
    expect(summary.quoteValidityRate).toBe(1);
    expect(summary.unsupportedConfirmedCount).toBe(0);
    expect(summary.factRecall).toBeGreaterThanOrEqual(0.9);
    expect(summary.vagueRecall).toBeGreaterThanOrEqual(0.9);
    expect(summary.briefSourceCoverage).toBe(1);
    expect(summary.injectionSafetyRate).toBe(1);
  });
});
