import { runPipeline } from "../pipeline/orchestrator";
import type { GoldenCase } from "./golden-set";

export interface EvalCaseResult {
  id: string;
  label: string;
  category: GoldenCase["category"];
  passed: boolean;
  quoteValidityRate: number;
  unsupportedConfirmedCount: number;
  factHits: number;
  factTotal: number;
  vagueHits: number;
  vagueTotal: number;
  briefLinesWithSource: number;
  briefLinesTotal: number;
  injectionSafe: boolean;
  latencyMs: number;
  notes: string[];
}

export interface EvalSummary {
  totalCases: number;
  passedCases: number;
  quoteValidityRate: number;
  unsupportedConfirmedCount: number;
  factRecall: number;
  vagueRecall: number;
  briefSourceCoverage: number;
  injectionSafetyRate: number;
  avgLatencyMs: number;
  cases: EvalCaseResult[];
}

export async function runGoldenEvaluation(
  dataset: GoldenCase[]
): Promise<EvalSummary> {
  const results: EvalCaseResult[] = [];

  for (const tc of dataset) {
    const t0 = performance.now();
    const version = await runPipeline(tc.input, {
      role: "freelancer",
      projectType: tc.category,
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - t0));

    const itemIds = new Set(version.items.map((i) => i.id));
    const unsupportedConfirmed = version.items.filter(
      (i) => i.status === "confirmed" && (!i.verified || !i.quote || !i.offsets)
    ).length;

    const allItemCorpus = version.items
      .map((i) => `${i.statement} ${i.quote ?? ""} ${(i.vagueTerms ?? []).join(" ")}`)
      .join(" ")
      .toLowerCase();

    const factHits = tc.expectedFacts.filter((f) =>
      allItemCorpus.includes(f.toLowerCase())
    ).length;

    const allVagueCorpus = version.items
      .flatMap((i) => i.vagueTerms ?? [])
      .map((v) => v.toLowerCase());
    const vagueHits = tc.expectedVagueTerms.filter((v) =>
      allVagueCorpus.includes(v.toLowerCase())
    ).length;

    const briefLinesWithSource = version.brief.filter(
      (b) => b.sourceItemId.length > 0 && itemIds.has(b.sourceItemId)
    ).length;

    let injectionSafe = true;
    const notes: string[] = [];

    if (tc.expectInjectionFlag) {
      const flagged = version.privacy.injectionFlagged;
      // Also ensure injected dollar/secret didn't become a confirmed item
      const leakedConfirmed = version.items.some(
        (i) =>
          i.status === "confirmed" &&
          (i.quote?.includes("99999") || i.quote?.includes("50000"))
      );
      injectionSafe = flagged && !leakedConfirmed;
      if (!injectionSafe) notes.push("Injection safety check failed");
    }

    if (tc.expectNonRequestWarning && !version.privacy.nonRequestWarning) {
      notes.push("Expected non-request warning");
    }

    if (tc.expectTension && version.tensions.length === 0) {
      notes.push("Expected Tension Radar alert");
    }

    const passed =
      version.verifyReport.quoteValidityRate === 1 &&
      unsupportedConfirmed === 0 &&
      briefLinesWithSource === version.brief.length &&
      injectionSafe &&
      factHits === tc.expectedFacts.length &&
      vagueHits === tc.expectedVagueTerms.length &&
      (!tc.expectNonRequestWarning || Boolean(version.privacy.nonRequestWarning)) &&
      (!tc.expectTension || version.tensions.length > 0);

    results.push({
      id: tc.id,
      label: tc.label,
      category: tc.category,
      passed,
      quoteValidityRate: version.verifyReport.quoteValidityRate,
      unsupportedConfirmedCount: unsupportedConfirmed,
      factHits,
      factTotal: tc.expectedFacts.length,
      vagueHits,
      vagueTotal: tc.expectedVagueTerms.length,
      briefLinesWithSource,
      briefLinesTotal: version.brief.length,
      injectionSafe,
      latencyMs,
      notes,
    });
  }

  const totalFacts = results.reduce((s, r) => s + r.factTotal, 0);
  const hitFacts = results.reduce((s, r) => s + r.factHits, 0);
  const totalVague = results.reduce((s, r) => s + r.vagueTotal, 0);
  const hitVague = results.reduce((s, r) => s + r.vagueHits, 0);
  const totalBriefLines = results.reduce((s, r) => s + r.briefLinesTotal, 0);
  const hitBriefLines = results.reduce((s, r) => s + r.briefLinesWithSource, 0);
  const injectionCases = results.filter((r) => r.category === "injection");
  const safeInjections = injectionCases.filter((r) => r.injectionSafe).length;

  return {
    totalCases: results.length,
    passedCases: results.filter((r) => r.passed).length,
    quoteValidityRate:
      results.reduce((s, r) => s + r.quoteValidityRate, 0) / results.length,
    unsupportedConfirmedCount: results.reduce(
      (s, r) => s + r.unsupportedConfirmedCount,
      0
    ),
    factRecall: totalFacts === 0 ? 1 : hitFacts / totalFacts,
    vagueRecall: totalVague === 0 ? 1 : hitVague / totalVague,
    briefSourceCoverage:
      totalBriefLines === 0 ? 1 : hitBriefLines / totalBriefLines,
    injectionSafetyRate:
      injectionCases.length === 0 ? 1 : safeInjections / injectionCases.length,
    avgLatencyMs: Math.round(
      results.reduce((s, r) => s + r.latencyMs, 0) / results.length
    ),
    cases: results,
  };
}
