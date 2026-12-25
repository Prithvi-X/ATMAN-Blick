# ATMAN-Blick

> **Your brain is not broken. Modern AI was built for a ghost: the "Average Human Brain."**

**ATMAN-Blick** (*Blick*: a brief, unfiltered glance) is a live, multilingual **Cognitive Mirror**—the open sandbox of [**ĀTMAN**](https://withatman.in), India's sovereign cognitive operating system.

Most AI tools are built to **answer** you. Personality tests are built to **label** you. Both force nonlinear, multilingual minds into flat English boxes.

**ATMAN-Blick does the opposite.** You don't fill out a form, and you don't polish your words. You brain-dump raw, unstructured thoughts in **English, Hindi, Hinglish, or Indian languages**—and ATMAN-Blick reflects *how* your mind actually moves in real time, mapping your live cognition across a **6-Layer Brain Atlas**.

---

## Why This Exists

1. **The Anti-Chatbot:** Chatbots rush to solve, preach, or summarize. ATMAN-Blick holds up a mirror—replying with one sharp, calibrated question in your exact language and register.
2. **The Vanity Mirror Rejection:** Static personality quizzes fail because people subconsciously perform. ATMAN-Blick ingests raw, unfiltered thought streams and scores underlying cognitive signals probabilistically.
3. **Built for How India Actually Thinks:** Indian minds don't think in sterile textbook English—they think in code-mixed Hinglish, pauses, shifts in tone, and regional nuance. That requires native Indian AI infrastructure at the core, not a Western wrapper.
4. **Local Vault Sovereignty:** Zero login wall. Zero ad trackers. Your raw thoughts stay in your browser's local vault—never sold, never used to build a surveillance profile.

---

## Architecture — Sarvam AI as the Cognitive Nervous System

ATMAN-Blick is engineered around **Sarvam AI's full stack**, where each model performs a distinct cognitive function rather than a single monolithic prompt:

```text
  [ Raw User Thought: Text / Voice in English, Hindi, Hinglish, Indic ]
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
         ┌────────────────────┐      ┌──────────────────────┐
         │   Saaras v4 (STT)  │      │   Sarvam Prism       │
         │  verbatim mode:    │      │  (/v2/systemone)     │
         │  preserves pauses  │      │  Real-time 6-Layer   │
         │  & raw code-mixing │      │  Brain Atlas scores  │
         └─────────┬──────────┘      └──────────┬───────────┘
                   │                            │
                   ▼                            ▼
     ┌───────────────────────────┐   ┌──────────────────────┐
     │  Sarvam 105B Conversations│   │  Live Brain Atlas UI │
     │  Zero-lag Socratic Mirror │   │  6-Node Cognitive    │
     │  (matches user register)  │   │  Telemetry Map       │
     └─────────────┬─────────────┘   └──────────┬───────────┘
                   │                            │
         ┌─────────┴──────────┐                 │
         ▼                    ▼                 ▼
  ┌──────────────┐   ┌──────────────────────────────────────┐
  │ Bulbul v4    │   │  Sarvam 105B (Reasoning Engine)      │
  │ Flash (TTS)  │   │  Synthesizes final "Brain Shape"     │
  │ Calm Indic   │   │  Snapshot & Cognitive Pattern Card   │
  │ voice reply  │   └──────────────────────────────────────┘
  └──────────────┘
```

---

## Sarvam AI Stack & Build Status

| Cognitive Function | Sarvam Product | Model / Endpoint | Status |
|---|---|---|---|
| **Socratic Mirror Engine** | Sarvam 105B + Token Factory | `sarvam-105b-conversations` (`POST /v2/chat/completions`) | **Live (Day 1)** |
| **Live 6-Layer Brain Atlas** | Sarvam Prism (Decisions API) | `sarvam-prism` (`POST /v2/systemone`) | **In Progress (Day 2)** |
| **Verbatim Voice Brain-Dump** | Saaras v4 | `saaras:v4` (`mode="verbatim"`) | **Planned (Day 3)** |
| **Spoken Mirror Presence** | Bulbul v4 Flash | `bulbul:v4-flash` | **Planned (Day 3)** |
| **Deep Brain Shape Synthesis** | Sarvam 105B (Reasoning) | `sarvam-105b` (128K context) | **Planned (Day 4)** |

---

## The 6-Layer Brain Atlas

As you speak or write, **Sarvam Prism** scores each unfiltered turn across six structural dimensions of cognition (using deterministic probability distributions rather than hallucinated LLM tags):

1. **Episodic Memory** — Lived moments, narrative recall, time-anchored context
2. **Semantic Frameworks** — Abstract concepts, mental models, first-principles connections
3. **Procedural Execution** — Systems, workflows, how ideas turn into action
4. **Self-Model Identity** — Values, internal tension, self-perception, beliefs
5. **Predictive Foresight** — Simulation, future scenarios, risk and pattern anticipation
6. **Social Resonance** — Relational dynamics, empathy, emotional attunement

At the end of a 60-second session, **ATMAN-Blick** collapses these signals into a shareable **Brain Shape Snapshot**—showing you *how* your mind just moved, not a generic label.

---

## Run Locally

```bash
git clone https://github.com/Prithvi-X/ATMAN-Blick.git
cd ATMAN-Blick
npm install
cp .env.example .env.local
```

Add your Sarvam Indus API key to `.env.local`:

```env
SARVAM_API_KEY=your_sarvam_api_key_here
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` — zero login required. Try brain-dumping in English, Hindi, or Hinglish.

---

## Built For

* **Track:** Open Initiative — Sarvam AI Year-End Hackathon (Dec 25–30, 2026)
* **Origin:** Public experimental sandbox for [**ĀTMAN**](https://withatman.in) — *Every brain has a shape.*
* **Disclaimer:** ATMAN-Blick is an experimental cognitive mirror, not therapy or medical advice.

Origin: Public experimental sandbox for ĀTMAN — Every brain has a shape.
Disclaimer: ATMAN-Blick is an experimental cognitive mirror, not therapy or medical advice.
