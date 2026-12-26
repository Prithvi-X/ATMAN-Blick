import { NextResponse } from "next/server";
import { isLanguageCode } from "@/lib/languages";
import { buildActionDraftSystemPrompt } from "@/lib/prompts";
import {
  clientStatusForUpstream,
  getSarvamApiKey,
  jsonError,
  sarvamJson,
  upstreamMessage,
} from "@/lib/sarvam";
import { isRecord, parseActionProposal } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = "sarvam-105b-conversations";

type SarvamChatResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

function cleanDraft(raw: string): string {
  let text = raw
    .replace(/^```(?:text|markdown)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/^(?:draft|message|reply|atman)\s*[:\-—]\s*/i, "")
    .trim();

  text = text.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  return text.slice(0, 1600);
}

export async function POST(request: Request) {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonError("Send a JSON body with an action.", 400, "invalid_json");
  }

  if (!isRecord(rawBody)) {
    return jsonError("Send a JSON object with an action.", 400, "invalid_body");
  }

  if (rawBody.kind !== "draft") {
    return jsonError(
      "Only draft actions can be executed here. Sprint, Goal, and Idea approvals are local-first.",
      400,
      "unsupported_action_kind",
    );
  }

  if (!isLanguageCode(rawBody.language)) {
    return jsonError("Choose a valid language.", 400, "invalid_language");
  }
  const language = rawBody.language;

  const thought = typeof rawBody.thought === "string" ? rawBody.thought.trim() : "";
  if (!thought) {
    return jsonError("Send the thought that grounded this action.", 400, "empty_thought");
  }
  if (thought.length > 4000) {
    return jsonError("Keep it under 4000 characters.", 413, "thought_too_long");
  }

  const actionId =
    isRecord(rawBody.action) && typeof rawBody.action.id === "string"
      ? rawBody.action.id
      : crypto.randomUUID();
  const action = parseActionProposal(rawBody.action, actionId);

  if (!action || action.kind !== "draft") {
    return jsonError("The draft action is malformed.", 400, "invalid_action");
  }

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    return jsonError(
      "The mirror isn't configured yet. Add SARVAM_API_KEY to .env.local and restart the server.",
      503,
      "missing_api_key",
    );
  }

  const systemPrompt = buildActionDraftSystemPrompt({
    language,
    thought,
    action,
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
    console.error("[action] Sarvam error:", {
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
  const draft = cleanDraft(raw);

  if (!draft) {
    console.error("[action] Empty draft from Sarvam");
    return jsonError("The draft came back blank. Try again.", 502, "empty_draft");
  }

  return NextResponse.json({
    actionId: action.id,
    kind: "draft",
    draft,
    model: MODEL,
  });
}
