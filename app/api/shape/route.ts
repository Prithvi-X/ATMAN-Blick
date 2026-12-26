import { NextResponse } from "next/server";
import { clamp, isAtlasLayer, isAtlasVector, normalizeAtlas } from "@/lib/atlas";
import { isLanguageCode } from "@/lib/languages";
import { TODAY_SHAPE_SCHEMA, TODAY_SHAPE_SYSTEM_PROMPT } from "@/lib/prompts";
import {
  clientStatusForUpstream,
  getSarvamApiKey,
  jsonError,
  sarvamJson,
  upstreamMessage,
  type SarvamResult,
} from "@/lib/sarvam";
import type {
  ApiError,
  MirrorPrismContext,
  ShapeResponse,
  ShapeTurnInput,
  TodayShape,
} from "@/lib/types";
import {
  groundShape,
  isFiniteNumber,
  isRecord,
  shapeNeedsRepair,
  validateShapeStructure,
} from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "sarvam-105b";

type SarvamChatResponse = {
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    completion_tokens_details?: {
      reasoning_tokens?: number;
    };
  };
};

type ParsedShape =
  | {
      ok: true;
      shape: TodayShape;
      raw: string;
      usage: ShapeResponse["usage"];
    }
  | {
      ok: false;
      reason: string;
      raw: string;
      upstream?: { status: number; error: ApiError };
    };

function istDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value ?? "2026";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

function stripCodeFence(raw: string): string {
  return raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function extractUsage(data: SarvamChatResponse): ShapeResponse["usage"] {
  return {
    promptTokens: isFiniteNumber(data.usage?.prompt_tokens) ? data.usage.prompt_tokens : 0,
    completionTokens: isFiniteNumber(data.usage?.completion_tokens)
      ? data.usage.completion_tokens
      : 0,
    reasoningTokens: isFiniteNumber(data.usage?.completion_tokens_details?.reasoning_tokens)
      ? data.usage.completion_tokens_details.reasoning_tokens
      : 0,
  };
}

function parseShapeResult(result: SarvamResult<SarvamChatResponse>): ParsedShape {
  if (!result.ok) {
    return {
      ok: false,
      reason: "upstream",
      raw: "",
      upstream: { status: result.status, error: result.error },
    };
  }

  const choice = result.data.choices?.[0];
  const raw = choice?.message?.content ?? "";

  if (!raw.trim()) {
    return {
      ok: false,
      reason:
        choice?.finish_reason === "length"
          ? "The response was cut off before the JSON was complete."
          : "The response was empty.",
      raw,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFence(raw));
  } catch {
    return { ok: false, reason: "The response was not valid JSON.", raw };
  }

  const validated = validateShapeStructure(parsed);
  if (!validated.ok) {
    return { ok: false, reason: validated.reason, raw };
  }

  return {
    ok: true,
    shape: validated.shape,
    raw,
    usage: extractUsage(result.data),
  };
}

async function requestShape(
  apiKey: string,
  context: unknown,
  repair?: { previous: string; reason: string },
) {
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: TODAY_SHAPE_SYSTEM_PROMPT },
    { role: "user", content: JSON.stringify(context) },
  ];

  if (repair) {
    if (repair.previous.trim()) {
      messages.push({ role: "assistant", content: repair.previous.slice(0, 4000) });
    }
    messages.push({
      role: "user",
      content: `Your previous JSON failed validation: ${repair.reason}. Return a corrected JSON object matching the schema. Every sourceQuote must be an exact substring of one of the user's dumps, in the original language.`,
    });
  }

  return sarvamJson<SarvamChatResponse>(
    "/v2/chat/completions",
    {
      model: MODEL,
      reasoning_effort: "low",
      max_tokens: 1200,
      temperature: 0.4,
      messages,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "today_shape",
          strict: true,
          schema: TODAY_SHAPE_SCHEMA,
        },
      },
    },
    { apiKey, timeoutMs: 55_000, retries: 0 },
  );
}

