import { DECISION_DIMENSIONS } from "../rules/decision-map";
import type { Category, DecisionDimension, Item } from "../schema";

export function buildDecisionMapAndGaps(
  items: Item[],
  criticGapCategories: Category[] = []
): {
  dimensions: DecisionDimension[];
  itemsWithMissing: Item[];
} {
  const nextItems = [...items];
  const dimensions: DecisionDimension[] = [];
  let nextIdNum =
    nextItems.reduce((max, item) => {
      const n = Number(item.id.replace(/\D/g, ""));
      return !Number.isNaN(n) && n > max ? n : max;
    }, 0) + 1;

  for (const dim of DECISION_DIMENSIONS) {
    const matching = nextItems.filter((i) => i.category === dim.category);
    const hasConfirmed = matching.some((i) => i.status === "confirmed");
    const hasUnclear = matching.some((i) => i.status === "unclear");

    let status: DecisionDimension["status"] = "open";
    if (hasConfirmed && !hasUnclear) {
      status = "settled";
    } else if (matching.length > 0) {
      status = "partial";
    }

    const itemIds = matching.map((i) => i.id);

    if (status === "open") {
      const missingId = `I${nextIdNum++}`;
      const fromCritic = criticGapCategories.includes(dim.category);
      nextItems.push({
        id: missingId,
        category: dim.category,
        statement: dim.missingStatement,
        status: "missing",
        source: "request",
        spanIds: [],
        reason: fromCritic
          ? `Open decision flagged by Decision Map and Critic (${dim.name})`
          : `No explicit mention found in request for ${dim.name}`,
        origin: fromCritic ? "critic" : "code",
        verified: true,
      });
      itemIds.push(missingId);
    }

    dimensions.push({
      id: dim.id,
      number: dim.number,
      name: dim.name,
      category: dim.category,
      weight: dim.weight,
      status,
      itemIds,
    });
  }

  return { dimensions, itemsWithMissing: nextItems };
}
