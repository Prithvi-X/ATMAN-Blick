"use client";

import { useEffect, useState } from "react";
import type { ActionProposal } from "@/lib/types";

type ActionStatus = "idle" | "loading" | "done" | "error";

export function ActionCard({
  action,
  status,
  draft,
  error,
  copied,
  onApprove,
  onDismiss,
  onCopyDraft,
}: {
  action: ActionProposal;
  status: ActionStatus;
  draft: string;
  error: string;
  copied: boolean;
  onApprove: (durationMinutes?: number) => void;
  onDismiss: () => void;
  onCopyDraft: () => void;
}) {
  const [duration, setDuration] = useState(
    action.kind === "sprint" ? action.payload.durationMinutes : 15,
  );

  useEffect(() => {
    if (action.kind === "sprint") {
      setDuration(action.payload.durationMinutes);
    }
  }, [action]);

  const approveLabel =
    action.kind === "draft"
      ? "Approve · Draft"
      : action.kind === "sprint"
        ? "Approve · Start Sprint"
        : "Approve · Save";

  const savedLabel =
    action.kind === "goal"
      ? "Saved to Goals"
      : action.kind === "idea"
        ? "Saved to Ideas"
        : "";

  return (
    <div className="animate-fade-up border-t border-hairline pt-4">
      <p className="mono-label">Next move</p>
      <p className="mt-2 font-display text-[1.2rem] leading-snug text-ink">{action.title}</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{action.reason}</p>

      {action.kind === "sprint" && status === "idle" && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="mono-label">Duration</span>
          {action.payload.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setDuration(option)}
              aria-pressed={duration === option}
              className={`font-mono text-[11px] uppercase tracking-[0.12em] transition ${
                duration === option
                  ? "text-accent underline decoration-accent underline-offset-4"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {option} min
            </button>
          ))}
        </div>
      )}

      {action.kind === "draft" && status === "done" && draft && (
        <div className="mt-4 border-l border-hairline pl-4">
          <p className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed text-ink">
            {draft}
          </p>
        </div>
      )}

      {status === "error" && error && (
        <p role="alert" className="mt-3 text-xs leading-relaxed text-ink-muted">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {status === "done" && action.kind !== "draft" ? (
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
            {savedLabel}
          </span>
        ) : status === "done" && action.kind === "draft" ? (
          <button type="button" onClick={onCopyDraft} className="quiet-link">
            {copied ? "Copied" : "Copy draft"}
          </button>
        ) : status === "loading" ? (
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <span className="h-3 w-3 animate-spin rounded-full border border-hairline border-t-accent" />
            {action.kind === "draft" ? "Drafting…" : "Saving…"}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onApprove(action.kind === "sprint" ? duration : undefined)}
            className="quiet-link text-accent decoration-accent/40 hover:text-ink"
          >
            {status === "error" ? "Retry" : approveLabel}
          </button>
        )}

        <button type="button" onClick={onDismiss} className="quiet-link">
          Dismiss
        </button>
      </div>
    </div>
  );
}
