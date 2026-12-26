"use client";

import { useEffect, useRef, useState } from "react";
import { getRemainingSeconds } from "@/lib/sprint";
import type { ActiveSprint } from "@/lib/types";

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function FocusSprint({
  sprint,
  onPause,
  onResume,
  onComplete,
  onStop,
  onTimeUp,
}: {
  sprint: ActiveSprint;
  onPause: () => void;
  onResume: () => void;
  onComplete: () => void;
  onStop: () => void;
  onTimeUp: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const timeUpCalled = useRef(false);

  useEffect(() => {
    timeUpCalled.current = false;
  }, [sprint.id]);

  useEffect(() => {
    if (sprint.status !== "running") return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [sprint.status]);

  const remaining = getRemainingSeconds(sprint, now);

  useEffect(() => {
    if (sprint.status === "running" && remaining <= 0 && !timeUpCalled.current) {
      timeUpCalled.current = true;
      onTimeUp();
    }
  }, [onTimeUp, remaining, sprint.status]);

  const finished = sprint.status === "finished" || remaining <= 0;

  return (
    <div className="animate-fade-up border-t border-hairline pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="mono-label">Focus Sprint</p>
        <span className="font-mono text-[11px] tracking-[0.12em] text-ink-muted">
          {sprint.durationMinutes} min
        </span>
      </div>

      <p className="mt-2 font-display text-[1.25rem] leading-snug text-ink">{sprint.step}</p>

      <p
        className="mt-3 font-mono text-[2rem] leading-none tracking-[0.04em] text-ink"
        aria-live="off"
      >
        {finished ? "00:00" : formatClock(remaining)}
      </p>

      {finished && (
        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Time&apos;s up. Complete the sprint to log the win.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {!finished && sprint.status === "running" && (
          <button type="button" onClick={onPause} className="quiet-link">
            Pause
          </button>
        )}
        {!finished && sprint.status === "paused" && (
          <button type="button" onClick={onResume} className="quiet-link text-accent decoration-accent/40">
            Resume
          </button>
        )}
        <button type="button" onClick={onComplete} className="quiet-link text-accent decoration-accent/40">
          Complete
        </button>
        <button type="button" onClick={onStop} className="quiet-link">
          Stop
        </button>
      </div>
    </div>
  );
}
