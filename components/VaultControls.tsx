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
    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
      <span className="hidden sm:inline">Local vault</span>
      <span className="text-muted">
        {count} {count === 1 ? "moment" : "moments"}
      </span>
      {count > 0 && (
        <>
          <span className="h-3 w-px bg-paper/10" />
          <button
            type="button"
            onClick={onClear}
            disabled={disabled}
            className="uppercase tracking-[0.18em] text-muted transition hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear
          </button>
        </>
      )}
    </div>
  );
}
