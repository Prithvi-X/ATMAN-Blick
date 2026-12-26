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
  ActiveGoalContext,
  CompletedSprint,
  CompletedSprints,
  Goal,
  GoalStep,
  Idea,
  MemoryEcho,
  RecentTurn,
  ShapeChecks,
  TodayShapeRecord,
  VaultState,
  VaultTurn,
} from "./types";

export const VAULT_KEY_V1 = "atman-blick:vault:v1";
export const VAULT_KEY = "atman-blick:vault:v2";
export const MAX_VAULT_TURNS = 60;
export const MAX_RECENT_SPRINTS = 20;
export const MEMORY_SIMILARITY_THRESHOLD = 0.5;

const DEFAULT_CHECKS: ShapeChecks = {
  deepMove: false,
  easyWin: false,
  dropToday: false,
};

export function createEmptyVault(): VaultState {
  return {
    version: 2,
    createdAt: new Date().toISOString(),
    turns: [],
    atlas: { ...UNIFORM_ATLAS },
    mentalLoad: INITIAL_MENTAL_LOAD,
    readyForAction: INITIAL_READY_FOR_ACTION,
    shape: null,
    goals: [],
    ideas: [],
    completedSprints: { count: 0, recent: [] },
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

function normalizeShapeChecks(value: unknown): ShapeChecks {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...DEFAULT_CHECKS };
  }
  const checks = value as Record<string, unknown>;
  return {
    deepMove: checks.deepMove === true,
    easyWin: checks.easyWin === true,
    dropToday: checks.dropToday === true,
  };
}

function normalizeShapeRecord(value: unknown): TodayShapeRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const shape = record.shape as Record<string, unknown> | undefined;

  if (
    typeof record.date !== "string" ||
    typeof record.generatedAt !== "string" ||
    typeof record.turnCount !== "number" ||
    !isLanguageCode(record.language) ||
    !shape ||
    typeof shape.reflection !== "string" ||
    !isShapeItem(shape.deepMove) ||
    !isShapeItem(shape.easyWin) ||
    !isShapeItem(shape.dropToday)
  ) {
    return null;
  }

  return {
    date: record.date,
    generatedAt: record.generatedAt,
    turnCount: record.turnCount,
    language: record.language,
    shape: shape as TodayShapeRecord["shape"],
    checks: normalizeShapeChecks(record.checks),
  };
}

function isGoalStep(value: unknown): value is GoalStep {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const step = value as Record<string, unknown>;
  return (
    typeof step.id === "string" &&
    typeof step.text === "string" &&
    typeof step.done === "boolean"
  );
}

function isGoal(value: unknown): value is Goal {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const goal = value as Record<string, unknown>;
  return (
    typeof goal.id === "string" &&
    typeof goal.title === "string" &&
    Array.isArray(goal.steps) &&
    goal.steps.length > 0 &&
    goal.steps.every(isGoalStep) &&
    typeof goal.createdAt === "string" &&
    (goal.status === "active" || goal.status === "done")
  );
}

function isIdea(value: unknown): value is Idea {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const idea = value as Record<string, unknown>;
  return (
    typeof idea.id === "string" &&
    typeof idea.title === "string" &&
    typeof idea.note === "string" &&
    typeof idea.createdAt === "string"
  );
}

function isCompletedSprint(value: unknown): value is CompletedSprint {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const sprint = value as Record<string, unknown>;
  return (
    typeof sprint.id === "string" &&
    typeof sprint.title === "string" &&
    typeof sprint.step === "string" &&
    typeof sprint.durationMinutes === "number" &&
    typeof sprint.completedAt === "string"
  );
}

function normalizeCompletedSprints(value: unknown): CompletedSprints {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { count: 0, recent: [] };
  }
  const record = value as Record<string, unknown>;
  const recent = Array.isArray(record.recent)
    ? record.recent.filter(isCompletedSprint).slice(0, MAX_RECENT_SPRINTS)
    : [];
  return {
    count:
      typeof record.count === "number" && Number.isFinite(record.count)
        ? Math.max(0, Math.floor(record.count))
        : recent.length,
    recent,
  };
}

