import { ATLAS_META, topLayer } from "@/lib/atlas";
import { ATLAS_LAYERS, type AtlasVector, type PrismSignal } from "@/lib/types";
import { BrainAtlas } from "./BrainAtlas";

export function AtlasPanel({
  atlas,
  mentalLoad,
  readyForAction,
  prism,
  turnCount,
}: {
  atlas: AtlasVector;
  mentalLoad: number;
  readyForAction: number;
  prism: PrismSignal | null;
  turnCount: number;
}) {
  const top = topLayer(atlas);
  const readyPercent = Math.round(readyForAction * 100);

  return (
    <section
      aria-label="6-Layer Brain Atlas"
      className="grid grid-cols-1 items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]"
    >
      <BrainAtlas values={atlas} />

      <div className="space-y-5">
        <div>
          <p className="mono-label">Dominant layer</p>
          <p className="mt-2 font-display text-[1.4rem] leading-tight text-ink">
            {ATLAS_META[top.layer].label}
          </p>
          <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-ink-muted">
            {Math.round(top.probability * 100)}% · {turnCount}{" "}
            {turnCount === 1 ? "turn" : "turns"}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Metric label="Load" value={`${mentalLoad.toFixed(1)} / 5`} />
          <Metric label="Ready" value={`${readyPercent}%`} />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {ATLAS_LAYERS.map((layer) => (
            <span
              key={layer}
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted"
            >
              {ATLAS_META[layer].shortLabel} {Math.round(atlas[layer] * 100)}%
            </span>
          ))}
        </div>

        {prism?.needsClarification && (
          <p className="text-xs leading-relaxed text-ink-muted">
            Signal unclear — the mirror asked a clarifying question. The Atlas still nudged
            lightly.
          </p>
        )}

        {!prism && turnCount > 0 && (
          <p className="text-xs leading-relaxed text-ink-muted">
            Prism signal unavailable for the last turn. The Atlas held steady.
          </p>
        )}
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mono-label">{label}</p>
      <p className="mt-1 font-mono text-[12px] tracking-[0.08em] text-ink">{value}</p>
    </div>
  );
}
