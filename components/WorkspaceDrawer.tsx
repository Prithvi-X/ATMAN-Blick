"use client";

import { useEffect, useRef } from "react";
import type { Goal, VaultState } from "@/lib/types";

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function WorkspaceDrawer({
  open,
  onClose,
  vault,
  onToggleGoalStep,
  onStartSprint,
  sprintActive = false,
}: {
  open: boolean;
  onClose: () => void;
  vault: VaultState;
  onToggleGoalStep: (goalId: string, stepId: string) => void;
  onStartSprint: (step: string, goalId: string, goalStepId: string) => void;
  sprintActive?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const activeGoals = vault.goals.filter((goal) => goal.status === "active");
  const doneGoals = vault.goals.filter((goal) => goal.status === "done");

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <button
        type="button"
        aria-label="Close Goals and Ideas"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/60"
      />

      <aside
        id="workspace-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Goals and Ideas"
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-hairline bg-surface p-6 transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-hairline pb-4">
          <h2 className="mono-label">Goals &amp; Ideas</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            className="quiet-link"
          >
            Close
          </button>
        </div>

        <section className="mt-6">
          <p className="mono-label">Active goals</p>
          {activeGoals.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              No active goals yet. Approve a Goal card from a mirror reply.
            </p>
          ) : (
            <div className="mt-4 space-y-6">
              {activeGoals.map((goal) => (
                <GoalBlock
                  key={goal.id}
                  goal={goal}
                  onToggleStep={onToggleGoalStep}
                  onStartSprint={onStartSprint}
                  sprintActive={sprintActive}
                />
              ))}
            </div>
          )}
        </section>

        {doneGoals.length > 0 && (
          <section className="mt-8 border-t border-hairline pt-6">
            <p className="mono-label">Done</p>
            <div className="mt-4 space-y-4">
              {doneGoals.map((goal) => (
                <div key={goal.id}>
                  <p className="font-display text-[1.1rem] leading-snug text-ink-muted line-through decoration-hairline">
                    {goal.title}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    {goal.steps.length} steps · {formatDate(goal.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-8 border-t border-hairline pt-6">
          <p className="mono-label">Ideas</p>
          {vault.ideas.length === 0 ? (
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              No ideas saved yet. Approve an Idea card from a mirror reply.
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {vault.ideas.map((idea) => (
                <article key={idea.id}>
                  <h3 className="font-display text-[1.15rem] leading-snug text-ink">
                    {idea.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">{idea.note}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    {formatDate(idea.createdAt)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {vault.completedSprints.count > 0 && (
          <section className="mt-8 border-t border-hairline pt-6">
            <p className="mono-label">
              Sprints completed · {vault.completedSprints.count}
            </p>
            <div className="mt-3 space-y-1">
              {vault.completedSprints.recent.slice(0, 5).map((sprint) => (
                <p key={sprint.id} className="text-xs leading-relaxed text-ink-muted">
                  {sprint.step} · {sprint.durationMinutes} min
                </p>
              ))}
            </div>
          </section>
        )}
      </aside>
    </div>
  );
}

function GoalBlock({
  goal,
  onToggleStep,
  onStartSprint,
  sprintActive,
}: {
  goal: Goal;
  onToggleStep: (goalId: string, stepId: string) => void;
  onStartSprint: (step: string, goalId: string, goalStepId: string) => void;
  sprintActive: boolean;
}) {
  return (
    <article>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-[1.2rem] leading-snug text-ink">{goal.title}</h3>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          {formatDate(goal.createdAt)}
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {goal.steps.map((step) => (
          <div key={step.id} className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onToggleStep(goal.id, step.id)}
              aria-pressed={step.done}
              aria-label={`${step.done ? "Mark undone" : "Mark done"}: ${step.text}`}
              className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition ${
                step.done
                  ? "border-accent bg-accent text-canvas"
                  : "border-hairline text-transparent hover:border-accent"
              }`}
            >
              <CheckIcon />
            </button>

            <div className="min-w-0 flex-1">
              <p
                className={`text-sm leading-relaxed ${
                  step.done ? "text-ink-muted line-through decoration-hairline" : "text-ink"
                }`}
              >
                {step.text}
              </p>
              {!step.done && (
                <button
                  type="button"
                  onClick={() => onStartSprint(step.text, goal.id, step.id)}
                  disabled={sprintActive}
                  title={sprintActive ? "Finish or stop the current sprint first" : undefined}
                  className="quiet-link mt-1 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Start Sprint
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </article>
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