function parseTurns(value: unknown): ShapeTurnInput[] {
  if (!Array.isArray(value)) return [];

  const turns: ShapeTurnInput[] = [];

  for (const item of value.slice(-8)) {
    if (
      !isRecord(item) ||
      typeof item.thought !== "string" ||
      typeof item.question !== "string"
    ) {
      continue;
    }

    const thought = item.thought.trim();
    const question = item.question.trim();
    if (!thought || !question) continue;

    let prism: Partial<MirrorPrismContext> | null = null;
    if (isRecord(item.prism) && isAtlasLayer(item.prism.atlasLayer)) {
      prism = {
        atlasLayer: item.prism.atlasLayer,
        ...(isFiniteNumber(item.prism.atlasTopProbability)
          ? { atlasTopProbability: clamp(item.prism.atlasTopProbability, 0, 1) }
          : {}),
        ...(isFiniteNumber(item.prism.mentalLoad)
          ? { mentalLoad: clamp(item.prism.mentalLoad, 1, 5) }
          : {}),
        ...(typeof item.prism.readyForAction === "boolean"
          ? { readyForAction: item.prism.readyForAction }
          : {}),
      };
    }

    turns.push({
      thought: thought.slice(0, 4000),
      question: question.slice(0, 700),
      ...(typeof item.createdAt === "string" ? { createdAt: item.createdAt } : {}),
      prism,
    });
  }

  return turns;
}

function shapeResponse(
  date: string,
  language: ShapeResponse["language"],
  shape: TodayShape,
  usage: ShapeResponse["usage"],
) {
  return NextResponse.json({
    date,
    language,
    shape,
    model: MODEL,
    usage,
  } satisfies ShapeResponse);
}

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Send a JSON body with today's turns.", 400, "invalid_json");
  }

  if (!isRecord(rawBody)) {
    return jsonError("Send a JSON object with today's turns.", 400, "invalid_body");
  }

  const date =
    typeof rawBody.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawBody.date)
      ? rawBody.date
      : istDateString();

  if (!isLanguageCode(rawBody.language)) {
    return jsonError("Choose a valid language.", 400, "invalid_language");
  }
  const language = rawBody.language;

  const turns = parseTurns(rawBody.turns);
  if (turns.length === 0) {
    return jsonError(
      "Write at least one thought today before generating Today's Shape.",
      400,
      "no_turns",
    );
  }

  const dumps = turns.map((turn) => turn.thought);
  const atlas = isAtlasVector(rawBody.atlas) ? normalizeAtlas(rawBody.atlas) : undefined;
  const mentalLoad = isFiniteNumber(rawBody.mentalLoad)
    ? clamp(rawBody.mentalLoad, 1, 5)
    : undefined;
  const readyForAction = isFiniteNumber(rawBody.readyForAction)
    ? clamp(rawBody.readyForAction, 0, 1)
    : undefined;

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  const context = {
    date,
    language,
    ...(atlas ? { atlas } : {}),
    ...(mentalLoad !== undefined ? { mentalLoad } : {}),
    ...(readyForAction !== undefined ? { readyForAction } : {}),
    turns,
  };

  const first = parseShapeResult(await requestShape(apiKey, context));

  if (first.ok) {
    if (!shapeNeedsRepair(first.shape, dumps)) {
      return shapeResponse(date, language, first.shape, first.usage);
    }

    const repaired = parseShapeResult(
      await requestShape(apiKey, context, {
        previous: first.raw,
        reason:
          "One or more sourceQuote values are not exact substrings of the user's dumps.",
      }),
    );

    if (repaired.ok) {
      return shapeResponse(date, language, groundShape(repaired.shape, dumps), repaired.usage);
    }

    // The repair call failed or came back malformed. Never crash the demo:
    // ground the first valid shape with the closest real excerpts.
    return shapeResponse(date, language, groundShape(first.shape, dumps), first.usage);
  }

  if (first.upstream) {
    console.error("[shape] Sarvam error:", {
      status: first.upstream.status,
      code: first.upstream.error.code,
      requestId: first.upstream.error.requestId,
    });
    return jsonError(
      upstreamMessage(first.upstream.status, "Sarvam 105B"),
      clientStatusForUpstream(first.upstream.status),
      first.upstream.error.code,
      first.upstream.error.requestId,
    );
  }

  const repaired = parseShapeResult(
    await requestShape(apiKey, context, {
      previous: first.raw,
      reason: first.reason,
    }),
  );

  if (repaired.ok) {
    return shapeResponse(date, language, groundShape(repaired.shape, dumps), repaired.usage);
  }

  if (repaired.upstream) {
    console.error("[shape] Sarvam error on repair:", {
      status: repaired.upstream.status,
      code: repaired.upstream.error.code,
      requestId: repaired.upstream.error.requestId,
    });
    return jsonError(
      upstreamMessage(repaired.upstream.status, "Sarvam 105B"),
      clientStatusForUpstream(repaired.upstream.status),
      repaired.upstream.error.code,
      repaired.upstream.error.requestId,
    );
  }

  console.error("[shape] Malformed response after repair:", repaired.reason);
  return jsonError(
    "Today's Shape came back malformed. Try again in a moment.",
    502,
    "shape_invalid",
  );
}
