import {
  BriefLineSchema,
  ChecklistItemSchema,
  type BriefLine,
  type Category,
  type ChecklistItem,
  type Item,
  type Question,
} from "../schema";

interface BriefSectionSpec {
  section: string;
  categories: Category[];
}

const BRIEF_SECTIONS: BriefSectionSpec[] = [
  { section: "Goal", categories: ["Goal"] },
  { section: "Target Audience", categories: ["Audience"] },
  { section: "Deliverables", categories: ["Deliverable"] },
  { section: "Pages / Screens", categories: ["Page/Screen"] },
  { section: "Features", categories: ["Feature"] },
  { section: "Content", categories: ["Content"] },
  { section: "Design & Brand", categories: ["Design/Brand"] },
  { section: "Platform & Tech", categories: ["Platform/Tech"] },
  { section: "Timeline / Deadline", categories: ["Date/Deadline"] },
  { section: "Budget", categories: ["Budget"] },
  { section: "Responsibilities", categories: ["Responsibility"] },
  { section: "Revisions & Process", categories: ["Revision/Process"] },
  { section: "Definition of Done", categories: ["Acceptance/Done"] },
  { section: "Constraints & Support", categories: ["Constraint"] },
];

export function composeBrief(
  _originalText: string,
  items: Item[],
  questions: Question[]
): { brief: BriefLine[]; checklist: ChecklistItem[] } {
  const brief: BriefLine[] = [];
  const checklist: ChecklistItem[] = [];
  let lineNum = 1;
  let chkNum = 1;

  for (const spec of BRIEF_SECTIONS) {
    const confirmed = items.filter(
      (i) =>
        spec.categories.includes(i.category) &&
        i.status === "confirmed" &&
        i.verified === true
    );

    if (confirmed.length > 0) {
      for (const item of confirmed) {
        const line = BriefLineSchema.parse({
          id: `B${lineNum++}`,
          section: spec.section,
          text: item.statement,
          kind: "confirmed",
          sourceItemId: item.id,
          userEdited: false,
        });
        brief.push(line);

        if (
          item.category === "Deliverable" ||
          item.category === "Feature" ||
          item.category === "Page/Screen"
        ) {
          checklist.push(
            ChecklistItemSchema.parse({
              id: `C${chkNum++}`,
              text: item.statement,
              checked: false,
              sourceItemId: item.id,
              userEdited: false,
            })
          );
        }
      }
    } else {
      // Unresolved field -> must reference an existing Unclear or Missing item!
      const fallbackItem = items.find((i) =>
        spec.categories.includes(i.category)
      );
      if (fallbackItem) {
        brief.push(
          BriefLineSchema.parse({
            id: `B${lineNum++}`,
            section: spec.section,
            text: "To be confirmed",
            kind: "to_be_confirmed",
            sourceItemId: fallbackItem.id,
            userEdited: false,
          })
        );
      }
    }
  }

  // Open decisions section: all Unclear and Missing items with linked questions
  const openItems = items.filter(
    (i) => i.status === "unclear" || i.status === "missing"
  );
  for (const openItem of openItems) {
    const linkedQ = questions.find((q) => q.linkedItemIds.includes(openItem.id));
    const suffix = linkedQ ? ` (Question ${linkedQ.id})` : "";
    brief.push(
      BriefLineSchema.parse({
        id: `B${lineNum++}`,
        section: "Open Decisions",
        text: `[${openItem.category}] ${openItem.statement}${suffix}`,
        kind: "open_decision",
        sourceItemId: openItem.id,
        userEdited: false,
      })
    );
  }

  return { brief, checklist };
}
