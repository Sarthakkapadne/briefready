# BriefReady — The Only Brief Tool That Cannot Make Things Up

BriefReady turns one pasted, messy client request into an editable, quote-verified project brief where **every fact cites a verbatim quote from the original text**. Anything the client did not state is surfaced as **Unclear** or **Missing**, and unresolved brief fields print as **To be confirmed**—never invented.

---

## Core Architecture: Separate Reading from Writing

- **LLM = Reader (optional):** Proposes candidate extractions, skeptical downgrades, illustrative vague-term interpretations, and client questions.
- **Code = Judge (mandatory):**
  1. **Evidence Lock (Stage 3):** Verifies every quote exists verbatim (or >= 0.92 similarity) in the original text with character offsets. Items without verifiable quotes are dropped; vague terms inside `Confirmed` statements are automatically downgraded to `Unclear`.
  2. **Assumption Firewall (Stage 8):** Deterministic template brief composer fed *only* by verified items. Every emitted brief line carries a `sourceItemId` (enforced by schema validation and build-gate unit tests).
  3. **Skeptic Rule (Stage 4):** The critic can only downgrade `Confirmed` → `Unclear` or flag tensions—never promote.

---

## Key Capabilities

- **Stage 0 — Privacy Shield & Injection Guard:** Masks emails, phones, URLs, and explicit names into reversible tokens (`[EMAIL_1]`, `[PHONE_1]`, `[URL_1]`, `[NAME_1]`) before any LLM call; detects Hinglish and non-request inputs; quarantines prompt-override/script-injection spans so untrusted text can never auto-confirm requirements.
- **Stage 1 — Deterministic Signal Scan:** Regex & lexicon cross-check for vague qualifiers (`modern`, `simple`, `quickly`, `ASAP`, `jaldi`, etc.), dates/durations, monetary figures, page counts, and responsibility cues.
- **Decision Map & Readiness Meter (Stages 5 & 9):** Evaluates 14 standard project dimensions (`Settled` / `Partial` / `Open`) with double weighting on Deliverables, Timeline, Definition of Done, and Responsibilities.
- **Expectation Gap Simulator & Tension Radar (Stages 4 & 6):** Surfaces contradictory scope/timeline expectations and shows contrasting illustrative interpretations for vague words (always labeled *Illustrative readings, not assumptions*).
- **Question Studio (Stage 7):** Generates up to 8 prioritized questions (`Blocking` / `Important` / `Nice-to-have`), each strictly linked to unresolved item IDs, with `WhatsApp`, `Email`, and `Formal` tone toggles.
- **Reply Loop, Versioning & Scope-Creep Tripwire (Stage R):** Paste a client's answers to produce **Brief v2** with a v1→v2 diff, resolved question strike-throughs, and a Scope-Creep Tripwire to classify later client messages as `In scope`, `Out of scope`, or `Needs confirmation`.
- **Proof Mode (`/proof`):** Live golden-set evaluator running 28 realistic test cases (one-liners, rambling emails, Hinglish WhatsApp fragments, contradictions, non-requests, and prompt/XSS injections).

---

## Quick Start (Bun / Next.js)

```bash
bun install
bun run dev
```

Open `http://localhost:3000` for the Workspace and `http://localhost:3000/proof` for Proof Mode.

### Optional Server-Side LLM Configuration

BriefReady runs out-of-the-box in **Deterministic Offline Mode** with zero API keys required. To enable the LLM reading stages (`S2`, `S4`, `S6`), set one server-side environment variable in `.env.local` (never exposed to the client):

```bash
OPENAI_API_KEY=...        # or ANTHROPIC_API_KEY=... or GEMINI_API_KEY=...
LLM_MODEL=gpt-4o-mini     # optional model override
```

---

## Testing & Verification

```bash
bun run typecheck
bun run build
bun test --coverage
```

---

## Known Limitations & Roadmap

- **Known limitations:** Text-only input (max 10,000 chars); English-first with Hinglish support; browser-local session storage only (no cross-device DB sync by design); Readiness Meter measures dimension coverage rather than technical feasibility; illustrative readings are examples, not commitments.
- **Roadmap:** Voice-note transcription, project-type template packs, shareable read-only client confirmation links, and calendar-aware milestone checks.

---

## Disclosures

- **Libraries & Frameworks:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod, Lucide React, and Bun (`bun:test`).
- **AI Usage:** Optional server-side LLM calls are restricted to structured extraction, critique, and illustrative reading generation; all quote verification, status downgrades, brief composition, exports, and scoring are deterministic TypeScript enforced in code.
