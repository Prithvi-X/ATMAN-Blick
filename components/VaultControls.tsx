"use client";

export function VaultControls({
  count,
  onClear,
  disabled = false,
}: {
  count: number;
  onClear: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
      <span className="hidden sm:inline">Vault</span>
      <span>
        {count} {count === 1 ? "moment" : "moments"}
      </span>
      {count > 0 && (
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="underline decoration-hairline underline-offset-4 transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear
        </button>
      )}
    </div>
  );
}
