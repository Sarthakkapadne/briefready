import { DECISION_DIMENSIONS } from "../rules/decision-map";
import type {
  ContextConfig,
  Item,
  Question,
  QuestionPriority,
  Reading,
  Tension,
} from "../schema";

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  blocking: 3,
  important: 2,
  nice: 1,
};

const BLOCKING_CATEGORIES = new Set([
  "Deliverable",
  "Date/Deadline",
  "Page/Screen",
  "Feature",
  "Acceptance/Done",
]);

const IMPORTANT_CATEGORIES = new Set([
  "Content",
  "Design/Brand",
  "Budget",
  "Responsibility",
  "Platform/Tech",
]);

function buildToneVariants(
  questionText: string,
  context: ContextConfig
): { whatsapp: string; email: string; formal: string } {
  const senderPrefix =
    context.role === "small-team" ? "our team" : "I";
  const cleanQ = questionText.trim();
  return {
    whatsapp: cleanQ,
    email: `Could you please clarify: ${cleanQ}`,
    formal: `To ensure ${senderPrefix} scope this accurately before starting, please confirm: ${cleanQ}`,
  };
}

export function curateQuestions(
  items: Item[],
  tensions: Tension[],
  readings: Reading[],
  context: ContextConfig = { role: "freelancer", projectType: "general" }
): Question[] {
  const validIds = new Set(items.map((i) => i.id));
  const rawQuestions: Question[] = [];

  // 1. Questions from Tensions (always Blocking)
  for (const tension of tensions) {
    const linked = tension.itemIds.filter((id) => validIds.has(id));
    if (linked.length === 0) continue;
    const qText = `We noticed "${tension.title}"—what is the priority between speed, scope, and budget for v1?`;
    rawQuestions.push({
      id: `Q_T_${rawQuestions.length + 1}`,
      text: qText,
      priority: "blocking",
      reason: tension.explanation,
      linkedItemIds: linked,
      quickOptions: ["Reduce v1 scope", "Extend timeline", "Phased rollout"],
      tones: buildToneVariants(qText, context),
    });
  }

  // 2. Questions from Unclear items
  const unclearByCategory = new Map<string, Item[]>();
  for (const item of items) {
    if (item.status !== "unclear") continue;
    const list = unclearByCategory.get(item.category) ?? [];
    list.push(item);
    unclearByCategory.set(item.category, list);
  }

  for (const [category, catItems] of unclearByCategory.entries()) {
    const linked = catItems.map((i) => i.id).filter((id) => validIds.has(id));
    if (linked.length === 0) continue;

    const terms = Array.from(
      new Set(catItems.flatMap((i) => i.vagueTerms ?? []))
    );
    const quoteSample = catItems[0].quote ?? terms[0] ?? category;
    const readingMatch = readings.find((r) => linked.includes(r.itemId ?? ""));

    let qText = "";
    let quickOptions: string[] | undefined;

    if (category === "Date/Deadline") {
      qText = `What does "${terms[0] ?? quoteSample}" mean in calendar terms, and is there a fixed launch date?`;
      quickOptions = ["Within 1 week", "2-3 weeks", "1 month", "Other"];
    } else if (category === "Design/Brand") {
      qText = `What does "${terms[0] ?? quoteSample}" look like to you—can you share 2-3 reference links or brand guidelines?`;
      quickOptions = ["Will send 2-3 links", "Have brand kit", "Suggest options"];
    } else if (category === "Budget") {
      qText = `Can you confirm a firm budget target for "${quoteSample}"?`;
      quickOptions = ["Fixed cap", "Flexible +/- 20%", "Need breakdown first"];
    } else if (category === "Page/Screen") {
      qText = `You mentioned "${quoteSample}"—which exact pages or screens are required in v1?`;
      quickOptions = ["1 landing page", "3-5 pages", "6+ pages"];
    } else {
      qText = `Regarding "${quoteSample}", what specific scope or behavior should be included in v1?`;
      quickOptions = readingMatch?.readings.map((r) => r.label);
    }

    const priority: QuestionPriority = BLOCKING_CATEGORIES.has(category)
      ? "blocking"
      : IMPORTANT_CATEGORIES.has(category)
        ? "important"
        : "nice";

    rawQuestions.push({
      id: `Q_U_${rawQuestions.length + 1}`,
      text: qText,
      priority,
      reason: catItems[0].reason,
      linkedItemIds: linked,
      quickOptions,
      tones: buildToneVariants(qText, context),
    });
  }

  // 3. Questions from Missing dimensions
  for (const dim of DECISION_DIMENSIONS) {
    const missingItems = items.filter(
      (i) => i.category === dim.category && i.status === "missing"
    );
    if (missingItems.length === 0) continue;

    // Avoid duplicating a category already questioned via Unclear
    if (unclearByCategory.has(dim.category)) continue;

    const linked = missingItems.map((i) => i.id).filter((id) => validIds.has(id));
    if (linked.length === 0) continue;

    const priority: QuestionPriority = BLOCKING_CATEGORIES.has(dim.category)
      ? "blocking"
      : IMPORTANT_CATEGORIES.has(dim.category)
        ? "important"
        : "nice";

    rawQuestions.push({
      id: `Q_M_${rawQuestions.length + 1}`,
      text: dim.blockingQuestion,
      priority,
      reason: dim.questionReason,
      linkedItemIds: linked,
      quickOptions: dim.quickOptions,
      tones: buildToneVariants(dim.blockingQuestion, context),
    });
  }

  // Drop any question without a valid linked item ID, deduplicate by text, rank & cap at 8
  const seenText = new Set<string>();
  const filtered = rawQuestions
    .map((q) => ({
      ...q,
      linkedItemIds: q.linkedItemIds.filter((id) => validIds.has(id)),
    }))
    .filter((q) => {
      if (q.linkedItemIds.length === 0) return false;
      const norm = q.text.toLowerCase();
      if (seenText.has(norm)) return false;
      seenText.add(norm);
      return true;
    });

  filtered.sort((a, b) => {
    const pDiff = PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
    if (pDiff !== 0) return pDiff;
    return b.linkedItemIds.length - a.linkedItemIds.length;
  });

  return filtered.slice(0, 8).map((q, idx) => ({
    ...q,
    id: `Q${idx + 1}`,
  }));
}
