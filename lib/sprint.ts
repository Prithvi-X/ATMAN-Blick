import type { ActiveSprint } from "./types";

export const SPRINT_KEY = "atman-blick:sprint:v1";

function isActiveSprint(value: unknown): value is ActiveSprint {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const sprint = value as Record<string, unknown>;
  return (
    typeof sprint.id === "string" &&
    typeof sprint.title === "string" &&
    typeof sprint.step === "string" &&
    typeof sprint.durationMinutes === "number" &&
    typeof sprint.startedAt === "string" &&
    (sprint.endsAt === null || typeof sprint.endsAt === "number") &&
    typeof sprint.remainingSeconds === "number" &&
    (sprint.status === "running" ||
      sprint.status === "paused" ||
      sprint.status === "finished")
  );
}

export function getRemainingSeconds(sprint: ActiveSprint, now = Date.now()): number {
  if (sprint.status === "finished") return 0;
  if (sprint.status === "paused") return Math.max(0, Math.ceil(sprint.remainingSeconds));
  if (sprint.endsAt === null) return Math.max(0, Math.ceil(sprint.remainingSeconds));
  return Math.max(0, Math.ceil((sprint.endsAt - now) / 1000));
}

export function saveActiveSprint(sprint: ActiveSprint): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(SPRINT_KEY, JSON.stringify(sprint));
    return true;
  } catch {
    return false;
  }
}

export function clearActiveSprint(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(SPRINT_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function loadActiveSprint(): ActiveSprint | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(SPRINT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as unknown;
    if (!isActiveSprint(parsed)) return null;

    if (parsed.status === "running" && getRemainingSeconds(parsed) <= 0) {
      const finished: ActiveSprint = {
        ...parsed,
        status: "finished",
        endsAt: null,
        remainingSeconds: 0,
      };
      saveActiveSprint(finished);
      return finished;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function startSprint(input: {
  title: string;
  step: string;
  durationMinutes: number;
  goalId?: string;
  goalStepId?: string;
}): ActiveSprint {
  const now = Date.now();
  const durationSeconds = Math.max(1, Math.round(input.durationMinutes * 60));
  const sprint: ActiveSprint = {
    id: `sprint_${now}_${Math.random().toString(36).slice(2, 8)}`,
    title: input.title,
    step: input.step,
    durationMinutes: input.durationMinutes,
    startedAt: new Date(now).toISOString(),
    endsAt: now + durationSeconds * 1000,
    remainingSeconds: durationSeconds,
    status: "running",
    ...(input.goalId ? { goalId: input.goalId } : {}),
    ...(input.goalStepId ? { goalStepId: input.goalStepId } : {}),
  };
  saveActiveSprint(sprint);
  return sprint;
}

export function pauseSprint(sprint: ActiveSprint): ActiveSprint {
  const paused: ActiveSprint = {
    ...sprint,
    status: "paused",
    endsAt: null,
    remainingSeconds: getRemainingSeconds(sprint),
  };
  saveActiveSprint(paused);
  return paused;
}

export function resumeSprint(sprint: ActiveSprint): ActiveSprint {
  const remaining = Math.max(1, getRemainingSeconds(sprint));
  const resumed: ActiveSprint = {
    ...sprint,
    status: "running",
    endsAt: Date.now() + remaining * 1000,
    remainingSeconds: remaining,
  };
  saveActiveSprint(resumed);
  return resumed;
}

export function finishSprint(sprint: ActiveSprint): ActiveSprint {
  const finished: ActiveSprint = {
    ...sprint,
    status: "finished",
    endsAt: null,
    remainingSeconds: 0,
  };
  saveActiveSprint(finished);
  return finished;
}
