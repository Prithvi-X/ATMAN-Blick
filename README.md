# ATMAN-Blick

> **Blick**, _n._ — a glance; the look that catches what was already there.

A zero-login, local-first, dark-mode **Daily Cognitive Companion** for [withatman.in](https://withatman.in). Dump the day in English, Hinglish, or any of 10 Indian languages. ATMAN senses the layer, remembers the pattern, and hands back one grounded question — not a lecture, not a to-do list.

ATMAN-Blick is not a generic chatbot, a to-do list, or a personality quiz. It is a cognitive mirror with a local memory.

---

## Why this exists

1. **The anti-chatbot.** Chatbots rush to solve, preach, or summarize. ATMAN-Blick holds up a mirror — replying with one sharp, calibrated question in your exact language and register.
2. **The vanity-mirror rejection.** Static personality quizzes fail because people subconsciously perform. ATMAN-Blick reads raw, unfiltered thought streams and scores underlying cognitive signals probabilistically.
3. **Built for how India actually thinks.** Indian minds do not think in sterile textbook English — they think in code-mixed Hinglish, pauses, shifts in tone, and regional nuance. That needs native Indian AI infrastructure at the core.
4. **Local Vault Sovereignty.** Zero login wall. Zero ad trackers. Your raw thoughts stay in your browser's local vault — never sold, never used to build a surveillance profile.

---

## Architecture — Sarvam AI as the cognitive nervous system

```text
  [ Raw thought: text in English, Hindi, Hinglish, or 9 more Indian languages ]
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
         ┌────────────────────┐      ┌──────────────────────┐
         │  EmbeddingGemma 2  │      │   Sarvam Prism       │
         │  local memory      │      │  (/v2/systemone)     │
         │  top-2 echoes      │      │  6-Layer Atlas +     │
         │  via dot product   │      │  load + readiness    │
         └─────────┬──────────┘      └──────────┬───────────┘
                   │                            │
                   └─────────────┬──────────────┘
                                 ▼
                 ┌────────────────────────────────┐
                 │  Sarvam 105B Conversations     │
                 │  grounded friend + mirror      │
                 │  confidence-gated reply        │
                 └───────────────┬────────────────┘
                                 │
                    ┌────────────┴────────────┐
                    ▼                         ▼
         ┌────────────────────┐    ┌──────────────────────┐
         │  Local vault       │    │  Today's Shape       │
         │  localStorage      │    │  Sarvam 105B         │
         │  turns + vectors   │    │  reasoning + JSON    │
         └────────────────────┘    └──────────────────────┘

  Phase 1.5 adds: ActionCard → /api/action draft · Focus Sprint · Goals & Ideas drawer
  Phase 2 adds: Saaras v4 (verbatim voice in) → Prism voice signals → Bulbul v4 Flash (voice out)
```

### Sarvam AI stack & build status

| Cognitive function | Sarvam product | Model / endpoint | Status |
| --- | --- | --- | --- |
| **Socratic mirror engine** | Sarvam 105B + Token Factory | `sarvam-105b-conversations` (`POST /v2/chat/completions`) | **Live — Phase 1** |
| **Live 6-Layer Brain Atlas** | Sarvam Prism (Decisions API) | `sarvam-prism` (`POST /v2/systemone`) | **Live — Phase 1** |
| **Local pattern memory** | EmbeddingGemma 2 | `embeddinggemma-2` (`POST /v2/embeddings`) | **Live — Phase 1** |
| **Today's Shape synthesis** | Sarvam 105B (reasoning) | `sarvam-105b` (`POST /v2/chat/completions`) | **Live — Phase 1** |
| **Verbatim voice brain-dump** | Saaras v4 | `saaras:v4` (`mode="verbatim"`) | **Planned — Phase 2** |
| **Spoken mirror presence** | Bulbul v4 Flash | `bulbul:v4-flash` | **Planned — Phase 2** |

---

## What is in Phase 1

- **One clean console** — brain-dump textarea, language selector, live reply area, 6-Layer Brain Atlas, and Today's Shape card on one page.
- **12 language options** — English, Hinglish, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, and Odia, each with localized placeholder text and starter prompts.
- **Parallel sensing** — `/api/prism` calls Sarvam Prism (`sarvam-prism`) with three typed questions: `atlas_layer` (choice), `mental_load` (score 1–5), and `ready_for_action` (yes/no).
- **Confidence-gated mirror** — `/api/mirror` uses `sarvam-105b-conversations` and returns either a short grounded reflection + one sharp question, or one clarifying question when Prism is uncertain.
- **Local pattern memory** — `/api/embed` calls `embeddinggemma-2`; brain-dumps and 768-dim vectors live in `localStorage`. The browser retrieves the top 2 similar past moments and passes them as context.
- **Today's Shape** — `/api/shape` calls `sarvam-105b` with reasoning enabled and `max_tokens: 1200`, returning one Deep Move, one Easy Win, one Thing to Drop Today, and a short Brain Shape reflection.
- **Local Vault Sovereignty** — no database, no auth, no cookies, no analytics. Everything persists only in this browser.
- **Minimal dependencies** — Next.js, React, Tailwind CSS, TypeScript. All Sarvam calls use plain `fetch`.

---

## What is in Phase 1.5 — Muse-inspired Execution Engine

- **Inline Action & Approval Cards** — when Prism signals readiness or the dump names a concrete blocker, `/api/mirror` proposes at most one grounded action: `draft`, `sprint`, `goal`, or `idea`. Clarifying turns never propose an action.
- **Draft execution** — approving a `draft` calls `/api/action` (`sarvam-105b-conversations`) and renders a ready-to-copy message inline in the user's language/register.
- **Focus Sprint** — approving a `sprint` launches an inline 5 / 15 / 25-minute countdown locked to one step, with Pause / Complete / Stop. Completing logs a win to the local vault.
- **Living Goals & Ideas** — approving a `goal` saves a title plus 3 checkable micro-steps; approving an `idea` saves a spark. The `Goals & Ideas` drawer lets users check off steps, start a sprint from any step, and review ideas.
- **Checkable Today's Shape** — the three rows (`01 Deep Move`, `02 Easy Win`, `03 Drop Today`) are checkable and persisted; `01 Deep Move` has a quiet `Start Sprint` trigger.
- **Continuity** — up to 3 active unfinished goals are passed into `/api/mirror`; an unfinished goal shows a one-line continuation prompt above the textarea.
- **Vault v2** — non-breaking migration from `atman-blick:vault:v1` to `atman-blick:vault:v2`; active sprint state lives in `atman-blick:sprint:v1`.

---

## Stack

| Piece | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19 + Tailwind CSS v4 |
| Language | TypeScript |
| Sensing | Sarvam Prism (`sarvam-prism`) via `POST /v2/systemone` |
| Reply | Sarvam `sarvam-105b-conversations` via `POST /v2/chat/completions` |
| Memory | EmbeddingGemma 2 (`embeddinggemma-2`) via `POST /v2/embeddings` |
| Today's Shape | Sarvam `sarvam-105b` with reasoning + structured output |
| HTTP | Native `fetch` (no SDK) |
| Fonts | Instrument Serif, Manrope, JetBrains Mono via `next/font` |

---

## Quick start

**Requirements:** Node.js 20.9 or newer, and a Sarvam AI API key.

```bash
npm install
cp .env.example .env.local
# Open .env.local and replace your_key_here with your Sarvam API key
npm run dev
```

On Windows PowerShell:

```powershell
npm install
Copy-Item .env.example .env.local
notepad .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), choose a language, type a thought, and press **Hold it up to the mirror**.

### Environment

| Variable | Required | Description |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Server-side Sarvam AI key. Read only in API routes; never exposed to the browser. |
| `SARVAM_API_BASE_URL` | No | Dev-only override for pointing at a local mock. Defaults to `https://api.sarvam.ai`. |

`.env.local` is git-ignored. `.env.example` contains only the placeholder:

```dotenv
SARVAM_API_KEY=your_key_here
```

If the key is missing, the UI shows a clear setup message instead of failing silently.

---

## How it works

1. The browser sends the thought to `/api/prism` and `/api/embed` **in parallel**.
2. `/api/prism` asks Sarvam Prism three typed questions about the thought plus recent session context and the rolling Atlas.
3. `/api/embed` returns a 768-dim unit-length vector for the thought.
4. The browser retrieves the top 2 similar past moments from the local vault using dot product (cosine similarity).
5. `/api/mirror` receives the thought, Prism signals, memories, recent turns, and up to 3 active goals. It builds a confidence-gated system prompt and calls `sarvam-105b-conversations` in JSON mode (`max_tokens: 550`).
6. The browser stores the turn, embedding, Prism signal, and updated rolling Atlas in `localStorage`.
7. If the reply includes an action proposal, the user can approve it: `draft` calls `/api/action`; `sprint` starts an inline Focus Sprint; `goal` / `idea` save to the local vault.
8. After one or more turns today, **Generate Today's Shape** calls `/api/shape` and persists the result locally.

### Confidence gate

- `atlas_layer` top probability threshold: **0.45** (uniform is 0.167).
- `ready_for_action` top probability threshold: **0.65**.
- `needsClarification = atlasTopProbability < 0.45 || readyForActionTopProbability < 0.65`.
- We gate on the **top probability**, never on Prism's `confidence` field.
- Confident turn → max 2 short grounded sentences + 1 sharp question.
- Uncertain turn → 1 clarifying question only.
- Atlas update: `0.6 * new + 0.4 * prev` when the layer is confident; `0.25 * new + 0.75 * prev` on low-confidence turns so the Atlas still moves lightly.

### Local vault

Key: `atman-blick:vault:v2` (migrates from `atman-blick:vault:v1` on first load)

```json
{
  "version": 2,
  "createdAt": "2026-12-26T09:00:00.000Z",
  "turns": [],
  "atlas": {
    "episodic_memory": 0.1667,
    "semantic_frameworks": 0.1667,
    "procedural_execution": 0.1667,
    "self_model_identity": 0.1667,
    "predictive_foresight": 0.1667,
    "social_resonance": 0.1667
  },
  "mentalLoad": 3.0,
  "readyForAction": 0.5,
  "shape": {
    "date": "2026-12-26",
    "generatedAt": "2026-12-26T18:00:00.000Z",
    "turnCount": 2,
    "language": "hinglish",
    "shape": {
      "reflection": "...",
      "deepMove": { "title": "...", "why": "...", "sourceQuote": "..." },
      "easyWin": { "title": "...", "why": "...", "sourceQuote": "..." },
      "dropToday": { "title": "...", "why": "...", "sourceQuote": "..." }
    },
    "checks": { "deepMove": false, "easyWin": false, "dropToday": false }
  },
  "goals": [
    {
      "id": "goal_...",
      "title": "Ship the portfolio site",
      "steps": [
        { "id": "step_1", "text": "Pick the 3 projects to feature", "done": false },
        { "id": "step_2", "text": "Write the hero and about copy", "done": false },
        { "id": "step_3", "text": "Publish and share the link with 2 people", "done": false }
      ],
      "createdAt": "2026-12-26T18:20:00.000Z",
      "status": "active"
    }
  ],
  "ideas": [
    {
      "id": "idea_...",
      "title": "A weekly ATMAN reflection newsletter",
      "note": "One question, one pattern, one tiny move — sent every Sunday.",
      "createdAt": "2026-12-26T18:25:00.000Z"
    }
  ],
  "completedSprints": {
    "count": 1,
    "recent": [
      {
        "id": "sprint_...",
        "title": "Start a 5-min focus sprint on the first two slides?",
        "step": "Outline the first 2 slides",
        "durationMinutes": 5,
        "completedAt": "2026-12-26T18:40:00.000Z"
      }
    ]
  }
}
```

Migration behavior:

- `loadVault()` reads v2 first; if missing/invalid, reads v1.
- v1 → v2 copies turns, Atlas, mental load, readiness, and shape; adds default `checks`; sets `goals: []`, `ideas: []`, `completedSprints: { count: 0, recent: [] }`.
- v2 is written before v1 is removed. If the write fails, v1 stays intact and the migrated state is used in memory.
- `clearVault()` removes both vault keys and `atman-blick:sprint:v1`.
- Active sprint state lives in `atman-blick:sprint:v1` so the timer can persist without rewriting the whole vault every second.

The vault keeps the latest 60 turns. Embeddings are rounded to 5 decimals before storage. If `localStorage` is unavailable or full, the app keeps working in memory for the session and shows a warning.

---

## API contracts

All routes return errors as:

```json
{ "error": "Human-readable message", "code": "machine_code", "requestId": "optional" }
```

### `POST /api/prism`

Request:

```json
{
  "thought": "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
  "language": "hinglish",
  "sessionContext": [
    {
      "thought": "I said yes again when I meant no.",
      "question": "What are you afraid would happen if you said no?"
    }
  ],
  "rollingAtlas": {
    "episodic_memory": 0.1667,
    "semantic_frameworks": 0.1667,
    "procedural_execution": 0.1667,
    "self_model_identity": 0.1667,
    "predictive_foresight": 0.1667,
    "social_resonance": 0.1667
  }
}
```

Response:

```json
{
  "atlasLayer": "predictive_foresight",
  "atlasProbabilities": {
    "episodic_memory": 0.12,
    "semantic_frameworks": 0.14,
    "procedural_execution": 0.16,
    "self_model_identity": 0.14,
    "predictive_foresight": 0.30,
    "social_resonance": 0.14
  },
  "atlasTopProbability": 0.30,
  "mentalLoad": 3.42,
  "mentalLoadTopProbability": 0.41,
  "readyForAction": false,
  "readyForActionProbability": 0.31,
  "readyForActionTopProbability": 0.69,
  "needsClarification": true,
  "gate": {
    "atlasThreshold": 0.45,
    "actionThreshold": 0.65,
    "atlasConfident": false,
    "loadConfident": false,
    "actionConfident": true
  },
  "usage": { "inputTokens": 420, "outputTokens": 0 }
}
```

Upstream call: `POST https://api.sarvam.ai/v2/systemone` with `model: "sarvam-prism"`, `state`, and `questions`. No `temperature`, `max_tokens`, or `stream`.

### `POST /api/mirror`

Request:

```json
{
  "thought": "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
  "language": "hinglish",
  "prism": {
    "atlasLayer": "predictive_foresight",
    "atlasTopProbability": 0.30,
    "mentalLoad": 3.42,
    "mentalLoadTopProbability": 0.41,
    "readyForAction": false,
    "readyForActionProbability": 0.31,
    "readyForActionTopProbability": 0.69,
    "needsClarification": true
  },
  "memories": [
    {
      "thought": "I said yes again when I meant no.",
      "question": "What are you afraid would happen if you said no?",
      "similarity": 0.78,
      "createdAt": "2026-12-25T18:20:00.000Z"
    }
  ],
  "recentTurns": [
    {
      "thought": "I said yes again when I meant no.",
      "question": "What are you afraid would happen if you said no?"
    }
  ],
  "goals": [
    {
      "id": "goal_...",
      "title": "Ship the portfolio site",
      "steps": [
        { "id": "step_1", "text": "Pick the 3 projects to feature", "done": false },
        { "id": "step_2", "text": "Write the hero and about copy", "done": false },
        { "id": "step_3", "text": "Publish and share the link with 2 people", "done": false }
      ],
      "createdAt": "2026-12-26T18:20:00.000Z"
    }
  ]
}
```

Response:

```json
{
  "reply": "What part of tomorrow's presentation is actually taking up the most space in your head right now?",
  "mode": "clarify",
  "action": null,
  "model": "sarvam-105b-conversations"
}
```

When confident, `action` may contain one grounded proposal:

```json
{
  "reply": "You keep calling it laziness, but the scroll started right after you imagined being judged. What would you try if the presentation couldn't define you?",
  "mode": "mirror",
  "action": {
    "id": "act_...",
    "kind": "sprint",
    "title": "Start a 5-min focus sprint on the first 2 slides?",
    "reason": "You said the deck is due tomorrow and you keep scrolling.",
    "groundedIn": "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
    "payload": {
      "step": "Outline the first 2 slides",
      "durationMinutes": 5,
      "options": [5, 15, 25]
    }
  },
  "model": "sarvam-105b-conversations"
}
```

Upstream call: `POST https://api.sarvam.ai/v2/chat/completions` with `model: "sarvam-105b-conversations"`, `max_tokens: 550`, `temperature: 0.6`, and `response_format: { "type": "json_object" }`. If JSON parsing fails, the route extracts the reply cleanly or falls back to plain text; raw JSON braces are never rendered in the UI. `groundedIn` is soft-checked: if it does not exact-match, the route falls back to the closest excerpt from the dump instead of dropping the action.

### `POST /api/action`

Executes an approved `draft` action. `sprint`, `goal`, and `idea` approvals are local-first and do not call this route.

Request:

```json
{
  "kind": "draft",
  "language": "hinglish",
  "thought": "I still haven't replied to Rohan about the project update.",
  "action": {
    "id": "act_...",
    "kind": "draft",
    "title": "Draft the follow-up message to Rohan in Hinglish?",
    "reason": "You said you still haven't replied to Rohan.",
    "groundedIn": "I still haven't replied to Rohan",
    "payload": {
      "recipient": "Rohan",
      "channel": "message",
      "intent": "Follow up on the project update and ask for two more days",
      "tone": "warm, direct, Hinglish",
      "language": "hinglish"
    }
  }
}
```

Response:

```json
{
  "actionId": "act_...",
  "kind": "draft",
  "draft": "Hi Rohan, quick follow-up on the project update — I'm still pulling a couple of details together. Can I send the full update by Wednesday?",
  "model": "sarvam-105b-conversations"
}
```

Upstream call: `POST https://api.sarvam.ai/v2/chat/completions` with `model: "sarvam-105b-conversations"`, `max_tokens: 300`, `temperature: 0.6`. Non-draft requests return `400 unsupported_action_kind`.

### `POST /api/embed`

Request:

```json
{ "text": "Kal presentation hai, par main aaj bhi scroll kar raha hoon." }
```

Response:

```json
{
  "embedding": [0.0061, 0.0338, 0.0432],
  "dimensions": 768,
  "model": "embeddinggemma-2",
  "usage": { "promptTokens": 18, "totalTokens": 18 }
}
```

Upstream call: `POST https://api.sarvam.ai/v2/embeddings` with `model: "embeddinggemma-2"` and `input: ["task: sentence similarity | query: <text>"]`. No `dimensions` field.

### `POST /api/shape`

Request:

```json
{
  "date": "2026-12-26",
  "language": "hinglish",
  "turns": [
    {
      "thought": "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
      "question": "What part of tomorrow's presentation is taking up the most space?",
      "createdAt": "2026-12-26T09:10:00.000Z",
      "prism": {
        "atlasLayer": "predictive_foresight",
        "atlasTopProbability": 0.52,
        "mentalLoad": 3.42,
        "readyForAction": false
      }
    }
  ],
  "atlas": {
    "episodic_memory": 0.12,
    "semantic_frameworks": 0.14,
    "procedural_execution": 0.18,
    "self_model_identity": 0.16,
    "predictive_foresight": 0.31,
    "social_resonance": 0.09
  },
  "mentalLoad": 3.42,
  "readyForAction": 0.31
}
```

Response:

```json
{
  "date": "2026-12-26",
  "language": "hinglish",
  "shape": {
    "reflection": "Aaj ka shape: you are not short on time; you are avoiding the moment of being seen unprepared.",
    "deepMove": {
      "title": "Rehearse only the first two minutes",
      "why": "The avoidance starts at the size of the whole deck.",
      "sourceQuote": "Kal presentation hai, par main aaj bhi scroll kar raha hoon."
    },
    "easyWin": {
      "title": "Open the deck and write one opening line",
      "why": "A two-minute entry point breaks the inertia without asking you to feel ready.",
      "sourceQuote": "Kal presentation hai, par main aaj bhi scroll kar raha hoon."
    },
    "dropToday": {
      "title": "The story that you should already feel prepared",
      "why": "Last-minute nerves are proof that it matters, not proof that you can't do it.",
      "sourceQuote": "Kal presentation hai, par main aaj bhi scroll kar raha hoon."
    }
  },
  "model": "sarvam-105b",
  "usage": { "promptTokens": 980, "completionTokens": 420, "reasoningTokens": 260 }
}
```

Upstream call: `POST https://api.sarvam.ai/v2/chat/completions` with `model: "sarvam-105b"`, `reasoning_effort: "low"`, `max_tokens: 1200`, `temperature: 0.4`, and a strict `json_schema` response format.

**Grounding rule:** every `sourceQuote` must be an exact substring of one of the user's dumps. If the first response fails validation, the route makes one repair call. If exact substring validation still fails, it falls back to the closest real excerpt from the user's dumps and returns `200` — the demo never crashes on a quote mismatch.

---

## The 6-Layer Brain Atlas

The Atlas is live in Phase 1. Prism classifies each turn across six layers; the browser keeps a rolling weighted average so the radar evolves smoothly.

| # | Layer | What it maps | Phase 1 signal | Phase 2 voice role |
| --- | --- | --- | --- | --- |
| 1 | **Episodic Memory** | Personal experiences as time-stamped events | Prism `atlas_layer` + local vault timestamps | Saaras transcribes voice dumps into timestamped entries |
| 2 | **Semantic Frameworks** | Concepts, knowledge, and interconnected meanings | Prism `atlas_layer` | Voice dumps add semantic context |
| 3 | **Procedural Execution** | How tasks are executed, automated, and optimized | Prism `atlas_layer` + `ready_for_action` | Pace and hesitation signals inform readiness |
| 4 | **Self-Model Identity** | Beliefs, values, traits, and the evolving sense of self | Prism `atlas_layer` + mirror questions | Spoken reflections via Bulbul |
| 5 | **Predictive Foresight** | Anticipating outcomes and simulating future possibilities | Prism `atlas_layer` + Today's Shape | Voice tone signals inform mental load |
| 6 | **Social Resonance** | Emotional attunement, influence, and collective alignment | Prism `atlas_layer` + local memory echoes | Saaras + Bulbul + Prism attunement |

### Phase 2 — planned, not yet wired

- **Voice brain-dump** via `saaras:v4` with `mode="verbatim"` and word timestamps.
- **Speaking pace / hesitation signals** fed into Prism `state.voice_signals`.
- **Spoken replies** via `bulbul:v4-flash`.
- Odia uses `od-IN` for Saaras REST and Bulbul TTS; Hinglish maps to `hi-IN`; English maps to `en-IN`.

---

## Project structure

```text
atman-blick/
├─ app/
│  ├─ api/
│  │  ├─ action/route.ts     # approved draft execution
│  │  ├─ embed/route.ts      # EmbeddingGemma 2
│  │  ├─ mirror/route.ts     # sarvam-105b-conversations + action proposal
│  │  ├─ prism/route.ts      # Sarvam Prism decisions
│  │  └─ shape/route.ts      # sarvam-105b reasoning + JSON schema
│  ├─ globals.css
│  ├─ icon.svg
│  ├─ layout.tsx
│  └─ page.tsx
├─ components/
│  ├─ ActionCard.tsx
│  ├─ AtlasPanel.tsx
│  ├─ BinduMark.tsx
│  ├─ BrainAtlas.tsx
│  ├─ FocusSprint.tsx
│  ├─ LanguageSelect.tsx
│  ├─ MirrorConsole.tsx
│  ├─ TodaysShape.tsx
│  ├─ VaultControls.tsx
│  └─ WorkspaceDrawer.tsx
├─ lib/
│  ├─ atlas.ts
│  ├─ languages.ts
│  ├─ prompts.ts
│  ├─ sarvam.ts
│  ├─ sprint.ts
│  ├─ types.ts
│  ├─ validation.ts
│  └─ vault.ts
├─ scripts/
│  └─ smoke-local.mjs
├─ .env.example
├─ .gitignore
├─ next.config.ts
├─ package.json
├─ postcss.config.mjs
├─ README.md
└─ tsconfig.json
```

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local dev server at `http://localhost:3000` |
| `npm run build` | Production build and TypeScript check |
| `npm run start` | Serve the production build |
| `npm run smoke` | Hit the five local API routes with a real key and verify contracts |

`npm run smoke` requires `npm run dev` to be running in another terminal.

---

## Privacy and limits

- **Local-first.** Brain-dumps, embeddings, Atlas state, Today's Shape, Goals, Ideas, and completed sprints live in this browser's `localStorage`. There is no server database, no account, and no analytics.
- **Server-side key.** `SARVAM_API_KEY` is read only in API routes and is never sent to the browser.
- **Not therapy or medical advice.** ATMAN-Blick is an experimental reflection demo. It is not a clinician, crisis service, or substitute for professional care.
- **If you are in immediate danger**, contact your local emergency services (112 in India) or a trusted person nearby. You do not have to sit with that alone.

---

Built for [withatman.in](https://withatman.in). Every brain has a shape.
