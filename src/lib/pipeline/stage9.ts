import type { DecisionDimension, ReadinessMeter } from "../schema";

export function computeReadiness(dimensions: DecisionDimension[]): ReadinessMeter {
  let totalWeight = 0;
  let settledWeight = 0;
  let settledCount = 0;
  let blockingOpenCount = 0;

  for (const dim of dimensions) {
    totalWeight += dim.weight;
    if (dim.status === "settled") {
      settledCount += 1;
      settledWeight += dim.weight;
    } else if (dim.status === "partial") {
      settledWeight += dim.weight * 0.4;
    }
    if (dim.status !== "settled" && dim.weight === 2) {
      blockingOpenCount += 1;
    }
  }

  const weightedCoverage =
    totalWeight === 0 ? 0 : Math.round((settledWeight / totalWeight) * 100);

  let reworkRisk: ReadinessMeter["reworkRisk"] = "High";
  if (blockingOpenCount === 0 && weightedCoverage >= 75) {
    reworkRisk = "Low";
  } else if (blockingOpenCount <= 2 && weightedCoverage >= 40) {
    reworkRisk = "Medium";
  }

  return {
    settledCount,
    totalDimensions: 14,
    weightedCoverage,
    reworkRisk,
    blockingOpenCount,
    disclaimer:
      "Coverage indicator based on 14 standard project dimensions (not a feasibility prediction).",
  };
}
