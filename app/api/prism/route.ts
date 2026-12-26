import { NextResponse } from "next/server";
import {
  ACTION_CONFIDENCE_THRESHOLD,
  ATLAS_CONFIDENCE_THRESHOLD,
  clamp,
  isAtlasLayer,
  isAtlasVector,
  normalizeAtlas,
} from "@/lib/atlas";
import { isLanguageCode } from "@/lib/languages";
import { PRISM_QUESTIONS } from "@/lib/prompts";
import {
  clientStatusForUpstream,
  getSarvamApiKey,
  jsonError,
  sarvamJson,
  upstreamMessage,
} from "@/lib/sarvam";
import {
  ATLAS_LAYERS,
  type AtlasVector,
  type PrismSignal,
  type RecentTurn,
} from "@/lib/types";
import { isFiniteNumber, isRecord } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;

type PrismApiResponse = {
  model?: string;
  answers?: unknown;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
  };
};

function invalidPrismResponse() {
  return jsonError(
    "Sarvam Prism returned an unexpected response. Try again in a moment.",
    502,
    "prism_invalid_response",
  );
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

  const sessionContext: RecentTurn[] = [];
  if (Array.isArray(rawBody.sessionContext)) {
    for (const item of rawBody.sessionContext.slice(-4)) {
      if (
        isRecord(item) &&
        typeof item.thought === "string" &&
        typeof item.question === "string"
      ) {
        sessionContext.push({
          thought: item.thought.slice(0, 500),
          question: item.question.slice(0, 300),
        });
      }
    }
  }

  const rollingAtlas = isAtlasVector(rawBody.rollingAtlas)
    ? normalizeAtlas(rawBody.rollingAtlas)
    : undefined;

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  const state = {
    language,
    thought,
    ...(sessionContext.length > 0 ? { recent_turns: sessionContext } : {}),
    ...(rollingAtlas ? { rolling_atlas: rollingAtlas } : {}),
  };

  const result = await sarvamJson<PrismApiResponse>(
    "/v2/systemone",
    {
      model: "sarvam-prism",
      state,
      questions: PRISM_QUESTIONS,
    },
    { apiKey, timeoutMs: 20_000, retries: 1 },
  );

  if (!result.ok) {
    console.error("[prism] Sarvam error:", {
      status: result.status,
      code: result.error.code,
      requestId: result.error.requestId,
    });
    return jsonError(
      upstreamMessage(result.status, "Sarvam Prism"),
      clientStatusForUpstream(result.status),
      result.error.code,
      result.error.requestId,
    );
  }

  const answers = isRecord(result.data.answers) ? result.data.answers : null;
  const atlasAnswer = answers && isRecord(answers.atlas_layer) ? answers.atlas_layer : null;
  const loadAnswer = answers && isRecord(answers.mental_load) ? answers.mental_load : null;
  const actionAnswer =
    answers && isRecord(answers.ready_for_action) ? answers.ready_for_action : null;

  if (
    !atlasAnswer ||
    atlasAnswer.type !== "choice" ||
    !isAtlasLayer(atlasAnswer.choice) ||
    !isRecord(atlasAnswer.probabilities) ||
    !loadAnswer ||
    loadAnswer.type !== "score" ||
    !isFiniteNumber(loadAnswer.score) ||
    !isRecord(loadAnswer.probabilities) ||
    !actionAnswer ||
    actionAnswer.type !== "noul" ||
    !isFiniteNumber(actionAnswer.noul)
  ) {
    console.error("[prism] Unexpected answer shape:", result.data.answers);
    return invalidPrismResponse();
  }

  const rawAtlas = {} as AtlasVector;
  for (const layer of ATLAS_LAYERS) {
    const probability = atlasAnswer.probabilities[layer];
    if (!isFiniteNumber(probability) || probability < 0) {
      console.error("[prism] Missing atlas probability:", layer);
      return invalidPrismResponse();
    }
    rawAtlas[layer] = probability;
  }

  const atlasProbabilities = normalizeAtlas(rawAtlas);
  const atlasTopProbability = clamp(rawAtlas[atlasAnswer.choice], 0, 1);

  const loadProbabilities = Object.values(loadAnswer.probabilities).filter(isFiniteNumber);
  if (loadProbabilities.length === 0) {
    console.error("[prism] Missing mental load probabilities");
    return invalidPrismResponse();
  }

  const mentalLoad = clamp(loadAnswer.score + 1, 1, 5);
  const mentalLoadTopProbability = clamp(Math.max(...loadProbabilities), 0, 1);

  const readyForActionProbability = clamp(actionAnswer.noul, 0, 1);
  const readyForAction = readyForActionProbability >= 0.5;
  const readyForActionTopProbability = Math.max(
    readyForActionProbability,
    1 - readyForActionProbability,
  );

  const atlasConfident = atlasTopProbability >= ATLAS_CONFIDENCE_THRESHOLD;
  const actionConfident = readyForActionTopProbability >= ACTION_CONFIDENCE_THRESHOLD;
  const loadConfident = mentalLoadTopProbability >= ACTION_CONFIDENCE_THRESHOLD;
  const needsClarification = !atlasConfident || !actionConfident;

  const signal: PrismSignal = {
    atlasLayer: atlasAnswer.choice,
    atlasProbabilities,
    atlasTopProbability,
    mentalLoad,
    mentalLoadTopProbability,
    readyForAction,
    readyForActionProbability,
    readyForActionTopProbability,
    needsClarification,
    gate: {
      atlasThreshold: ATLAS_CONFIDENCE_THRESHOLD,
      actionThreshold: ACTION_CONFIDENCE_THRESHOLD,
      atlasConfident,
      loadConfident,
      actionConfident,
    },
    usage: {
      inputTokens: isFiniteNumber(result.data.usage?.input_tokens)
        ? result.data.usage.input_tokens
        : 0,
      outputTokens: isFiniteNumber(result.data.usage?.output_tokens)
        ? result.data.usage.output_tokens
        : 0,
    },
  };

  return NextResponse.json(signal);
}
