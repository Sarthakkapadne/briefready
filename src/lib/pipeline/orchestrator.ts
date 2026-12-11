import {
  VersionSnapshotSchema,
  type ContextConfig,
  type VersionSnapshot,
} from "../schema";
import { composeBrief } from "../compose/brief";
import { preprocessInput } from "./stage0";
import { runSignalScan } from "./stage1";
import { runExtraction } from "./stage2";
import { verifyItems } from "./stage3";
import { runCriticStage } from "./stage4";
import { buildDecisionMapAndGaps } from "./stage5";
import { runGapSimulatorStage } from "./stage6";
import { curateQuestions } from "./stage7";
import { computeReadiness } from "./stage9";

export interface PipelineProgressEvent {
  stage: string;
  label: string;
  detail?: string;
}

export async function runPipeline(
  rawText: string,
  context: ContextConfig = { role: "freelancer", projectType: "general" },
  onProgress?: (event: PipelineProgressEvent) => void
): Promise<VersionSnapshot> {
  onProgress?.({
    stage: "S0-S1",
    label: "Privacy Shield & Signal Scan",
    detail: "Masking PII, scanning for injection patterns and explicit signals",
  });
  const prep = preprocessInput(rawText, "request");
  const signals = runSignalScan(prep);

  onProgress?.({
    stage: "S2",
    label: "Reading Request",
    detail: "Extracting candidate deliverables, constraints, dates, and qualifiers",
  });
  const extraction = await runExtraction(prep, "request");

  onProgress?.({
    stage: "S3",
    label: "Verifying Quotes (Evidence Lock)",
    detail: "Checking verbatim quotes and character offsets",
  });
  const verified = verifyItems(extraction.candidates, prep, signals, 1);

  onProgress?.({
    stage: "S4-S5",
    label: "Finding Gaps & Tensions",
    detail: "Running Skeptic Critic, Tension Radar, and 14-dimension Decision Map",
  });
  const critic = await runCriticStage(verified.items, prep);
  const { dimensions, itemsWithMissing } = buildDecisionMapAndGaps(
    critic.items,
    critic.gapCategories
  );

  onProgress?.({
    stage: "S6-S7",
    label: "Simulating Ambiguities & Writing Questions",
    detail: "Drafting illustrative readings and prioritized client questions",
  });
  const readings = await runGapSimulatorStage(itemsWithMissing);
  const questions = curateQuestions(
    itemsWithMissing,
    critic.tensions,
    readings,
    context
  );

  onProgress?.({
    stage: "S8-S9",
    label: "Composing Brief (Assumption Firewall)",
    detail: "Assembling verified brief lines and calculating readiness",
  });
  const { brief, checklist } = composeBrief(rawText, itemsWithMissing, questions);
  const readiness = computeReadiness(dimensions);

  const snapshot: VersionSnapshot = {
    n: 1,
    createdAt: new Date().toISOString(),
    requestText: rawText,
    spans: prep.spans,
    privacy: prep.privacy,
    items: itemsWithMissing,
    dimensions,
    tensions: critic.tensions,
    readings,
    brief,
    checklist,
    questions,
    verifyReport: {
      ...verified.report,
      downgraded: verified.report.downgraded + critic.downgradeCount,
    },
    readiness,
    mode: extraction.usedLlm ? "llm" : "deterministic-fallback",
  };

  return VersionSnapshotSchema.parse(snapshot);
}
