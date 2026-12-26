"use client";

import type { ShapeItem, TodayShapeRecord } from "@/lib/types";
import { BinduMark } from "./BinduMark";

type ShapeStatus = "idle" | "loading" | "success" | "error";

export function TodaysShape({
  date,
  shape,
  stale,
  canGenerate,
  status,
  error,
  copied,
  onGenerate,
  onCopy,
  onDownload,
}: {
  date: string;
  shape: TodayShapeRecord | null;
  stale: boolean;
  canGenerate: boolean;
  status: ShapeStatus;
  error: string;
  copied: boolean;
  onGenerate: () => void;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const items: Array<{ label: string; item: ShapeItem }> = shape
    ? [
        { label: "One Deep Move", item: shape.shape.deepMove },
        { label: "One Easy Win", item: shape.shape.easyWin },
        { label: "One Thing to Drop Today", item: shape.shape.dropToday },
      ]
    : [];

  return (
    <section
      aria-label="Today's Shape"
      className="console-shell flex h-full flex-col rounded-[3px] border border-line p-5 md:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron">
          04 / Today&apos;s Shape
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
          {date}
        </span>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        {status === "loading" ? (
          <ShapeLoading />
        ) : !shape ? (
          <ShapeEmpty
            canGenerate={canGenerate}
            status={status}
            error={error}
            onGenerate={onGenerate}
          />
        ) : (
          <div className="flex flex-1 flex-col">
            {status === "error" && error && (
              <p
                role="alert"
                className="mb-4 border border-[#d98b7a]/25 bg-[#d98b7a]/[0.06] px-3 py-2 text-xs leading-relaxed text-[#d98b7a]"
              >
                {error}
              </p>
            )}

            {stale && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-saffron/20 bg-saffron/[0.04] px-3 py-2 text-xs leading-relaxed text-muted">
                <span>New moments since this shape — regenerate to include them.</span>
                <button
                  type="button"
                  onClick={onGenerate}
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-saffron transition hover:text-paper"
                >
                  Regenerate
                </button>
              </div>
            )}

            <p className="font-display text-[clamp(1.35rem,2.2vw,1.8rem)] leading-[1.25] tracking-[-0.01em] text-paper">
              {shape.shape.reflection}
            </p>

            <div className="mt-5 space-y-5">
              {items.map(({ label, item }, index) => (
                <article
                  key={label}
                  className="animate-fade-up border-t border-line pt-4"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-saffron">
                    {label}
                  </p>
                  <h3 className="mt-2 font-display text-[1.45rem] leading-tight text-paper">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.why}</p>
                  <p className="mt-3 border-l border-saffron/30 pl-3 font-display text-[15px] italic leading-snug text-paper/55">
                    &ldquo;{item.sourceQuote}&rdquo;
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
              <button
                type="button"
                onClick={onCopy}
                className="inline-flex items-center gap-2 rounded-[2px] border border-saffron/40 bg-saffron/[0.08] px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-saffron transition hover:border-saffron/70 hover:bg-saffron/[0.14] hover:text-paper"
              >
                {copied ? "Copied" : "Copy / Export"}
              </button>
              <button
                type="button"
                onClick={onDownload}
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition hover:text-paper"
              >
                Download .md
              </button>
              <button
                type="button"
                onClick={onGenerate}
                className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition hover:text-paper"
              >
                Regenerate
              </button>
              <a
                href="https://withatman.in"
                target="_blank"
                rel="noreferrer"
                className="ml-auto font-mono text-[10px] uppercase tracking-[0.16em] text-faint underline decoration-paper/20 underline-offset-4 transition hover:text-paper"
              >
                withatman.in ↗
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ShapeEmpty({
  canGenerate,
  status,
  error,
  onGenerate,
}: {
  canGenerate: boolean;
  status: ShapeStatus;
  error: string;
  onGenerate: () => void;
}) {
  return (
    <div className="animate-fade-up flex flex-1 flex-col justify-center">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper/[0.02]">
        <BinduMark className="h-6 w-6 text-saffron/80" />
      </div>
      <p className="font-display text-[clamp(1.7rem,2.6vw,2.2rem)] leading-[1.05] tracking-[-0.02em] text-paper">
        One dump is enough to draw{" "}
        <em className="italic text-saffron">today&apos;s shape.</em>
      </p>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
        After your first brain dump, ATMAN turns today&apos;s noise into one deep move, one easy
        win, and one thing to drop.
      </p>

      {status === "error" && error && (
        <p
          role="alert"
          className="mt-4 border border-[#d98b7a]/25 bg-[#d98b7a]/[0.06] px-3 py-2 text-xs leading-relaxed text-[#d98b7a]"
        >
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={onGenerate}
          disabled={!canGenerate}
          className={`inline-flex items-center gap-2.5 rounded-[2px] px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition ${
            canGenerate
              ? "bg-saffron text-[#140e08] hover:bg-[#f3b273]"
              : "cursor-not-allowed bg-paper/[0.06] text-paper/30"
          }`}
        >
          Generate Today&apos;s Shape
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
            <path
              d="M2.5 8h10M8.5 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {!canGenerate && (
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
            Write one thought first
          </span>
        )}
      </div>
    </div>
  );
}

function ShapeLoading() {
  return (
    <div role="status" className="animate-fade-up flex flex-1 flex-col justify-center">
      <div className="mb-6 flex items-center gap-3">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-saffron/25 border-t-saffron" />
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-saffron">
          Reading the day&apos;s pattern
        </span>
      </div>
      <p className="font-display text-[clamp(1.7rem,2.6vw,2.2rem)] italic leading-none text-paper">
        Finding the shape…
      </p>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        Looking for the tension that connects today&apos;s dumps — and the smallest move that
        fits it.
      </p>
      <div className="mt-7 w-full max-w-md space-y-3" aria-hidden="true">
        <div className="animate-shimmer h-2 w-11/12 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-4/5 rounded-full bg-paper/[0.06]" />
        <div className="animate-shimmer h-2 w-2/3 rounded-full bg-paper/[0.06]" />
      </div>
    </div>
  );
}
