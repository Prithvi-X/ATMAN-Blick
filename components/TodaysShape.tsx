"use client";

import type { ShapeChecks, ShapeItem, TodayShapeRecord } from "@/lib/types";

type ShapeStatus = "idle" | "loading" | "success" | "error";

export function TodaysShape({
  date,
  shape,
  stale,
  canGenerate,
  status,
  error,
  copied,
  checks,
  onToggleCheck,
  onStartSprint,
  sprintActive = false,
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
  checks: ShapeChecks;
  onToggleCheck: (key: keyof ShapeChecks) => void;
  onStartSprint: (step: string) => void;
  sprintActive?: boolean;
  onGenerate: () => void;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const items: Array<{
    key: keyof ShapeChecks;
    index: string;
    label: string;
    item: ShapeItem;
  }> = shape
    ? [
        { key: "deepMove", index: "01", label: "Deep Move", item: shape.shape.deepMove },
        { key: "easyWin", index: "02", label: "Easy Win", item: shape.shape.easyWin },
        { key: "dropToday", index: "03", label: "Drop Today", item: shape.shape.dropToday },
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
            {items.map(({ key, index, label, item }) => {
              const checked = checks[key];
              return (
                <article
                  key={label}
                  className="animate-fade-up border-t border-hairline pt-4"
                  style={{ animationDelay: `${index === "01" ? 0 : 60}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <button
                      type="button"
                      onClick={() => onToggleCheck(key)}
                      aria-pressed={checked}
                      aria-label={`${checked ? "Mark undone" : "Mark done"}: ${item.title}`}
                      className="flex items-center gap-2 text-left"
                    >
                      <span
                        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition ${
                          checked
                            ? "border-accent bg-accent text-canvas"
                            : "border-hairline text-transparent hover:border-accent"
                        }`}
                      >
                        <CheckIcon />
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                        {index} {label}
                      </span>
                    </button>

                    {key === "deepMove" && (
                      <button
                        type="button"
                        onClick={() => onStartSprint(item.title)}
                        disabled={sprintActive}
                        title={sprintActive ? "Finish or stop the current sprint first" : undefined}
                        className="quiet-link disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Start Sprint
                      </button>
                    )}
                  </div>

                  <h3
                    className={`mt-2 font-display text-[1.3rem] leading-tight ${
                      checked
                        ? "text-ink-muted line-through decoration-hairline"
                        : "text-ink"
                    }`}
                  >
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.why}</p>
                  <p className="mt-3 border-l border-hairline pl-3 font-display text-[15px] italic leading-snug text-ink-muted">
                    &ldquo;{item.sourceQuote}&rdquo;
                  </p>
                </article>
              );
            })}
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

function CheckIcon() {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="h-2.5 w-2.5">
      <path
        d="M2.5 6.2l2.2 2.2 4.8-5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
