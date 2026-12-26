import { isLanguageCode } from "./languages";
import type {
  ActionProposal,
  ActiveGoalContext,
  DraftChannel,
  GoalStep,
  MirrorMode,
  ShapeItem,
  TodayShape,
} from "./types";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isMirrorMode(value: unknown): value is MirrorMode {
  return value === "mirror" || value === "clarify";
}

export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isGrounded(quote: string, dumps: string[]): boolean {
  const normalizedQuote = normalizeForMatch(quote);
  if (normalizedQuote.split(" ").filter(Boolean).length < 2) return false;
  return dumps.some((dump) => normalizeForMatch(dump).includes(normalizedQuote));
}

export function validateShapeStructure(
  value: unknown,
): { ok: true; shape: TodayShape } | { ok: false; reason: string } {
  if (!isRecord(value)) {
    return { ok: false, reason: "Response is not a JSON object." };
  }

  const reflection = value.reflection;
  if (
    typeof reflection !== "string" ||
    reflection.trim().length < 10 ||
    reflection.length > 700
  ) {
    return { ok: false, reason: "reflection must be a short non-empty string." };
  }

  const keys = ["deepMove", "easyWin", "dropToday"] as const;
  const items: Partial<Record<(typeof keys)[number], ShapeItem>> = {};

  for (const key of keys) {
    const raw = value[key];
    if (!isRecord(raw)) {
      return { ok: false, reason: `${key} must be an object.` };
    }

    const { title, why, sourceQuote } = raw;

    if (typeof title !== "string" || title.trim().length < 2 || title.length > 140) {
      return { ok: false, reason: `${key}.title must be a short non-empty string.` };
    }
    if (typeof why !== "string" || why.trim().length < 8 || why.length > 500) {
      return { ok: false, reason: `${key}.why must be a grounded non-empty string.` };
    }
    if (
      typeof sourceQuote !== "string" ||
      sourceQuote.trim().length < 2 ||
      sourceQuote.length > 260
    ) {
      return { ok: false, reason: `${key}.sourceQuote must be a short non-empty string.` };
    }

    items[key] = {
      title: title.trim(),
      why: why.trim(),
      sourceQuote: sourceQuote.trim(),
    };
  }

  return {
    ok: true,
    shape: {
      reflection: reflection.trim(),
      deepMove: items.deepMove as ShapeItem,
      easyWin: items.easyWin as ShapeItem,
      dropToday: items.dropToday as ShapeItem,
    },
  };
}

function splitExcerpts(dumps: string[]): string[] {
  const excerpts: string[] = [];

  for (const dump of dumps) {
    const parts = dump
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((part) => part.trim())
      .filter((part) => part.length >= 8);

    if (parts.length > 0) {
      excerpts.push(...parts);
    } else if (dump.trim().length > 0) {
      excerpts.push(dump.trim().slice(0, 180));
    }
  }

  return excerpts;
}

function tokenize(text: string): string[] {
  return normalizeForMatch(text)
    .split(" ")
    .filter((token) => token.length > 1);
}

function overlapScore(a: string, b: string): number {
  const aTokens = new Set(tokenize(a));
  const bTokens = new Set(tokenize(b));
  if (aTokens.size === 0 || bTokens.size === 0) return 0;

  let shared = 0;
  for (const token of aTokens) {
    if (bTokens.has(token)) shared += 1;
  }

  return shared / Math.max(1, Math.min(aTokens.size, bTokens.size));
}

export function closestExcerpt(quote: string, dumps: string[], fallbackText = ""): string {
  const excerpts = splitExcerpts(dumps);
  if (excerpts.length === 0) {
    return (dumps[dumps.length - 1] ?? "").trim().slice(0, 180);
  }

  let bestExcerpt = excerpts[0];
  let bestScore = -1;

  for (const excerpt of excerpts) {
    const score = overlapScore(quote, excerpt) * 2 + overlapScore(fallbackText, excerpt);
    if (score > bestScore) {
      bestScore = score;
      bestExcerpt = excerpt;
    }
  }

  if (bestScore > 0) return bestExcerpt;

  let bestDumpIndex = dumps.length - 1;
  let bestDumpScore = -1;

  for (let index = 0; index < dumps.length; index += 1) {
    const score = overlapScore(`${quote} ${fallbackText}`, dumps[index]);
    if (score > bestDumpScore) {
      bestDumpScore = score;
      bestDumpIndex = index;
    }
  }

  const dumpExcerpts = splitExcerpts([dumps[bestDumpIndex] ?? ""]);
  return dumpExcerpts[0] ?? (dumps[bestDumpIndex] ?? "").trim().slice(0, 180);
}

