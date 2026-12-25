"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { BinduMark } from "./BinduMark";

type Status = "idle" | "loading" | "success" | "error";

const MAX_CHARS = 4000;

const EXAMPLES = [
  { label: "English", text: "I said yes again when I meant no." },
  {
    label: "Hinglish",
    text: "Kal presentation hai, par main aaj bhi scroll kar raha hoon.",
  },
  {
    label: "हिंदी",
    text: "मैं सबको खुश रखने में खुद को भूल रहा हूँ।",
  },
];

const STATUS_META: Record<Status, { label: string; dot: string }> = {
  idle: { label: "Awaiting input", dot: "status-dot" },
  loading: { label: "Reading", dot: "status-dot status-dot--live" },
  success: { label: "Reflected", dot: "status-dot status-dot--done" },
  error: { label: "Interrupted", dot: "status-dot status-dot--error" },
};

export function MirrorConsole() {
  const [thought, setThought] = useState("");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const responseRef = useRef<HTMLDivElement>(null);

  const charCount = thought.length;
  const wordCount = thought.trim() ? thought.trim().split(/\s+/).length : 0;
  const isLoading = status === "loading";
  const canSubmit = thought.trim().length > 0 && !isLoading && charCount <= MAX_CHARS;
  const statusMeta = STATUS_META[status];

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (status !== "success" && status !== "error") return;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    responseRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [status]);

  async function handleSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();

    const trimmed = thought.trim();
    if (!trimmed || isLoading) return;

    if (trimmed.length > MAX_CHARS) {
      setError(`Keep it under ${MAX_CHARS} characters — the mirror works best with the raw, short version.`);
      setStatus("error");
      return;
    }

    setStatus("loading");
    setError("");
    setQuestion("");
    setCopied(false);
    setElapsed(null);

    const startedAt = performance.now();

    try {
      const response = await fetch("/api/mirror", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ thought: trimmed }),
      });

      const data = (await response.json().catch(() => null)) as
        | { question?: string; error?: string }
        | null;

      if (!response.ok || !data?.question) {
        throw new Error(
          data?.error ?? "The mirror couldn't respond just now. Try again in a moment.",
        );
      }

      setQuestion(data.question);
      setElapsed(Math.max(0.1, (performance.now() - startedAt) / 1000));
      setStatus("success");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Try again in a moment.",
      );
      setStatus("error");
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleSubmit();
    }
  }

  async function handleCopy() {
    if (!question) return;
    try {
      await navigator.clipboard.writeText(question);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function handleExample(example: string) {
    if (isLoading) return;
    setThought(example);
    setStatus("idle");
    setError("");
    setQuestion("");
    setElapsed(null);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(example.length, example.length);
    });
  }

  function handleClear() {
    if (isLoading) return;
    setThought("");
    setStatus("idle");
    setError("");
    setQuestion("");
    setElapsed(null);
    textareaRef.current?.focus();
  }

  return (
    <section
      aria-label="ATMAN mirror console"
      className="relative z-10 mx-auto w-full max-w-[1440px] px-6 pb-10 md:px-10 lg:px-14"
    >
      <div className="console-shell overflow-hidden rounded-[3px] border border-line">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5 md:px-7">
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em]">
            <span className="text-paper">Mirror console</span>
            <span className="h-3 w-px bg-paper/15" />
            <span className="text-muted">Session 001</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-faint sm:gap-4">
            <span className="hidden sm:inline">No login</span>
            <span className="hidden h-3 w-px bg-paper/10 sm:inline" />
            <span className="hidden sm:inline">Nothing saved</span>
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
            <div className="flex items-center justify-between gap-4 px-5 pt-5 md:px-7 md:pt-6">
              <label
                htmlFor="brain-dump"
                className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron"
              >
                01 / Brain dump
              </label>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                Unfiltered is fine
              </span>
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
              placeholder="Type it as it comes. Messy is fine — English, हिंदी, or Hinglish."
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
                      disabled={isLoading}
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
                  canSubmit || isLoading
                    ? "bg-saffron text-[#140e08] hover:bg-[#f3b273]"
                    : "cursor-not-allowed bg-paper/[0.06] text-paper/30"
                }`}
              >
                {isLoading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#140e08]/25 border-t-[#140e08]" />
                    Holding it up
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
            aria-busy={isLoading}
            className="mirror-surface relative flex min-h-[430px] flex-col overflow-hidden"
          >
            <BinduMark className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 text-paper/[0.035]" />

            <div className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 md:px-7 md:pt-6">
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron">
                02 / The mirror
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                One question only
              </span>
            </div>

            <div className="relative z-10 flex flex-1 flex-col justify-center px-5 py-8 md:px-7 md:py-10">
              {status === "idle" && <IdleState />}
              {status === "loading" && <LoadingState />}
              {status === "success" && <QuestionState question={question} />}
              {status === "error" && <ErrorState message={error} />}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3 border-t border-line px-5 py-4 md:px-7">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                {status === "success" && elapsed !== null
                  ? `Reflected in ${elapsed.toFixed(1)}s`
                  : "sarvam-105b-conversations"}
              </span>
              {status === "success" && question && (
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label="Copy mirror question"
                  className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted transition hover:text-paper"
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <span className="shrink-0 pt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
          Try a thought
        </span>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => handleExample(example.text)}
              disabled={isLoading}
              title={example.text}
              className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-paper/[0.025] px-3.5 py-1.5 text-left text-[12px] leading-snug text-muted transition hover:border-saffron/40 hover:bg-saffron/[0.06] hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.16em] text-saffron/80">
                {example.label}
              </span>
              <span className="hidden h-3 w-px shrink-0 bg-paper/10 sm:inline" />
              <span>{example.text}</span>
            </button>
          ))}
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
        Write it messy. Write it in your own language. When you&apos;re done, ATMAN
        hands back one question — not a lecture, not a list.
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div role="status" className="animate-fade-up">
      <div className="relative mb-7 h-16 w-16">
        <span className="absolute inset-0 rounded-full border border-saffron/20" />
        <span className="animate-breathe absolute inset-0 rounded-full border border-saffron/30" />
        <span className="animate-spin-slow absolute inset-2 rounded-full border border-saffron/20 border-t-saffron/70" />
        <span className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-saffron" />
      </div>
      <p className="font-display text-[clamp(1.9rem,3vw,2.6rem)] italic leading-none text-paper">
        Reading between the lines…
      </p>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
        Looking for the thing you circled around but didn&apos;t quite say.
      </p>
      <div className="mt-7 w-full max-w-sm space-y-3" aria-hidden="true">
        <div className="animate-shimmer h-2 w-11/12 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-4/5 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-2/3 rounded-full bg-paper/[0.06]" />
      </div>
    </div>
  );
}

function QuestionState({ question }: { question: string }) {
  return (
    <div className="animate-fade-up">
      <div className="mb-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-saffron">
        <span className="h-px w-6 bg-saffron/60" />
        Mirror question
      </div>
      <blockquote className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1 -top-7 font-display text-7xl leading-none text-saffron/20"
        >
          &ldquo;
        </span>
        <p className="relative font-display text-[clamp(1.9rem,3.1vw,2.85rem)] leading-[1.08] tracking-[-0.02em] text-paper">
          {question}
        </p>
      </blockquote>
      <p className="mt-7 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        <span className="h-px w-6 bg-saffron/50" />
        Sit with it. Don&apos;t answer too fast.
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
      <path d="M10.5 5.5V3.7c0-.66-.54-1.2-1.2-1.2H3.7c-.66 0-1.2.54-1.2 1.2v5.6c0 .66.54 1.2 1.2 1.2h1.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5 text-sage">
      <path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
