"use client";

import { useEffect, useRef, useState } from "react";
import { ATLAS_META } from "@/lib/atlas";
import { ATLAS_LAYERS, type AtlasVector } from "@/lib/types";

const SIZE = 200;
const CENTER = SIZE / 2;
const RADIUS = 70;
const LABEL_RADIUS = 88;

function polarPoint(index: number, radius: number) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / ATLAS_LAYERS.length;
  return {
    x: CENTER + Math.cos(angle) * radius,
    y: CENTER + Math.sin(angle) * radius,
  };
}

function gridPoints(scale: number): string {
  return ATLAS_LAYERS.map((_, index) => {
    const point = polarPoint(index, RADIUS * scale);
    return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
  }).join(" ");
}

function valuePoints(values: number[]): string {
  return values
    .map((value, index) => {
      const radius = RADIUS * Math.min(1, Math.max(0.08, value * 2.1));
      const point = polarPoint(index, radius);
      return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
    })
    .join(" ");
}

function useAnimatedAtlas(target: AtlasVector): AtlasVector {
  const [display, setDisplay] = useState<AtlasVector>(target);
  const displayRef = useRef<AtlasVector>(target);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      displayRef.current = target;
      setDisplay(target);
      return;
    }

    const from = displayRef.current;
    const start = performance.now();
    const duration = 560;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = {} as AtlasVector;

      for (const layer of ATLAS_LAYERS) {
        next[layer] = from[layer] + (target[layer] - from[layer]) * eased;
      }

      displayRef.current = next;
      setDisplay(next);

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return display;
}

export function BrainAtlas({ values }: { values: AtlasVector }) {
  const display = useAnimatedAtlas(values);
  const ordered = ATLAS_LAYERS.map((layer) => display[layer]);
  const label = ATLAS_LAYERS.map(
    (layer) => `${ATLAS_META[layer].label} ${Math.round(values[layer] * 100)}%`,
  ).join(", ");

  return (
    <div className="mx-auto w-full max-w-[200px]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`6-Layer Brain Atlas: ${label}`}
        className="h-auto w-full overflow-visible text-accent"
      >
        {[0.33, 0.66, 1].map((scale) => (
          <polygon
            key={scale}
            points={gridPoints(scale)}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        ))}

        {ATLAS_LAYERS.map((layer, index) => {
          const point = polarPoint(index, RADIUS);
          return (
            <line
              key={layer}
              x1={CENTER}
              y1={CENTER}
              x2={point.x}
              y2={point.y}
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={valuePoints(ordered)}
          fill="rgba(214, 184, 141, 0.06)"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {ordered.map((value, index) => {
          const radius = RADIUS * Math.min(1, Math.max(0.08, value * 2.1));
          const point = polarPoint(index, radius);
          return (
            <circle
              key={ATLAS_LAYERS[index]}
              cx={point.x}
              cy={point.y}
              r="2"
              fill="currentColor"
            />
          );
        })}

        {ATLAS_LAYERS.map((layer, index) => {
          const point = polarPoint(index, LABEL_RADIUS);
          const angle = -Math.PI / 2 + (index * Math.PI * 2) / ATLAS_LAYERS.length;
          const cos = Math.cos(angle);
          const anchor = cos > 0.25 ? "start" : cos < -0.25 ? "end" : "middle";

          return (
            <text
              key={layer}
              x={point.x}
              y={point.y}
              textAnchor={anchor}
              dominantBaseline="middle"
              fill="currentColor"
              className="font-mono text-[8px] uppercase tracking-[0.08em] text-ink-muted"
            >
              {ATLAS_META[layer].shortLabel}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
