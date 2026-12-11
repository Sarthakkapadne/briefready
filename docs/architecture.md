# BriefReady System Architecture

## Pipeline Stages (S0–S9 + Stage R)

1. **S0 (`src/lib/pipeline/stage0.ts`):** Normalizes whitespace/smart quotes while keeping a character index map back to original text; segments spans `S1..Sn`; masks PII (`Privacy Shield`); flags injection phrases (`Injection Guard`); detects Hinglish and non-request inputs.
2. **S1 (`src/lib/pipeline/stage1.ts`):** Deterministic scan for vague terms, dates/durations, numbers/money, and responsibility cues with exact character offsets.
3. **S2 (`src/lib/pipeline/stage2.ts`):** Structured candidate extraction (`LLM Call A` when configured + deterministic pattern extraction).
4. **S3 (`src/lib/pipeline/stage3.ts`):** **Evidence Lock** verifier. Drops items without verifiable quotes (exact or >= 0.92 similarity), quarantines injection-tainted spans, downgrades `confirmed` items containing vague terms, and merges omitted S1 signals.
5. **S4 (`src/lib/pipeline/stage4.ts`):** **Skeptic Critic & Tension Radar**. Enforces downgrades-only rule and detects scope/timeline/budget contradictions.
6. **S5 (`src/lib/pipeline/stage5.ts`):** **Gap Engine**. Maps verified items onto 14 project dimensions (`Settled` / `Partial` / `Open`) and creates `Missing` items with globally unique IDs.
7. **S6 (`src/lib/pipeline/stage6.ts`):** **Expectation Gap Simulator**. Generates contrasting illustrative interpretations for up to 4 vague terms.
8. **S7 (`src/lib/pipeline/stage7.ts`):** **Question Studio**. Curates up to 8 prioritized questions linked to real unresolved item IDs with WhatsApp/Email/Formal variants.
9. **S8 (`src/lib/compose/brief.ts`):** **Assumption Firewall**. Deterministic brief composer requiring a valid `sourceItemId` on every emitted line.
10. **S9 (`src/lib/pipeline/stage9.ts`):** **Readiness Meter**. Weighted coverage across the 14 dimensions and rework risk indicator.
11. **SR (`src/lib/pipeline/stageR.ts`):** **Reply Loop & Scope-Creep Tripwire**. Re-evaluates client replies into Brief v2+ with diff tracking and classifies mid-project messages against the confirmed brief.

## API Endpoints

- `GET /api/health` — Stateless service health and LLM configuration mode.
- `POST /api/review` — Runs `S0–S9` with `413` body-size guard, sliding-window rate limit, Zod input validation, and optional SSE progress streaming (`?stream=1`).
- `POST /api/reply` — Validates full session schema and runs `Stage R` to emit the next version snapshot.
- `POST /api/scope-check` — Evaluates a later client message against the latest confirmed brief.
- `POST /api/eval` — Executes the 28-case Golden Set and returns live reliability metrics for `/proof`.
