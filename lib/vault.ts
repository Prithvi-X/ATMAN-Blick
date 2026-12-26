import {
  ATLAS_BLEND_CONFIDENT,
  ATLAS_BLEND_LOW_CONFIDENCE,
  INITIAL_MENTAL_LOAD,
  INITIAL_READY_FOR_ACTION,
  UNIFORM_ATLAS,
  blendAtlas,
  clamp,
  isAtlasVector,
  normalizeAtlas,
  round,
} from "./atlas";
import { isLanguageCode } from "./languages";
import type {
  MemoryEcho,
  RecentTurn,
  TodayShapeRecord,
  VaultState,
  VaultTurn,
} from "./types";

export const VAULT_KEY = "atman-blick:vault:v1";
export const MAX_VAULT_TURNS = 60;
export const MEMORY_SIMILARITY_THRESHOLD = 0.5;

export function createEmptyVault(): VaultState {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    turns: [],
    atlas: { ...UNIFORM_ATLAS },
    mentalLoad: INITIAL_MENTAL_LOAD,
    readyForAction: INITIAL_READY_FOR_ACTION,
    shape: null,
  };
}

function isVaultTurn(value: unknown): value is VaultTurn {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const turn = value as Record<string, unknown>;
  return (
    typeof turn.id === "string" &&
    typeof turn.createdAt === "string" &&
    isLanguageCode(turn.language) &&
    typeof turn.thought === "string" &&
    typeof turn.question === "string" &&
    (turn.mode === "mirror" || turn.mode === "clarify") &&
    (turn.embedding === null ||
      (Array.isArray(turn.embedding) &&
        turn.embedding.every((item) => typeof item === "number" && Number.isFinite(item)))) &&
    (turn.prism === null || (typeof turn.prism === "object" && !Array.isArray(turn.prism)))
  );
}

function isShapeItem(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.title === "string" &&
    typeof item.why === "string" &&
    typeof item.sourceQuote === "string"
  );
}

function isTodayShapeRecord(value: unknown): value is TodayShapeRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  const shape = record.shape as Record<string, unknown> | undefined;
  return (
    typeof record.date === "string" &&
    typeof record.generatedAt === "string" &&
    typeof record.turnCount === "number" &&
    isLanguageCode(record.language) &&
    !!shape &&
    typeof shape.reflection === "string" &&
    isShapeItem(shape.deepMove) &&
    isShapeItem(shape.easyWin) &&
    isShapeItem(shape.dropToday)
  );
}

export function loadVault(): VaultState {
  if (typeof window === "undefined") return createEmptyVault();

  try {
    const raw = window.localStorage.getItem(VAULT_KEY);
    if (!raw) return createEmptyVault();

    const parsed = JSON.parse(raw) as Partial<VaultState> | null;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.turns) ||
      !isAtlasVector(parsed.atlas)
    ) {
      return createEmptyVault();
    }

    return {
      version: 1,
      createdAt:
        typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
      turns: parsed.turns.filter(isVaultTurn).slice(-MAX_VAULT_TURNS),
      atlas: normalizeAtlas(parsed.atlas),
      mentalLoad:
        typeof parsed.mentalLoad === "number" && Number.isFinite(parsed.mentalLoad)
          ? clamp(parsed.mentalLoad, 1, 5)
          : INITIAL_MENTAL_LOAD,
      readyForAction:
        typeof parsed.readyForAction === "number" && Number.isFinite(parsed.readyForAction)
          ? clamp(parsed.readyForAction, 0, 1)
          : INITIAL_READY_FOR_ACTION,
      shape: isTodayShapeRecord(parsed.shape) ? parsed.shape : null,
    };
  } catch {
    return createEmptyVault();
  }
}

export function saveVault(vault: VaultState): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    return true;
  } catch {
    return false;
  }
}

export function clearVault(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(VAULT_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function addTurn(vault: VaultState, turn: VaultTurn): VaultState {
  const prism = turn.prism;

  const atlas = prism
    ? blendAtlas(
        vault.atlas,
        prism.atlasProbabilities,
        prism.gate.atlasConfident ? ATLAS_BLEND_CONFIDENT : ATLAS_BLEND_LOW_CONFIDENCE,
      )
    : vault.atlas;

  const mentalLoad = prism
    ? clamp(0.6 * prism.mentalLoad + 0.4 * vault.mentalLoad, 1, 5)
    : vault.mentalLoad;

  const readyForAction = prism
    ? clamp(0.6 * prism.readyForActionProbability + 0.4 * vault.readyForAction, 0, 1)
    : vault.readyForAction;

  return {
    ...vault,
    turns: [...vault.turns, turn].slice(-MAX_VAULT_TURNS),
    atlas,
    mentalLoad,
    readyForAction,
  };
}

export function dotProduct(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let sum = 0;
  for (let index = 0; index < length; index += 1) {
    sum += a[index] * b[index];
  }
  return sum;
}

export function roundEmbedding(embedding: number[]): number[] {
  return embedding.map((value) => Math.round(value * 1e5) / 1e5);
}

export function retrieveTopMemories(
  turns: VaultTurn[],
  queryEmbedding: number[],
  limit = 2,
  minScore = MEMORY_SIMILARITY_THRESHOLD,
): MemoryEcho[] {
  if (queryEmbedding.length === 0) return [];

  return turns
    .filter(
      (turn): turn is VaultTurn & { embedding: number[] } =>
        Array.isArray(turn.embedding) && turn.embedding.length === queryEmbedding.length,
    )
    .map((turn) => ({
      turn,
      similarity: dotProduct(queryEmbedding, turn.embedding),
    }))
    .filter((entry) => entry.similarity >= minScore)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)
    .map(({ turn, similarity }) => ({
      thought: turn.thought,
      question: turn.question,
      similarity: round(similarity, 3),
      createdAt: turn.createdAt,
    }));
}

export function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTodayTurns(vault: VaultState, date: string): VaultTurn[] {
  return vault.turns.filter((turn) => localDateString(new Date(turn.createdAt)) === date);
}

export function toRecentTurns(turns: VaultTurn[], limit = 4): RecentTurn[] {
  return turns.slice(-limit).map((turn) => ({
    thought: turn.thought,
    question: turn.question,
  }));
}

export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `turn_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatShapeForExport(record: TodayShapeRecord): string {
  const { shape } = record;
  return [
    `ATMAN-Blick — Today's Shape (${record.date})`,
    "",
    shape.reflection,
    "",
    "ONE DEEP MOVE",
    shape.deepMove.title,
    shape.deepMove.why,
    `From your words: "${shape.deepMove.sourceQuote}"`,
    "",
    "ONE EASY WIN",
    shape.easyWin.title,
    shape.easyWin.why,
    `From your words: "${shape.easyWin.sourceQuote}"`,
    "",
    "ONE THING TO DROP TODAY",
    shape.dropToday.title,
    shape.dropToday.why,
    `From your words: "${shape.dropToday.sourceQuote}"`,
    "",
    "Generated locally with ATMAN-Blick · withatman.in",
  ].join("\n");
}
