# ATMAN-Blick

> **Blick**, _n._ — a glance; the look that catches what was already there.

A lightweight, dark-mode **cognitive mirror** demo for [withatman.in](https://withatman.in). No login, no chat history, no dashboard. One brain-dump box in; one sharp mirror question out.

ATMAN-Blick is not a chatbot. It does not coach, console, diagnose, or hand out a five-step plan. It reads the raw thought — in English, Hindi, or Hinglish — and returns a single question aimed at the contradiction, avoidance, or assumption underneath it.

---

## What is in this first commit

- **Editorial console UI** — a dark, minimal single-page interface built with Next.js App Router and Tailwind CSS v4.
- **One brain-dump input** — plain textarea, 4,000-character limit, word count, `Ctrl/Cmd + Enter` to submit, and three example thoughts (English, Hinglish, Hindi).
- **Live mirror area** — idle, reading, reflected, and error states; the response is rendered as one large editorial question with a copy button.
- **One backend route** — `POST /api/mirror` calls Sarvam AI's Token Factory V2 endpoint with `sarvam-105b-conversations` and `max_tokens: 300`.
- **Zero persistence** — no database, no auth, no cookies, no analytics. Refresh and the page forgets.
- **Minimal dependencies** — Next.js, React, Tailwind CSS, TypeScript. The Sarvam call uses plain `fetch`.

---

## Stack

| Piece | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19 + Tailwind CSS v4 |
| Language | TypeScript |
| Model | Sarvam `sarvam-105b-conversations` via Token Factory V2 |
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

Open [http://localhost:3000](http://localhost:3000), type a thought, and press **Hold it up to the mirror**.

### Environment

| Variable | Required | Description |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Server-side Sarvam AI key. Read only in `app/api/mirror/route.ts`; never exposed to the browser. |

`.env.local` is git-ignored. `.env.example` contains only the placeholder:

```dotenv
SARVAM_API_KEY=your_key_here
```

If the key is missing, the UI shows a clear setup message instead of failing silently.

---

## How it works

1. The browser sends `{ "thought": "..." }` to `POST /api/mirror`.
2. The route validates the input and reads `process.env.SARVAM_API_KEY` on the server.
3. It calls `POST https://api.sarvam.ai/v2/chat/completions` with:
   - `Authorization: Bearer <SARVAM_API_KEY>`
   - `model: "sarvam-105b-conversations"`
   - `max_tokens: 300`
   - a system prompt that forces one specific mirror question in the user's language and register.
4. The response is cleaned down to a single question and returned as `{ "question": "..." }`.
5. The console renders it in the live mirror area. Nothing is saved.

### API contract

```http
POST /api/mirror
Content-Type: application/json

{ "thought": "I said yes again when I meant no." }
```

```json
{ "question": "What are you afraid would happen if you said no?" }
```

Errors return `{ "error": "...", "code": "..." }` with an appropriate status:

| Status | When |
| --- | --- |
| `400` | Missing, empty, or invalid JSON body |
| `413` | Thought is longer than 4,000 characters |
| `429` | Sarvam rate limit |
| `502` | Sarvam request failed, was rejected, or returned an empty completion |
| `503` | `SARVAM_API_KEY` is missing, or Sarvam is briefly overloaded |

### The mirror prompt

The system prompt lives in `app/api/mirror/route.ts`. Its rules:

- Return **one** question, ideally 8–24 words. No preamble, advice, diagnosis, lists, emojis, or quotation marks.
- Look for the unspoken thing: the contradiction, the avoided choice, the hidden assumption, the feeling underneath the story, or the cost not being named.
- Mirror the user's language and register: English → English, Hindi → natural Hindi (Devanagari), Hinglish → natural Hinglish.
- If the dump is vague, ask a concrete question that brings the real situation into focus.
- If the dump signals immediate danger, drop the sharp style and ask one calm, direct question that points toward a trusted person or local emergency help.

---

## Roadmap: the 6-Layer Brain Atlas

The mirror question is the first surface. The larger ATMAN idea is a **living Brain Atlas** — a structural blueprint of how a particular mind remembers, frames, executes, sees itself, anticipates, and relates.

This first commit ships only the mirror. The six layers below are the planned architecture, mapped to Sarvam's speech, decision, and language models.

| # | Layer | What it maps | Planned Sarvam role |
| --- | --- | --- | --- |
| 1 | **Episodic Memory** | Personal experiences as time-stamped events | **Saaras** (`saaras:v4`) transcribes voice dumps into timestamped entries; `sarvam-105b-conversations` tags people, places, and themes. |
| 2 | **Semantic Frameworks** | Concepts, knowledge, and their interconnected meanings | `sarvam-105b-conversations` extracts concepts and links; **Prism** (`/v2/systemone`) scores salience and ambiguity with calibrated choices. |
| 3 | **Procedural Execution** | How tasks are executed, automated, and optimized | **Prism** picks the next cognitive move from candidate actions; `sarvam-105b-conversations` turns it into a small, concrete experiment. |
| 4 | **Self-Model Identity** | Beliefs, values, traits, and the evolving sense of self | **Prism** runs calibrated belief/value checks; `sarvam-105b-conversations` surfaces contradictions as mirror questions. |
| 5 | **Predictive Foresight** | Anticipating outcomes and simulating future possibilities | **Prism** scores likely outcomes and confidence; `sarvam-105b-conversations` simulates alternative paths. |
| 6 | **Social Resonance** | Emotional attunement, influence, and collective alignment | **Saaras** transcribes voice dumps, preserving pauses and self-corrections; **Bulbul** (`bulbul:v4-flash`) speaks the reflection back; **Prism** scores attunement. |

**Sarvam building blocks referenced above**

- **Sarvam Prism** — Sarvam's Decisions API (`POST /v2/systemone`) for calibrated yes/no, choice, and score outputs instead of free-form text.
- **Saaras** — Sarvam's speech-to-text model (`saaras:v4`), planned for voice brain dumps and spoken check-ins.
- **Bulbul** — Sarvam's text-to-speech model (`bulbul:v4-flash`), planned for speaking the mirror question back in the user's language.

> These three integrations are **planned, not wired in v0.1**. The current demo calls only `sarvam-105b-conversations` through Token Factory V2.

### Suggested sequence

1. **v0.1 — Mirror** (this commit): text in, one question out.
2. **v0.2 — Voice in**: Saaras turns voice dumps into text and timestamped episodes.
3. **v0.3 — Signals**: Prism adds calibrated labels and scores for themes, beliefs, and likely outcomes.
4. **v0.4 — Voice out**: Bulbul speaks the mirror question in the user's language.
5. **v1.0 — Atlas**: the six layers become a visible, user-owned map of how their mind works.

---

## Project structure

```text
atman-blick/
├─ app/
│  ├─ api/
│  │  └─ mirror/
│  │     └─ route.ts        # POST /api/mirror → Sarvam Token Factory V2
│  ├─ globals.css           # Tailwind v4 theme, grain, grid, motion
│  ├─ icon.svg              # Bindu mark favicon
│  ├─ layout.tsx            # Fonts, metadata, viewport
│  └─ page.tsx              # Editorial home page
├─ components/
│  ├─ BinduMark.tsx         # Concentric-ring brand mark
│  └─ MirrorConsole.tsx     # Client-side brain dump + live mirror states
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

---

## Privacy and limits

- **No persistence.** ATMAN-Blick has no database, no accounts, no cookies, and no analytics. Your thought is held in browser state and sent to Sarvam for inference only.
- **Server-side key.** `SARVAM_API_KEY` is read only in the API route and is never sent to the browser.
- **Not therapy or medical advice.** ATMAN-Blick is an experimental reflection demo. It is not a clinician, crisis service, or substitute for professional care.
- **If you are in immediate danger**, contact your local emergency services (112 in India) or a trusted person nearby. You do not have to sit with that alone.

---

Built for [withatman.in](https://withatman.in). Every brain has a shape.
