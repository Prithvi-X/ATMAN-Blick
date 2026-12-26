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
  EmbedResponse,
  LanguageCode,
  MemoryEcho,
  MirrorMode,
  MirrorPrismContext,
  MirrorResponse,
  PrismSignal,
  ShapeResponse,
  TodayShapeRecord,
  VaultState,
  VaultTurn,
} from "@/lib/types";
import {
  addTurn,
  clearVault,
  createEmptyVault,
  formatShapeForExport,
  getTodayTurns,
  loadVault,
  localDateString,
  makeId,
  retrieveTopMemories,
  roundEmbedding,
  saveVault,
  toRecentTurns,
} from "@/lib/vault";
import { AtlasPanel } from "./AtlasPanel";
import { BinduMark } from "./BinduMark";
import { LanguageSelect } from "./LanguageSelect";
import { TodaysShape } from "./TodaysShape";
import { VaultControls } from "./VaultControls";

type Phase = "idle" | "sensing" | "reflecting" | "success" | "error";
type ShapeStatus = "idle" | "loading" | "success" | "error";

const MAX_CHARS = 4000;

const STATUS_META: Record<Phase, { label: string; dot: string }> = {
  idle: { label: "Awaiting input", dot: "status-dot" },
  sensing: { label: "Sensing", dot: "status-dot status-dot--live" },
  reflecting: { label: "Reflecting", dot: "status-dot status-dot--live" },
  success: { label: "Reflected", dot: "status-dot status-dot--done" },
  error: { label: "Interrupted", dot: "status-dot status-dot--error" },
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

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const responseRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    setVault(loadVault());
    setVaultReady(true);
    setToday(localDateString());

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
    if (phase !== "success" && phase !== "error") return;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    responseRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [phase]);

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

  function handleClearVault() {
    if (isBusy || shapeStatus === "loading") return;
    if (!window.confirm("Clear all locally saved moments, your Atlas, and Today's Shape?")) {
      return;
    }

    clearVault();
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
    textareaRef.current?.focus();
  }

  return (
    <section
      aria-label="ATMAN daily cognitive companion"
      className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-10 md:px-10 lg:px-14"
    >
      <div className="console-shell overflow-hidden rounded-[3px] border border-line">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5 md:px-7">
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em]">
            <span className="text-paper">Mirror console</span>
            <span className="h-3 w-px bg-paper/15" />
            <span className="text-muted">Local session</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-faint sm:gap-4">
            <VaultControls
              count={vaultReady ? vault.turns.length : 0}
              onClear={handleClearVault}
              disabled={isBusy || shapeStatus === "loading"}
            />
            <span className="hidden h-3 w-px bg-paper/10 sm:inline" />
            <span className="flex items-center gap-2 text-muted" aria-live="polite">
              <span className={statusMeta.dot} />
              {statusMeta.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
          <form
            onSubmit={handleSubmit}
            className="flex min-h-[430px] flex-col border-b border-line lg:border-b-0 lg:border-r"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 md:px-7 md:pt-6">
              <label
                htmlFor="brain-dump"
                className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron"
              >
                01 / Brain dump
              </label>
              <div className="flex items-center gap-3">
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-faint xl:inline">
                  Unfiltered is fine
                </span>
                <LanguageSelect
                  value={language}
                  onChange={setLanguage}
                  disabled={isBusy}
                />
              </div>
            </div>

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
              className="min-h-[230px] w-full flex-1 resize-none bg-transparent px-5 py-5 font-sans text-[17px] leading-[1.75] text-paper outline-none placeholder:text-faint md:px-7 md:py-6 md:text-[18px]"
            />
            <p id="brain-dump-hint" className="sr-only">
              Press Control or Command and Enter to send your thought to the mirror.
            </p>

            <div className="flex flex-col gap-4 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-7">
              <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                <span>
                  {wordCount} {wordCount === 1 ? "word" : "words"}
                </span>
                <span className="h-3 w-px bg-paper/10" />
                <span>
                  {charCount}/{MAX_CHARS}
                </span>
                {thought.length > 0 && (
                  <>
                    <span className="h-3 w-px bg-paper/10" />
                    <button
                      type="button"
                      onClick={handleClear}
                      disabled={isBusy}
                      className="uppercase tracking-[0.18em] text-muted transition hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className={`group inline-flex w-full items-center justify-center gap-2.5 rounded-[2px] px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition sm:w-auto ${
                  canSubmit || isBusy
                    ? "bg-saffron text-[#140e08] hover:bg-[#f3b273]"
                    : "cursor-not-allowed bg-paper/[0.06] text-paper/30"
                }`}
              >
                {isBusy ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#140e08]/25 border-t-[#140e08]" />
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
          </form>

          <div
            ref={responseRef}
            aria-live="polite"
            aria-busy={isBusy}
            className="mirror-surface relative flex min-h-[430px] flex-col overflow-hidden"
          >
            <BinduMark className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 text-paper/[0.035]" />

            <div className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 md:px-7 md:pt-6">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron">
                02 / The mirror
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                {phase === "success" && mode === "clarify"
                  ? "Clarifying question"
                  : "One grounded question"}
              </span>
            </div>

            <div className="relative z-10 flex flex-1 flex-col justify-center px-5 py-8 md:px-7 md:py-10">
              {phase === "idle" && <IdleState />}
              {phase === "sensing" && (
                <LoadingState
                  title="Sensing the layer…"
                  body="Prism is reading mental load and readiness. EmbeddingGemma is checking for echoes."
                />
              )}
              {phase === "reflecting" && (
                <LoadingState
                  title="Finding the question…"
                  body="Reading between the lines — and looking for the pattern you didn't name."
                />
              )}
              {phase === "success" && (
                <ReplyState reply={reply} mode={mode ?? "mirror"} memories={memories} />
              )}
              {phase === "error" && <ErrorState message={error} />}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-line px-5 py-4 md:px-7">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                {phase === "success" && elapsed !== null
                  ? `Reflected in ${elapsed.toFixed(1)}s`
                  : "sarvam-105b-conversations"}
              </span>
              {phase === "success" && reply && (
                <button
                  type="button"
                  onClick={handleCopyReply}
                  aria-label="Copy mirror reply"
                  className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted transition hover:text-paper"
                >
                  {copiedReply ? <CheckIcon /> : <CopyIcon />}
                  {copiedReply ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <span className="shrink-0 pt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
          Try a thought · {languageOption.englishName}
        </span>
        <div className="flex flex-wrap gap-2">
          {languageOption.starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => handleExample(starter)}
              disabled={isBusy}
              title={starter}
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-paper/[0.025] px-3.5 py-1.5 text-left text-[12px] leading-snug text-muted transition hover:border-saffron/40 hover:bg-saffron/[0.06] hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="h-1 w-1 shrink-0 rounded-full bg-saffron/70" />
              <span>{starter}</span>
            </button>
          ))}
        </div>
      </div>

      {vaultWarning && (
        <p
          role="status"
          className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#d98b7a]"
        >
          {vaultWarning}
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AtlasPanel
            atlas={vault.atlas}
            mentalLoad={vault.mentalLoad}
            readyForAction={vault.readyForAction}
            prism={prism}
            turnCount={vault.turns.length}
          />
        </div>
        <div className="lg:col-span-7">
          <TodaysShape
            date={formatDateLabel(today)}
            shape={shape}
            stale={shapeStale}
            canGenerate={canGenerateShape}
            status={shapeStatus}
            error={shapeError}
            copied={copiedShape}
            onGenerate={handleGenerateShape}
            onCopy={handleCopyShape}
            onDownload={handleDownloadShape}
          />
        </div>
      </div>
    </section>
  );
}

function IdleState() {
  return (
    <div className="animate-fade-up">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-paper/[0.02]">
        <BinduMark className="h-7 w-7 text-saffron/80" />
      </div>
      <p className="font-display text-[clamp(2rem,3.2vw,2.9rem)] leading-[1.02] tracking-[-0.02em] text-paper/35">
        The mirror is
        <br />
        <em className="italic text-saffron/55">listening.</em>
      </p>
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
        Write it messy. Write it in your own language. ATMAN senses the layer, remembers the
        pattern, and hands back one grounded question.
      </p>
    </div>
  );
}

function LoadingState({ title, body }: { title: string; body: string }) {
  return (
    <div role="status" className="animate-fade-up">
      <div className="relative mb-7 h-16 w-16">
        <span className="absolute inset-0 rounded-full border border-saffron/20" />
        <span className="animate-breathe absolute inset-0 rounded-full border border-saffron/30" />
        <span className="animate-spin-slow absolute inset-2 rounded-full border border-saffron/20 border-t-saffron/70" />
        <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-saffron" />
      </div>
      <p className="font-display text-[clamp(1.9rem,3vw,2.6rem)] italic leading-none text-paper">
        {title}
      </p>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{body}</p>
      <div className="mt-7 w-full max-w-sm space-y-3" aria-hidden="true">
        <div className="animate-shimmer h-2 w-11/12 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-4/5 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-2/3 rounded-full bg-paper/[0.06]" />
      </div>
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
      <div className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-saffron">
        <span className="h-px w-6 bg-saffron/60" />
        {mode === "clarify" ? "Clarifying question" : "Mirror question"}
      </div>
      <blockquote className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1 -top-7 font-display text-7xl leading-none text-saffron/20"
        >
          &ldquo;
        </span>
        <p className="relative font-display text-[clamp(1.75rem,2.9vw,2.65rem)] leading-[1.12] tracking-[-0.02em] text-paper">
          {reply}
        </p>
      </blockquote>

      {memories.length > 0 && (
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron/70" />
          <span>
            Echoing a moment from {formatMemoryDate(memories[0].createdAt)} —{" "}
            {Math.round(memories[0].similarity * 100)}% similar.
          </span>
        </p>
      )}

      <p className="mt-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        <span className="h-px w-6 bg-saffron/50" />
        {mode === "clarify"
          ? "One question to locate the real thing."
          : "Sit with it. Don't answer too fast."}
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div role="alert" className="animate-fade-up">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[#d98b7a]/25 bg-[#d98b7a]/[0.06]">
        <span className="font-display text-2xl italic text-[#d98b7a]">!</span>
      </div>
      <p className="font-display text-[clamp(1.9rem,3vw,2.6rem)] leading-none text-paper">
        The mirror went quiet.
      </p>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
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
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5 text-sage">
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
