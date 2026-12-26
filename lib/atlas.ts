import { ATLAS_LAYERS, type AtlasLayer, type AtlasVector } from "./types";

export const ATLAS_META: Record<
  AtlasLayer,
  { label: string; shortLabel: string; description: string }
> = {
  episodic_memory: {
    label: "Episodic Memory",
    shortLabel: "Episodic",
    description: "Specific moments, memories, and lived events.",
  },
  semantic_frameworks: {
    label: "Semantic Frameworks",
    shortLabel: "Semantic",
    description: "Concepts, meaning-making, and connected ideas.",
  },
  procedural_execution: {
    label: "Procedural Execution",
    shortLabel: "Procedural",
    description: "Starting, planning, doing, and follow-through.",
  },
  self_model_identity: {
    label: "Self-Model Identity",
    shortLabel: "Self-Model",
    description: "Beliefs, values, worth, and who you are becoming.",
  },
  predictive_foresight: {
    label: "Predictive Foresight",
    shortLabel: "Foresight",
    description: "Anticipating outcomes and simulating what comes next.",
  },
  social_resonance: {
    label: "Social Resonance",
    shortLabel: "Social",
    description: "Relationships, belonging, expectations, and attunement.",
  },
};

export const ATLAS_CONFIDENCE_THRESHOLD = 0.45;
export const ACTION_CONFIDENCE_THRESHOLD = 0.65;
export const ATLAS_BLEND_CONFIDENT = 0.6;
export const ATLAS_BLEND_LOW_CONFIDENCE = 0.25;
export const INITIAL_MENTAL_LOAD = 3;
export const INITIAL_READY_FOR_ACTION = 0.5;

export const UNIFORM_ATLAS: AtlasVector = {
  episodic_memory: 1 / 6,
  semantic_frameworks: 1 / 6,
  procedural_execution: 1 / 6,
  self_model_identity: 1 / 6,
  predictive_foresight: 1 / 6,
  social_resonance: 1 / 6,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function isAtlasLayer(value: unknown): value is AtlasLayer {
  return typeof value === "string" && (ATLAS_LAYERS as readonly string[]).includes(value);
}

export function isAtlasVector(value: unknown): value is AtlasVector {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return ATLAS_LAYERS.every(
    (layer) => typeof record[layer] === "number" && Number.isFinite(record[layer]),
  );
}

export function normalizeAtlas(vector: AtlasVector): AtlasVector {
  const total = ATLAS_LAYERS.reduce((sum, layer) => sum + Math.max(0, vector[layer]), 0);
  if (total <= 0) return { ...UNIFORM_ATLAS };

  const normalized = {} as AtlasVector;
  for (const layer of ATLAS_LAYERS) {
    normalized[layer] = Math.max(0, vector[layer]) / total;
  }
  return normalized;
}

export function blendAtlas(prev: AtlasVector, next: AtlasVector, weight: number): AtlasVector {
  const safeWeight = clamp(weight, 0, 1);
  const blended = {} as AtlasVector;
  for (const layer of ATLAS_LAYERS) {
    blended[layer] = prev[layer] * (1 - safeWeight) + next[layer] * safeWeight;
  }
  return normalizeAtlas(blended);
}

export function topLayer(vector: AtlasVector): { layer: AtlasLayer; probability: number } {
  let bestLayer: AtlasLayer = ATLAS_LAYERS[0];
  let bestProbability = vector[bestLayer];

  for (const layer of ATLAS_LAYERS) {
    if (vector[layer] > bestProbability) {
      bestLayer = layer;
      bestProbability = vector[layer];
    }
  }

  return { layer: bestLayer, probability: bestProbability };
}
