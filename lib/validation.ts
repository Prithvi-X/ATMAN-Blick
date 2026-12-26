import type { MirrorMode, ShapeItem, TodayShape } from "./types";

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
