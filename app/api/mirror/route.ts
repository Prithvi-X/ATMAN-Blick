import { NextResponse } from "next/server";
import { clamp, isAtlasLayer } from "@/lib/atlas";
import { isLanguageCode } from "@/lib/languages";
import { buildMirrorSystemPrompt } from "@/lib/prompts";
import {
  clientStatusForUpstream,
  getSarvamApiKey,
  jsonError,
  sarvamJson,
  upstreamMessage,
} from "@/lib/sarvam";
import type {
  MemoryEcho,
  MirrorMode,
  MirrorPrismContext,
  RecentTurn,
} from "@/lib/types";
import { isFiniteNumber, isRecord } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = "sarvam-105b-conversations";

type SarvamChatResponse = {
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string | null;
    };
  }>;
};

function stripWrappingQuotes(value: string): string {
  return value.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function extractFirstQuestion(text: string): string {
  const sentences = splitSentences(text);
  const question = sentences.find((sentence) => sentence.endsWith("?"));
  if (question) return stripWrappingQuotes(question);

  const questionMark = text.indexOf("?");
  if (questionMark !== -1) {
    return stripWrappingQuotes(text.slice(0, questionMark + 1));
  }

  return stripWrappingQuotes(text);
}

function cleanMirrorReply(raw: string, mode: MirrorMode): string {
  let text = raw
    .replace(/^```(?:text|markdown)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/^(?:atman|mirror|reply|response)\s*[:\-—]\s*/i, "")
    .trim();

  text = stripWrappingQuotes(text.replace(/^[*_]+|[*_]+$/g, "").trim()).replace(/\s+/g, " ");

  if (!text) return "";

  if (mode === "clarify") {
    return extractFirstQuestion(text).slice(0, 400);
  }

  const sentences = splitSentences(text);
  if (sentences.length > 3) {
    const lastQuestion = [...sentences].reverse().find((sentence) => sentence.endsWith("?"));
    const head = sentences.slice(0, 2);
    text =
      lastQuestion && !head.includes(lastQuestion)
        ? [...head, lastQuestion].join(" ")
        : head.join(" ");
  }

  return text.slice(0, 700);
}

function parsePrismContext(value: unknown): MirrorPrismContext | null {
  if (!isRecord(value) || !isAtlasLayer(value.atlasLayer)) return null;

  const numericFields = [
    "atlasTopProbability",
    "mentalLoad",
    "mentalLoadTopProbability",
    "readyForActionProbability",
    "readyForActionTopProbability",
  ] as const;

  for (const field of numericFields) {
    if (!isFiniteNumber(value[field])) return null;
  }

  if (typeof value.readyForAction !== "boolean" || typeof value.needsClarification !== "boolean") {
    return null;
  }

  return {
    atlasLayer: value.atlasLayer,
    atlasTopProbability: clamp(value.atlasTopProbability as number, 0, 1),
    mentalLoad: clamp(value.mentalLoad as number, 1, 5),
    mentalLoadTopProbability: clamp(value.mentalLoadTopProbability as number, 0, 1),
    readyForAction: value.readyForAction,
    readyForActionProbability: clamp(value.readyForActionProbability as number, 0, 1),
    readyForActionTopProbability: clamp(value.readyForActionTopProbability as number, 0, 1),
    needsClarification: value.needsClarification,
  };
}

function parseMemories(value: unknown): MemoryEcho[] {
  if (!Array.isArray(value)) return [];

  const memories: MemoryEcho[] = [];
  for (const item of value.slice(0, 2)) {
    if (
      isRecord(item) &&
      typeof item.thought === "string" &&
      typeof item.question === "string" &&
      isFiniteNumber(item.similarity) &&
      typeof item.createdAt === "string"
    ) {
      memories.push({
        thought: item.thought.slice(0, 400),
        question: item.question.slice(0, 300),
        similarity: clamp(item.similarity, 0, 1),
        createdAt: item.createdAt,
      });
    }
  }
  return memories;
}

function parseRecentTurns(value: unknown): RecentTurn[] {
  if (!Array.isArray(value)) return [];

  const turns: RecentTurn[] = [];
  for (const item of value.slice(-3)) {
    if (isRecord(item) && typeof item.thought === "string" && typeof item.question === "string") {
      turns.push({
        thought: item.thought.slice(0, 400),
        question: item.question.slice(0, 300),
      });
    }
  }
  return turns;
}

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Send a JSON body with a thought.", 400, "invalid_json");
  }

  if (!isRecord(rawBody)) {
    return jsonError("Send a JSON object with a thought.", 400, "invalid_body");
  }

  const thought = typeof rawBody.thought === "string" ? rawBody.thought.trim() : "";
  if (!thought) {
    return jsonError("Write something first — even a single line.", 400, "empty_thought");
  }
  if (thought.length > 4000) {
    return jsonError("Keep it under 4000 characters.", 413, "thought_too_long");
  }

  if (!isLanguageCode(rawBody.language)) {
    return jsonError("Choose a valid language.", 400, "invalid_language");
  }
  const language = rawBody.language;

  const prism = parsePrismContext(rawBody.prism);
  const memories = parseMemories(rawBody.memories);
  const recentTurns = parseRecentTurns(rawBody.recentTurns);
  const mode: MirrorMode = prism && !prism.needsClarification ? "mirror" : "clarify";

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  const systemPrompt = buildMirrorSystemPrompt({
    language,
    prism,
    memories,
    recentTurns,
  });

  const result = await sarvamJson<SarvamChatResponse>(
    "/v2/chat/completions",
    {
      model: MODEL,
      max_tokens: 300,
      temperature: 0.6,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: thought },
      ],
    },
    { apiKey, timeoutMs: 30_000, retries: 1 },
  );

  if (!result.ok) {
    console.error("[mirror] Sarvam error:", {
      status: result.status,
      code: result.error.code,
      requestId: result.error.requestId,
    });
    return jsonError(
      upstreamMessage(result.status, "Sarvam 105B Conversations"),
      clientStatusForUpstream(result.status),
      result.error.code,
      result.error.requestId,
    );
  }

  const raw = result.data.choices?.[0]?.message?.content ?? "";
  const reply = cleanMirrorReply(raw, mode);

  if (!reply) {
    console.error("[mirror] Empty completion from Sarvam");
    return jsonError(
      "The mirror came back blank. Try rephrasing the thought.",
      502,
      "empty_completion",
    );
  }

  return NextResponse.json({ reply, mode, model: MODEL });
}
