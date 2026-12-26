"use client";

import type { ShapeItem, TodayShapeRecord } from "@/lib/types";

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
  const items: Array<{ index: string; label: string; item: ShapeItem }> = shape
    ? [
        { index: "01", label: "Deep Move", item: shape.shape.deepMove },
        { index: "02", label: "Easy Win", item: shape.shape.easyWin },
        { index: "03", label: "Drop Today", item: shape.shape.dropToday },
      ]
    : [];

  return (
    <section aria-label="Today's Shape">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="mono-label">Today's Shape</h2>
        <span className="font-mono text-[11px] tracking-[0.12em] text-ink-muted">{date}</span>
      </div>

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
        <div className="mt-5">
          {status === "error" && error && (
            <p role="alert" className="mb-4 text-xs leading-relaxed text-ink-muted">
              {error}
            </p>
          )}

          {stale && (
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-xs leading-relaxed text-ink-muted">
                New moments since this shape — regenerate to include them.
              </p>
              <button type="button" onClick={onGenerate} className="quiet-link">
                Regenerate
              </button>
            </div>
          )}

          <p className="font-display text-[clamp(1.3rem,2vw,1.7rem)] leading-[1.3] tracking-[-0.01em] text-ink">
            {shape.shape.reflection}
          </p>

          <div className="mt-6 space-y-5">
            {items.map(({ index, label, item }) => (
              <article
                key={label}
                className="animate-fade-up border-t border-hairline pt-4"
                style={{ animationDelay: `${index === "01" ? 0 : 60}ms` }}
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                  {index} {label}
                </p>
                <h3 className="mt-2 font-display text-[1.3rem] leading-tight text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.why}</p>
                <p className="mt-3 border-l border-hairline pl-3 font-display text-[15px] italic leading-snug text-ink-muted">
                  &ldquo;{item.sourceQuote}&rdquo;
                </p>
              </article>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" onClick={onCopy} className="quiet-link">
              {copied ? "Copied" : "Copy / Export"}
            </button>
            <button type="button" onClick={onDownload} className="quiet-link">
              Download .md
            </button>
            <button type="button" onClick={onGenerate} className="quiet-link">
              Regenerate
            </button>
          </div>
        </div>
      )}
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
    <div className="animate-fade-up mt-5">
      <p className="font-display text-[clamp(1.3rem,2vw,1.7rem)] leading-[1.3] text-ink">
        One dump is enough to draw{" "}
        <em className="italic text-accent">today's shape.</em>
      </p>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
        ATMAN turns today's noise into one deep move, one easy win, and one thing to drop.
      </p>

      {status === "error" && error && (
        <p role="alert" className="mt-4 text-xs leading-relaxed text-ink-muted">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          onClick={onGenerate}
          disabled={!canGenerate}
          className="quiet-link disabled:cursor-not-allowed disabled:opacity-40"
        >
          Generate Today's Shape
        </button>
        {!canGenerate && (
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            Write one thought first
          </span>
        )}
      </div>
    </div>
  );
}

function ShapeLoading() {
  return (
    <div role="status" className="animate-fade-up mt-5">
      <div className="flex items-center gap-3">
        <span className="h-3 w-3 animate-spin rounded-full border border-hairline border-t-accent" />
        <p className="mono-label">Reading the day's pattern</p>
      </div>
      <p className="mt-4 font-display text-[clamp(1.3rem,2vw,1.7rem)] italic leading-none text-ink">
        Finding the shape…
      </p>
    </div>
  );
}
