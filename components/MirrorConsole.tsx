"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { getLanguage } from "@/lib/languages";
import type {
  ActionProposal,
  ActionResponse,
  ActiveSprint,
  EmbedResponse,
  Goal,
  Idea,
  LanguageCode,
  MemoryEcho,
  MirrorMode,
  MirrorPrismContext,
  MirrorResponse,
  PrismSignal,
  ShapeChecks,
  ShapeResponse,
  TodayShapeRecord,
  VaultState,
  VaultTurn,
} from "@/lib/types";
import {
  addGoal,
  addIdea,
  addTurn,
  clearVault,
  createEmptyVault,
  formatShapeForExport,
  getActiveGoals,
  getTodayTurns,
  getUnfinishedGoal,
  loadVault,
  localDateString,
  logCompletedSprint,
  makeId,
  retrieveTopMemories,
  roundEmbedding,
  saveVault,
  toRecentTurns,
  toggleGoalStep,
  toggleShapeCheck,
} from "@/lib/vault";
import {
  clearActiveSprint,
  finishSprint,
  loadActiveSprint,
  pauseSprint,
  resumeSprint,
  startSprint,
} from "@/lib/sprint";
import { ActionCard } from "./ActionCard";
import { AtlasPanel } from "./AtlasPanel";
import { BinduMark } from "./BinduMark";
import { FocusSprint } from "./FocusSprint";
import { LanguageSelect } from "./LanguageSelect";
import { TodaysShape } from "./TodaysShape";
import { VaultControls } from "./VaultControls";
import { WorkspaceDrawer } from "./WorkspaceDrawer";

type Phase = "idle" | "sensing" | "reflecting" | "success" | "error";
type ShapeStatus = "idle" | "loading" | "success" | "error";

const MAX_CHARS = 4000;

const STATUS_META: Record<Phase, { label: string; dot: string }> = {
  idle: { label: "Awaiting input", dot: "bg-ink-muted/60" },
  sensing: { label: "Sensing", dot: "bg-accent animate-pulse" },
  reflecting: { label: "Reflecting", dot: "bg-accent animate-pulse" },
  success: { label: "Reflected", dot: "bg-accent" },
  error: { label: "Interrupted", dot: "bg-ink-muted" },
};

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;

  if (!response.ok || !data) {
    throw new Error(data?.error ?? "Something went wrong. Try again in a moment.");
  }

  return data;
}

function toMirrorPrism(signal: PrismSignal): MirrorPrismContext {
  return {
    atlasLayer: signal.atlasLayer,
    atlasTopProbability: signal.atlasTopProbability,
    mentalLoad: signal.mentalLoad,
    mentalLoadTopProbability: signal.mentalLoadTopProbability,
    readyForAction: signal.readyForAction,
    readyForActionProbability: signal.readyForActionProbability,
    readyForActionTopProbability: signal.readyForActionTopProbability,
    needsClarification: signal.needsClarification,
  };
}

function formatMemoryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "a past moment";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function formatDateLabel(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function MirrorConsole() {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [thought, setThought] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [reply, setReply] = useState("");
  const [mode, setMode] = useState<MirrorMode | null>(null);
  const [error, setError] = useState("");
  const [prism, setPrism] = useState<PrismSignal | null>(null);
  const [memories, setMemories] = useState<MemoryEcho[]>([]);
  const [vault, setVault] = useState<VaultState>(() => createEmptyVault());
  const [vaultReady, setVaultReady] = useState(false);
  const [vaultWarning, setVaultWarning] = useState("");
  const [shapeStatus, setShapeStatus] = useState<ShapeStatus>("idle");
  const [shapeError, setShapeError] = useState("");
  const [copiedReply, setCopiedReply] = useState(false);
  const [copiedShape, setCopiedShape] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [today, setToday] = useState(() => localDateString());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [action, setAction] = useState<ActionProposal | null>(null);
  const [actionStatus, setActionStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [actionDraft, setActionDraft] = useState("");
  const [actionError, setActionError] = useState("");
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [activeSprint, setActiveSprint] = useState<ActiveSprint | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const languageOption = getLanguage(language);
  const charCount = thought.length;
  const wordCount = thought.trim() ? thought.trim().split(/\s+/).length : 0;
  const isBusy = phase === "sensing" || phase === "reflecting";
  const canSubmit = thought.trim().length > 0 && !isBusy && charCount <= MAX_CHARS;
  const statusMeta = STATUS_META[phase];

  const todayTurns = useMemo(() => getTodayTurns(vault, today), [vault, today]);
  const shape = vault.shape && vault.shape.date === today ? vault.shape : null;
  const shapeStale = !!shape && shape.turnCount !== todayTurns.length;
  const canGenerateShape =
    todayTurns.length > 0 && !isBusy && shapeStatus !== "loading";
  const showAtlas = vault.turns.length > 0;
  const showShape = vault.turns.length > 0 || shape !== null;
  const activeGoals = useMemo(() => getActiveGoals(vault, 3), [vault]);
  const unfinishedGoal = useMemo(() => getUnfinishedGoal(vault), [vault]);
  const workspaceCount = activeGoals.length + vault.ideas.length;
  const shapeChecks: ShapeChecks = shape?.checks ?? {
    deepMove: false,
    easyWin: false,
    dropToday: false,
  };

  useEffect(() => {
    setVault(loadVault());
    setVaultReady(true);
    setToday(localDateString());
    setActiveSprint(loadActiveSprint());

    const timer = window.setInterval(() => setToday(localDateString()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!copiedReply) return;
    const timer = window.setTimeout(() => setCopiedReply(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedReply]);

  useEffect(() => {
    if (!copiedShape) return;
    const timer = window.setTimeout(() => setCopiedShape(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedShape]);

  useEffect(() => {
    if (!copiedDraft) return;
    const timer = window.setTimeout(() => setCopiedDraft(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedDraft]);

  function resetActionState() {
    setAction(null);
    setActionStatus("idle");
    setActionDraft("");
    setActionError("");
    setCopiedDraft(false);
  }

  async function handleSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    const trimmed = thought.trim();
    if (!trimmed || isBusy) return;

    if (trimmed.length > MAX_CHARS) {
      setError(
        `Keep it under ${MAX_CHARS} characters — the mirror works best with the raw, short version.`,
      );
      setPhase("error");
      return;
    }

    setPhase("sensing");
    setError("");
    setReply("");
    setMode(null);
    setMemories([]);
    setElapsed(null);
    setCopiedReply(false);
    resetActionState();

    const startedAt = performance.now();
    const recentTurns = toRecentTurns(vault.turns, 4);

    const [prismResult, embedResult] = await Promise.allSettled([
      postJson<PrismSignal>("/api/prism", {
        thought: trimmed,
        language,
        sessionContext: recentTurns,
        rollingAtlas: vault.atlas,
      }),
      postJson<EmbedResponse>("/api/embed", { text: trimmed }),
    ]);

    const nextPrism = prismResult.status === "fulfilled" ? prismResult.value : null;
    const embedding = embedResult.status === "fulfilled" ? embedResult.value.embedding : null;
    const nextMemories = embedding ? retrieveTopMemories(vault.turns, embedding, 2) : [];

    setPhase("reflecting");

    try {
      const mirror = await postJson<MirrorResponse>("/api/mirror", {
        thought: trimmed,
        language,
        prism: nextPrism ? toMirrorPrism(nextPrism) : null,
        memories: nextMemories,
        recentTurns: recentTurns.slice(-3),
        goals: activeGoals,
      });

      const turn: VaultTurn = {
        id: makeId(),
        createdAt: new Date().toISOString(),
        language,
        thought: trimmed,
        question: mirror.reply,
        mode: mirror.mode,
        embedding: embedding ? roundEmbedding(embedding) : null,
        prism: nextPrism,
      };

      const nextVault = addTurn(vault, turn);
      setVault(nextVault);
      if (!saveVault(nextVault)) {
        setVaultWarning("Local vault unavailable — this session won't persist.");
      }

      setReply(mirror.reply);
      setMode(mirror.mode);
      setPrism(nextPrism);
      setMemories(nextMemories);
      setAction(mirror.action ?? null);
      setActionStatus("idle");
      setActionDraft("");
      setActionError("");
      setElapsed(Math.max(0.1, (performance.now() - startedAt) / 1000));
      setPhase("success");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The mirror couldn't respond just now. Try again in a moment.",
      );
      setPhase("error");
    }
  }

  async function handleGenerateShape() {
    if (shapeStatus === "loading" || todayTurns.length === 0) return;

    setShapeStatus("loading");
    setShapeError("");

    try {
      const response = await postJson<ShapeResponse>("/api/shape", {
        date: today,
        language,
        turns: todayTurns.slice(-8).map((turn) => ({
          thought: turn.thought,
          question: turn.question,
          createdAt: turn.createdAt,
          prism: turn.prism
            ? {
                atlasLayer: turn.prism.atlasLayer,
                atlasTopProbability: turn.prism.atlasTopProbability,
                mentalLoad: turn.prism.mentalLoad,
                readyForAction: turn.prism.readyForAction,
              }
            : null,
        })),
        atlas: vault.atlas,
        mentalLoad: vault.mentalLoad,
        readyForAction: vault.readyForAction,
      });

      const record: TodayShapeRecord = {
        date: response.date,
        generatedAt: new Date().toISOString(),
        turnCount: todayTurns.length,
        language: response.language,
        shape: response.shape,
        checks: { deepMove: false, easyWin: false, dropToday: false },
      };

      const nextVault = { ...vault, shape: record };
      setVault(nextVault);
      if (!saveVault(nextVault)) {
        setVaultWarning("Local vault unavailable — this session won't persist.");
      }
      setShapeStatus("success");
    } catch (caught) {
      setShapeError(
        caught instanceof Error
          ? caught.message
          : "Today's Shape couldn't be generated. Try again in a moment.",
      );
      setShapeStatus("error");
    }
  }

  async function handleCopyReply() {
    if (!reply) return;
    try {
      await navigator.clipboard.writeText(reply);
      setCopiedReply(true);
    } catch {
      setCopiedReply(false);
    }
  }

  async function handleCopyShape() {
    if (!shape) return;
    try {
      await navigator.clipboard.writeText(formatShapeForExport(shape));
      setCopiedShape(true);
    } catch {
      setCopiedShape(false);
    }
  }

  function handleDownloadShape() {
    if (!shape) return;

    const blob = new Blob([formatShapeForExport(shape)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `atman-shape-${shape.date}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function handleApproveAction(durationMinutes?: number) {
    if (!action) return;

    if (action.kind === "draft") {
      setActionStatus("loading");
      setActionError("");

      try {
        const response = await postJson<ActionResponse>("/api/action", {
          kind: "draft",
          language,
          thought: vault.turns[vault.turns.length - 1]?.thought ?? thought.trim(),
          action,
        });
        setActionDraft(response.draft);
        setActionStatus("done");
      } catch (caught) {
        setActionError(
          caught instanceof Error
            ? caught.message
            : "The draft couldn't be generated. Try again.",
        );
        setActionStatus("error");
      }
      return;
    }

    if (action.kind === "sprint") {
      if (activeSprint) {
        setActionError("Finish or stop the current sprint first.");
        setActionStatus("error");
        return;
      }

      const sprint = startSprint({
        title: action.title,
        step: action.payload.step,
        durationMinutes: durationMinutes ?? action.payload.durationMinutes,
      });
      setActiveSprint(sprint);
      resetActionState();
      return;
    }

    if (action.kind === "goal") {
      const goal: Goal = {
        id: makeId(),
        title: action.payload.goalTitle,
        steps: action.payload.steps.map((text) => ({
          id: makeId(),
          text,
          done: false,
        })),
        createdAt: new Date().toISOString(),
        status: "active",
      };
      const nextVault = addGoal(vault, goal);
      setVault(nextVault);
      if (!saveVault(nextVault)) {
        setVaultWarning("Local vault unavailable — this session won't persist.");
      }
      setActionStatus("done");
      return;
    }

    const idea: Idea = {
      id: makeId(),
      title: action.payload.ideaTitle,
      note: action.payload.note,
      createdAt: new Date().toISOString(),
    };
    const nextVault = addIdea(vault, idea);
    setVault(nextVault);
    if (!saveVault(nextVault)) {
      setVaultWarning("Local vault unavailable — this session won't persist.");
    }
    setActionStatus("done");
  }

  function handleDismissAction() {
    resetActionState();
  }

  async function handleCopyDraft() {
    if (!actionDraft) return;
    try {
      await navigator.clipboard.writeText(actionDraft);
      setCopiedDraft(true);
    } catch {
      setCopiedDraft(false);
    }
  }

  function handleToggleGoalStep(goalId: string, stepId: string) {
    const nextVault = toggleGoalStep(vault, goalId, stepId);
    setVault(nextVault);
    if (!saveVault(nextVault)) {
      setVaultWarning("Local vault unavailable — this session won't persist.");
    }
  }

  function handleStartSprintFromGoal(step: string, goalId: string, goalStepId: string) {
    if (activeSprint) return;
    const sprint = startSprint({
      title: `Focus sprint: ${step}`,
      step,
      durationMinutes: 15,
      goalId,
      goalStepId,
    });
    setActiveSprint(sprint);
    setDrawerOpen(false);
  }

  function handleStartSprintFromShape(step: string) {
    if (activeSprint) return;
    const sprint = startSprint({
      title: `Focus sprint: ${step}`,
      step,
      durationMinutes: 15,
    });
    setActiveSprint(sprint);
  }

  function handlePauseSprint() {
    if (!activeSprint) return;
    setActiveSprint(pauseSprint(activeSprint));
  }

  function handleResumeSprint() {
    if (!activeSprint) return;
    setActiveSprint(resumeSprint(activeSprint));
  }

  function handleSprintTimeUp() {
    if (!activeSprint) return;
    setActiveSprint(finishSprint(activeSprint));
  }

  function handleCompleteSprint() {
    if (!activeSprint) return;

    const nextVault = logCompletedSprint(vault, {
      id: makeId(),
      title: activeSprint.title,
      step: activeSprint.step,
      durationMinutes: activeSprint.durationMinutes,
      completedAt: new Date().toISOString(),
      ...(activeSprint.goalId ? { goalId: activeSprint.goalId } : {}),
      ...(activeSprint.goalStepId ? { goalStepId: activeSprint.goalStepId } : {}),
    });

    setVault(nextVault);
    if (!saveVault(nextVault)) {
      setVaultWarning("Local vault unavailable — this session won't persist.");
    }
    clearActiveSprint();
    setActiveSprint(null);
  }

  function handleStopSprint() {
    clearActiveSprint();
    setActiveSprint(null);
  }

  function handleToggleShapeCheck(key: keyof ShapeChecks) {
    const nextVault = toggleShapeCheck(vault, key);
    setVault(nextVault);
    if (!saveVault(nextVault)) {
      setVaultWarning("Local vault unavailable — this session won't persist.");
    }
  }

  function handleClearVault() {
    if (isBusy || shapeStatus === "loading") return;
    if (!window.confirm("Clear all locally saved moments, your Atlas, and Today's Shape?")) {
      return;
    }

    clearVault();
    clearActiveSprint();
    setVault(createEmptyVault());
    setReply("");
    setMode(null);
    setPrism(null);
    setMemories([]);
    setError("");
    setPhase("idle");
    setElapsed(null);
    setShapeStatus("idle");
    setShapeError("");
    setVaultWarning("");
    setActiveSprint(null);
    setDrawerOpen(false);
    resetActionState();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleSubmit();
    }
  }

  function handleExample(example: string) {
    if (isBusy) return;
    setThought(example);
    setPhase("idle");
    setError("");
    setReply("");
    setMode(null);
    setMemories([]);
    setElapsed(null);
    resetActionState();
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(example.length, example.length);
    });
  }

  function handleClear() {
    if (isBusy) return;
    setThought("");
    setPhase("idle");
    setError("");
    setReply("");
    setMode(null);
    setMemories([]);
    setElapsed(null);
    resetActionState();
    textareaRef.current?.focus();
  }

  return (
    <section
      aria-label="ATMAN daily cognitive companion"
      className="mx-auto w-full max-w-2xl px-6 pb-12"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-hairline pb-4">
        <div className="flex items-center gap-3">
          <BinduMark className="h-5 w-5 text-accent" />
          <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-ink">
            ATMAN
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <LanguageSelect value={language} onChange={setLanguage} disabled={isBusy} />
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="workspace-drawer"
            className="quiet-link"
          >
            Goals &amp; Ideas{workspaceCount > 0 ? ` · ${workspaceCount}` : ""}
          </button>
          <VaultControls
            count={vaultReady ? vault.turns.length : 0}
            onClear={handleClearVault}
            disabled={isBusy || shapeStatus === "loading"}
          />
          <span
            className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted sm:flex"
            aria-live="polite"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-8">
        {unfinishedGoal && (
          <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="mono-label">Continue</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="quiet-link normal-case tracking-[0.02em]"
            >
              {unfinishedGoal.goal.title} — next: {unfinishedGoal.nextStep.text}
            </button>
          </div>
        )}

        <label
          htmlFor="brain-dump"
          className="mono-label"
        >
          Brain dump
        </label>

        <textarea
          ref={textareaRef}
          id="brain-dump"
          name="thought"
          rows={6}
          value={thought}
          onChange={(event) => setThought(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHARS}
          placeholder={languageOption.placeholder}
          aria-describedby="brain-dump-hint"
          className="mt-4 min-h-[220px] w-full resize-none bg-transparent font-sans text-[17px] leading-[1.7] text-ink outline-none placeholder:text-ink-muted/60 md:text-[18px]"
        />
        <p id="brain-dump-hint" className="sr-only">
          Press Control or Command and Enter to send your thought to the mirror.
        </p>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          {languageOption.starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => handleExample(starter)}
              disabled={isBusy}
              title={starter}
              className="quiet-link max-w-full truncate text-left disabled:cursor-not-allowed disabled:opacity-40"
            >
              {starter}
            </button>
          ))}
        </div>

        <div className="mt-7 flex flex-col gap-4 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <span>
              {wordCount} {wordCount === 1 ? "word" : "words"}
            </span>
            <span className="h-3 w-px bg-hairline" />
            <span>
              {charCount}/{MAX_CHARS}
            </span>
            {thought.length > 0 && (
              <>
                <span className="h-3 w-px bg-hairline" />
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isBusy}
                  className="underline decoration-hairline underline-offset-4 transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Clear
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span
              title="Voice dump — coming next"
              aria-label="Voice dump — coming next"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline text-ink-muted"
            >
              <MicIcon />
            </span>
            <button
              type="submit"
              disabled={!canSubmit}
              className={`group inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] transition ${
                canSubmit || isBusy
                  ? "bg-accent text-canvas hover:bg-accent/90"
                  : "cursor-not-allowed bg-ink/5 text-ink-muted"
              }`}
            >
              {isBusy ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border border-canvas/30 border-t-canvas" />
                  {phase === "sensing" ? "Sensing" : "Reflecting"}
                </>
              ) : (
                <>
                  Hold it up to the mirror
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  >
                    <path
                      d="M2.5 8h10M8.5 4l4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {vaultWarning && (
        <p role="status" className="mt-4 text-xs leading-relaxed text-ink-muted">
          {vaultWarning}
        </p>
      )}

      {phase !== "idle" && (
        <section aria-label="Mirror reply" className="mt-10 border-t border-hairline pt-8">
          {phase === "sensing" && <LoadingState label="Sensing…" />}
          {phase === "reflecting" && <LoadingState label="Reflecting…" />}
          {phase === "success" && (
            <>
              <ReplyState reply={reply} mode={mode ?? "mirror"} memories={memories} />
              <div className="mt-6 flex items-center justify-between gap-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  {elapsed !== null ? `Reflected in ${elapsed.toFixed(1)}s` : ""}
                </span>
                <button
                  type="button"
                  onClick={handleCopyReply}
                  aria-label="Copy mirror reply"
                  className="quiet-link inline-flex items-center gap-2"
                >
                  {copiedReply ? <CheckIcon /> : <CopyIcon />}
                  {copiedReply ? "Copied" : "Copy"}
                </button>
              </div>
            </>
          )}
          {phase === "error" && <ErrorState message={error} />}
        </section>
      )}

      {phase === "success" && action && (
        <section aria-label="Next move" className="mt-6">
          <ActionCard
            action={action}
            status={actionStatus}
            draft={actionDraft}
            error={actionError}
            copied={copiedDraft}
            onApprove={handleApproveAction}
            onDismiss={handleDismissAction}
            onCopyDraft={handleCopyDraft}
          />
        </section>
      )}

      {activeSprint && (
        <section aria-label="Focus Sprint" className="mt-6">
          <FocusSprint
            sprint={activeSprint}
            onPause={handlePauseSprint}
            onResume={handleResumeSprint}
            onComplete={handleCompleteSprint}
            onStop={handleStopSprint}
            onTimeUp={handleSprintTimeUp}
          />
        </section>
      )}

      {showAtlas && (
        <section className="mt-10 border-t border-hairline pt-8">
          <p className="mono-label">6-Layer Brain Atlas</p>
          <div className="mt-5">
            <AtlasPanel
              atlas={vault.atlas}
              mentalLoad={vault.mentalLoad}
              readyForAction={vault.readyForAction}
              prism={prism}
              turnCount={vault.turns.length}
            />
          </div>
        </section>
      )}

      {showShape && (
        <section className="mt-10 border-t border-hairline pt-8">
          <TodaysShape
            date={formatDateLabel(today)}
            shape={shape}
            stale={shapeStale}
            canGenerate={canGenerateShape}
            status={shapeStatus}
            error={shapeError}
            copied={copiedShape}
            checks={shapeChecks}
            onToggleCheck={handleToggleShapeCheck}
            onStartSprint={handleStartSprintFromShape}
            sprintActive={activeSprint !== null}
            onGenerate={handleGenerateShape}
            onCopy={handleCopyShape}
            onDownload={handleDownloadShape}
          />
        </section>
      )}

      <WorkspaceDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        vault={vault}
        onToggleGoalStep={handleToggleGoalStep}
        onStartSprint={handleStartSprintFromGoal}
        sprintActive={activeSprint !== null}
      />
    </section>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="animate-fade-up">
      <div className="flex items-center gap-3">
        <span className="h-3 w-3 animate-spin rounded-full border border-hairline border-t-accent" />
        <p className="mono-label">{label}</p>
      </div>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
        Prism is reading the layer, load, and readiness. EmbeddingGemma is checking for
        echoes.
      </p>
    </div>
  );
}

function ReplyState({
  reply,
  mode,
  memories,
}: {
  reply: string;
  mode: MirrorMode;
  memories: MemoryEcho[];
}) {
  return (
    <div className="animate-fade-up">
      <p className="mono-label">
        {mode === "clarify" ? "Clarifying question" : "Mirror"}
      </p>
      <p className="mt-4 font-display text-[clamp(1.7rem,2.6vw,2.4rem)] leading-[1.15] tracking-[-0.02em] text-ink">
        {reply}
      </p>

      {memories.length > 0 && (
        <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
          <span>
            Echoing a moment from {formatMemoryDate(memories[0].createdAt)} —{" "}
            {Math.round(memories[0].similarity * 100)}% similar.
          </span>
        </p>
      )}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="animate-fade-up">
      <p className="mono-label">Mirror unavailable</p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">{message}</p>
      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        Your words are still in the box. Try again when ready.
      </p>
    </div>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.2" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M10.5 5.5V3.7c0-.66-.54-1.2-1.2-1.2H3.7c-.66 0-1.2.54-1.2 1.2v5.6c0 .66.54 1.2 1.2 1.2h1.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5 text-accent">
      <path
        d="M3 8.5l3.2 3.2L13 4.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <rect x="6" y="2" width="4" height="8" rx="2" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
