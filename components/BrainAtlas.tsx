"use client";

import { useEffect, useRef, useState } from "react";
import { ATLAS_META } from "@/lib/atlas";
import { ATLAS_LAYERS, type AtlasVector } from "@/lib/types";

const SIZE = 280;
const CENTER = SIZE / 2;
const RADIUS = 92;
const LABEL_RADIUS = 118;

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
      const radius = RADIUS * Math.min(1, Math.max(0.08, value * 2.2));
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
    const duration = 650;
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
    <div className="relative mx-auto w-full max-w-[280px]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`6-Layer Brain Atlas: ${label}`}
        className="h-auto w-full overflow-visible"
      >
        {[0.33, 0.66, 1].map((scale) => (
          <polygon
            key={scale}
            points={gridPoints(scale)}
            fill="none"
            stroke="rgba(242,237,226,0.08)"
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
              stroke="rgba(242,237,226,0.07)"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={valuePoints(ordered)}
          fill="rgba(233,161,90,0.13)"
          stroke="#e9a15a"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {ordered.map((value, index) => {
          const radius = RADIUS * Math.min(1, Math.max(0.08, value * 2.2));
          const point = polarPoint(index, radius);
          return (
            <circle
              key={ATLAS_LAYERS[index]}
              cx={point.x}
              cy={point.y}
              r="2.4"
              fill="#e9a15a"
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
              className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-muted"
            >
              {ATLAS_META[layer].shortLabel}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