function normalizeV2(parsed: Record<string, unknown>): VaultState | null {
  if (
    parsed.version !== 2 ||
    !Array.isArray(parsed.turns) ||
    !isAtlasVector(parsed.atlas)
  ) {
    return null;
  }

  return {
    version: 2,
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
    shape: normalizeShapeRecord(parsed.shape),
    goals: Array.isArray(parsed.goals) ? parsed.goals.filter(isGoal) : [],
    ideas: Array.isArray(parsed.ideas) ? parsed.ideas.filter(isIdea) : [],
    completedSprints: normalizeCompletedSprints(parsed.completedSprints),
  };
}

function migrateV1(parsed: Record<string, unknown>): VaultState | null {
  if (
    parsed.version !== 1 ||
    !Array.isArray(parsed.turns) ||
    !isAtlasVector(parsed.atlas)
  ) {
    return null;
  }

  return {
    version: 2,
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
    shape: normalizeShapeRecord(parsed.shape),
    goals: [],
    ideas: [],
    completedSprints: { count: 0, recent: [] },
  };
}

export function loadVault(): VaultState {
  if (typeof window === "undefined") return createEmptyVault();

  try {
    const rawV2 = window.localStorage.getItem(VAULT_KEY);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2) as Record<string, unknown> | null;
      if (parsedV2) {
        const normalized = normalizeV2(parsedV2);
        if (normalized) return normalized;
      }
    }

    const rawV1 = window.localStorage.getItem(VAULT_KEY_V1);
    if (!rawV1) return createEmptyVault();

    const parsedV1 = JSON.parse(rawV1) as Record<string, unknown> | null;
    if (!parsedV1) return createEmptyVault();

    const migrated = migrateV1(parsedV1);
    if (!migrated) return createEmptyVault();

    if (saveVault(migrated)) {
      try {
        window.localStorage.removeItem(VAULT_KEY_V1);
      } catch {
        // Keep v1 if removal fails; v2 is already the source of truth.
      }
    }

    return migrated;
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
    window.localStorage.removeItem(VAULT_KEY_V1);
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

export function addGoal(vault: VaultState, goal: Goal): VaultState {
  return { ...vault, goals: [goal, ...vault.goals] };
}

export function addIdea(vault: VaultState, idea: Idea): VaultState {
  return { ...vault, ideas: [idea, ...vault.ideas] };
}

export function toggleGoalStep(vault: VaultState, goalId: string, stepId: string): VaultState {
  return {
    ...vault,
    goals: vault.goals.map((goal) => {
      if (goal.id !== goalId) return goal;
      const steps = goal.steps.map((step) =>
        step.id === stepId ? { ...step, done: !step.done } : step,
      );
      return {
        ...goal,
        steps,
        status: steps.every((step) => step.done) ? "done" : "active",
      };
    }),
  };
}

export function toggleShapeCheck(
  vault: VaultState,
  key: keyof ShapeChecks,
): VaultState {
  if (!vault.shape) return vault;
  return {
    ...vault,
    shape: {
      ...vault.shape,
      checks: {
        ...vault.shape.checks,
        [key]: !vault.shape.checks[key],
      },
    },
  };
}

export function logCompletedSprint(
  vault: VaultState,
  sprint: CompletedSprint,
): VaultState {
  const recent = [sprint, ...vault.completedSprints.recent].slice(0, MAX_RECENT_SPRINTS);

  let goals = vault.goals;
  if (sprint.goalId && sprint.goalStepId) {
    goals = vault.goals.map((goal) => {
      if (goal.id !== sprint.goalId) return goal;
      const steps = goal.steps.map((step) =>
        step.id === sprint.goalStepId ? { ...step, done: true } : step,
      );
      return {
        ...goal,
        steps,
        status: steps.every((step) => step.done) ? "done" : "active",
      };
    });
  }

  return {
    ...vault,
    goals,
    completedSprints: {
      count: vault.completedSprints.count + 1,
      recent,
    },
  };
}

export function getActiveGoals(vault: VaultState, limit = 3): ActiveGoalContext[] {
  return vault.goals
    .filter((goal) => goal.status === "active" && goal.steps.some((step) => !step.done))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((goal) => ({
      id: goal.id,
      title: goal.title,
      steps: goal.steps,
      createdAt: goal.createdAt,
    }));
}

export function getUnfinishedGoal(
  vault: VaultState,
): { goal: Goal; nextStep: GoalStep } | null {
  const active = vault.goals
    .filter((goal) => goal.status === "active")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  for (const goal of active) {
    const nextStep = goal.steps.find((step) => !step.done);
    if (nextStep) return { goal, nextStep };
  }

  return null;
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
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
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
