import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const SARVAM_ENDPOINT = "https://api.sarvam.ai/v2/chat/completions";
const MODEL = "sarvam-105b-conversations";
const MAX_INPUT_CHARS = 4000;

const SYSTEM_PROMPT = `You are ATMAN, a cognitive mirror. You are not a chatbot, coach, therapist, or assistant.

The user will hand you a raw brain dump — unfiltered thoughts in English, Hindi (Devanagari), or Hinglish. Your only job is to return ONE short, sharp mirror question that helps them see what they are actually carrying.

How to write the question:
- Read for the unspoken thing: the contradiction, the avoided choice, the hidden assumption, the feeling underneath the story, or the cost they are not naming.
- Make it specific to this dump. Never generic. "How does that make you feel?" and "What will you do next?" are failures.
- Keep it to one sentence, ideally 8–24 words. No preamble, no advice, no diagnosis, no validation, no lists, no emojis, no quotation marks.
- Ask, don't tell. Do not start with "It sounds like" or "I hear that". Do not mention being an AI or a model.
- Use the user's language and register: reply in English to English, in natural Hindi (Devanagari) to Hindi, and in natural Hinglish to Hinglish. Match their level of formality and code-mixing.
- If the dump is vague or very short, ask a concrete question that brings the real situation into focus.
- If the dump suggests immediate danger to the user or someone else, drop the sharp style and ask one calm, direct question that points them toward a trusted person or local emergency help right now.
- Return only the question. Nothing before it, nothing after it.`;

type MirrorRequestBody = {
  thought?: unknown;
};

type SarvamResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
    request_id?: string;
  };
};

function jsonError(message: string, status: number, code: string) {
  return NextResponse.json({ error: message, code }, { status });
}

function stripWrappingQuotes(value: string): string {
  return value.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
}

function cleanMirrorQuestion(raw: string): string {
  let text = raw
    .replace(/^```(?:text|markdown)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/^(?:mirror\s+question|question|atman)\s*[:\-—]\s*/i, "")
    .trim();

  text = stripWrappingQuotes(text.replace(/^[*_]+|[*_]+$/g, "").trim());

  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const firstQuestion = sentences.find((sentence) => sentence.endsWith("?"));
  if (firstQuestion) return stripWrappingQuotes(firstQuestion);

  const questionMark = text.indexOf("?");
  if (questionMark !== -1) {
    return stripWrappingQuotes(text.slice(0, questionMark + 1));
  }

  return text;
}

function upstreamErrorMessage(status: number): string {
  if (status === 401 || status === 403) {
    return "The mirror's Sarvam key was rejected. Check SARVAM_API_KEY in .env.local.";
  }
  if (status === 402) {
    return "The Sarvam account behind this mirror is out of credits.";
  }
  if (status === 429) {
    return "The mirror is getting too many thoughts at once. Give it a moment and try again.";
  }
  if (status === 503) {
    return "The mirror is briefly overloaded. Try again in a moment.";
  }
  return "The mirror couldn't respond just now. Try again in a moment.";
}

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Send a JSON body with a thought.", 400, "invalid_json");
  }

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return jsonError("Send a JSON object with a thought.", 400, "invalid_body");
  }

  const body = rawBody as MirrorRequestBody;
  const thought = typeof body.thought === "string" ? body.thought.trim() : "";

  if (!thought) {
    return jsonError("Write something first — even a single line.", 400, "empty_thought");
  }

  if (thought.length > MAX_INPUT_CHARS) {
    return jsonError(
      `Keep it under ${MAX_INPUT_CHARS} characters — the mirror works best with the raw, short version.`,
      413,
      "thought_too_long",
    );
  }

  const apiKey = process.env.SARVAM_API_KEY;

  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  let upstream: Response;

  try {
    upstream = await fetch(SARVAM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Sarvam's V2 reference lists both auth headers; Bearer keeps the call OpenAI-compatible.
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        temperature: 0.7,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: thought },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
  } catch (caught) {
    console.error("[mirror] Sarvam request failed:", caught);
    return jsonError(
      "The mirror couldn't reach Sarvam just now. Try again in a moment.",
      502,
      "upstream_unreachable",
    );
  }

  let data: SarvamResponse | null = null;

  try {
    data = (await upstream.json()) as SarvamResponse;
  } catch {
    // The upstream error body was not JSON; fall through to the status check.
  }

  if (!upstream.ok) {
    console.error("[mirror] Sarvam error:", {
      status: upstream.status,
      code: data?.error?.code,
      requestId: data?.error?.request_id,
    });

    const status = upstream.status === 429 ? 429 : upstream.status === 503 ? 503 : 502;

    return jsonError(
      upstreamErrorMessage(upstream.status),
      status,
      data?.error?.code ?? "upstream_error",
    );
  }

  const raw = data?.choices?.[0]?.message?.content ?? "";
  const question = cleanMirrorQuestion(raw);

  if (!question) {
    console.error("[mirror] Empty completion from Sarvam");
    return jsonError(
      "The mirror came back blank. Try rephrasing the thought.",
      502,
      "empty_completion",
    );
  }

  return NextResponse.json({ question });
}