function groundItem(item: ShapeItem, dumps: string[]): ShapeItem {
  if (isGrounded(item.sourceQuote, dumps)) return item;

  return {
    ...item,
    sourceQuote: closestExcerpt(item.sourceQuote, dumps, `${item.title} ${item.why}`),
  };
}

export function shapeNeedsRepair(shape: TodayShape, dumps: string[]): boolean {
  return (
    !isGrounded(shape.deepMove.sourceQuote, dumps) ||
    !isGrounded(shape.easyWin.sourceQuote, dumps) ||
    !isGrounded(shape.dropToday.sourceQuote, dumps)
  );
}

export function groundShape(shape: TodayShape, dumps: string[]): TodayShape {
  return {
    reflection: shape.reflection,
    deepMove: groundItem(shape.deepMove, dumps),
    easyWin: groundItem(shape.easyWin, dumps),
    dropToday: groundItem(shape.dropToday, dumps),
  };
}

function isDraftChannel(value: unknown): value is DraftChannel {
  return value === "message" || value === "email" || value === "pitch" || value === "other";
}

function readText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

export function parseActionProposal(value: unknown, id: string): ActionProposal | null {
  if (!isRecord(value)) return null;

  const kind = value.kind;
  const title = readText(value.title, 180);
  const reason = readText(value.reason, 320);
  const groundedIn =
    typeof value.groundedIn === "string" ? value.groundedIn.trim().slice(0, 240) : "";

  if (!title || !reason) return null;
  if (kind !== "draft" && kind !== "sprint" && kind !== "goal" && kind !== "idea") {
    return null;
  }

  const payload = value.payload;
  if (!isRecord(payload)) return null;

  if (kind === "draft") {
    const recipient = readText(payload.recipient, 120);
    const intent = readText(payload.intent, 300);
    const tone = readText(payload.tone, 120);
    if (
      !recipient ||
      !intent ||
      !tone ||
      !isDraftChannel(payload.channel) ||
      !isLanguageCode(payload.language)
    ) {
      return null;
    }

    return {
      id,
      kind,
      title,
      reason,
      groundedIn,
      payload: {
        recipient,
        channel: payload.channel,
        intent,
        tone,
        language: payload.language,
      },
    };
  }

  if (kind === "sprint") {
    const step = readText(payload.step, 200);
    const durationMinutes = payload.durationMinutes;
    if (
      !step ||
      typeof durationMinutes !== "number" ||
      ![5, 15, 25].includes(durationMinutes)
    ) {
      return null;
    }

    return {
      id,
      kind,
      title,
      reason,
      groundedIn,
      payload: {
        step,
        durationMinutes,
        options: [5, 15, 25],
      },
    };
  }

  if (kind === "goal") {
    const goalTitle = readText(payload.goalTitle, 160);
    if (
      !goalTitle ||
      !Array.isArray(payload.steps) ||
      payload.steps.length !== 3 ||
      !payload.steps.every((step) => typeof step === "string" && step.trim().length > 0)
    ) {
      return null;
    }

    return {
      id,
      kind,
      title,
      reason,
      groundedIn,
      payload: {
        goalTitle,
        steps: payload.steps.map((step) => (step as string).trim().slice(0, 200)),
      },
    };
  }

  const ideaTitle = readText(payload.ideaTitle, 160);
  const note = readText(payload.note, 400);
  if (!ideaTitle || !note) return null;

  return {
    id,
    kind: "idea",
    title,
    reason,
    groundedIn,
    payload: { ideaTitle, note },
  };
}

export function parseGoals(value: unknown): ActiveGoalContext[] {
  if (!Array.isArray(value)) return [];

  const goals: ActiveGoalContext[] = [];

  for (const item of value.slice(0, 3)) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.title !== "string" ||
      typeof item.createdAt !== "string" ||
      !Array.isArray(item.steps)
    ) {
      continue;
    }

    const steps: GoalStep[] = [];
    for (const rawStep of item.steps.slice(0, 6)) {
      if (
        isRecord(rawStep) &&
        typeof rawStep.id === "string" &&
        typeof rawStep.text === "string" &&
        typeof rawStep.done === "boolean"
      ) {
        steps.push({
          id: rawStep.id,
          text: rawStep.text.slice(0, 200),
          done: rawStep.done,
        });
      }
    }

    if (steps.length === 0) continue;

    goals.push({
      id: item.id,
      title: item.title.slice(0, 160),
      steps,
      createdAt: item.createdAt,
    });
  }

  return goals;
}
