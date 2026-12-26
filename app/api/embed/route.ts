import { NextResponse } from "next/server";
import {
  clientStatusForUpstream,
  getSarvamApiKey,
  jsonError,
  sarvamJson,
  upstreamMessage,
} from "@/lib/sarvam";
import { isFiniteNumber, isRecord } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 20;

const EMBEDDING_MODEL = "embeddinggemma-2";
const EMBEDDING_DIMENSIONS = 768;
const SIMILARITY_PREFIX = "task: sentence similarity | query: ";

type EmbeddingsApiResponse = {
  data?: Array<{
    index?: number;
    embedding?: unknown;
  }>;
  usage?: {
    prompt_tokens?: number;
    total_tokens?: number;
  };
};

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Send a JSON body with text.", 400, "invalid_json");
  }

  if (!isRecord(rawBody)) {
    return jsonError("Send a JSON object with text.", 400, "invalid_body");
  }

  const text = typeof rawBody.text === "string" ? rawBody.text.trim() : "";
  if (!text) {
    return jsonError("Send some text to embed.", 400, "empty_text");
  }
  if (text.length > 4000) {
    return jsonError("Keep it under 4000 characters.", 413, "text_too_long");
  }

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  const result = await sarvamJson<EmbeddingsApiResponse>(
    "/v2/embeddings",
    {
      model: EMBEDDING_MODEL,
      input: [`${SIMILARITY_PREFIX}${text}`],
    },
    { apiKey, timeoutMs: 15_000, retries: 1 },
  );

  if (!result.ok) {
    console.error("[embed] Sarvam error:", {
      status: result.status,
      code: result.error.code,
      requestId: result.error.requestId,
    });
    return jsonError(
      upstreamMessage(result.status, "EmbeddingGemma 2"),
      clientStatusForUpstream(result.status),
      result.error.code,
      result.error.requestId,
    );
  }

  const embedding = result.data.data?.[0]?.embedding;

  if (
    !Array.isArray(embedding) ||
    embedding.length !== EMBEDDING_DIMENSIONS ||
    !embedding.every(isFiniteNumber)
  ) {
    console.error("[embed] Unexpected embedding shape:", {
      isArray: Array.isArray(embedding),
      length: Array.isArray(embedding) ? embedding.length : null,
    });
    return jsonError(
      "EmbeddingGemma 2 returned an unexpected vector. Try again in a moment.",
      502,
      "embedding_invalid",
    );
  }

  return NextResponse.json({
    embedding,
    dimensions: EMBEDDING_DIMENSIONS,
    model: EMBEDDING_MODEL,
    usage: {
      promptTokens: isFiniteNumber(result.data.usage?.prompt_tokens)
        ? result.data.usage.prompt_tokens
        : 0,
      totalTokens: isFiniteNumber(result.data.usage?.total_tokens)
        ? result.data.usage.total_tokens
        : 0,
    },
  });
}
