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
  const loadBars = Math.round(mentalLoad);
  const readyPercent = Math.round(readyForAction * 100);

  return (
    <section
      aria-label="6-Layer Brain Atlas"
      className="console-shell flex h-full flex-col rounded-[3px] border border-line p-5 md:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-saffron">
          03 / 6-Layer Brain Atlas
        </span>
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
          Local · evolving
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <BrainAtlas values={atlas} />

        <div className="space-y-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
              Strongest signal
            </p>
            <p className="mt-1 font-display text-[1.7rem] leading-tight text-paper">
              {turnCount > 0 ? ATLAS_META[top.layer].label : "No shape yet"}
            </p>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-saffron">
              {turnCount > 0
                ? `${Math.round(top.probability * 100)}% of your local shape`
                : "One dump starts the map"}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              <span>Mental load</span>
              <span className="text-muted">{mentalLoad.toFixed(1)} / 5</span>
            </div>
            <div className="mt-2 flex gap-1" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((level) => (
                <span
                  key={level}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                    level <= loadBars ? "bg-saffron" : "bg-paper/10"
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              <span>Ready for action</span>
              <span className="text-muted">{readyPercent}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper/10">
              <div
                className="h-full rounded-full bg-sage transition-[width] duration-700"
                style={{ width: `${readyPercent}%` }}
              />
            </div>
          </div>

          {prism?.needsClarification && (
            <p className="text-xs leading-relaxed text-muted">
              Signal unclear — the mirror asked a clarifying question. The Atlas still nudged
              lightly.
            </p>
          )}

          {!prism && turnCount > 0 && (
            <p className="text-xs leading-relaxed text-muted">
              Prism signal unavailable for the last turn. The Atlas held steady.
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-4">
        {ATLAS_LAYERS.map((layer) => (
          <div key={layer} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="text-muted">{ATLAS_META[layer].shortLabel}</span>
            <span className="font-mono text-[10px] text-faint">
              {Math.round(atlas[layer] * 100)}%
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
