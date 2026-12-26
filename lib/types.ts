export const ATLAS_LAYERS = [
  "episodic_memory",
  "semantic_frameworks",
  "procedural_execution",
  "self_model_identity",
  "predictive_foresight",
  "social_resonance",
] as const;

export type AtlasLayer = (typeof ATLAS_LAYERS)[number];

export type AtlasVector = Record<AtlasLayer, number>;

export type LanguageCode =
  | "en"
  | "hinglish"
  | "hi"
  | "bn"
  | "ta"
  | "te"
  | "mr"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "or";

export type MirrorMode = "mirror" | "clarify";

export type PrismGate = {
  atlasThreshold: number;
  actionThreshold: number;
  atlasConfident: boolean;
  loadConfident: boolean;
  actionConfident: boolean;
};

export type PrismSignal = {
  atlasLayer: AtlasLayer;
  atlasProbabilities: AtlasVector;
  atlasTopProbability: number;
  mentalLoad: number;
  mentalLoadTopProbability: number;
  readyForAction: boolean;
  readyForActionProbability: number;
  readyForActionTopProbability: number;
  needsClarification: boolean;
  gate: PrismGate;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
};

export type MirrorPrismContext = Pick<
  PrismSignal,
  | "atlasLayer"
  | "atlasTopProbability"
  | "mentalLoad"
  | "mentalLoadTopProbability"
  | "readyForAction"
  | "readyForActionProbability"
  | "readyForActionTopProbability"
  | "needsClarification"
>;

export type MemoryEcho = {
  thought: string;
  question: string;
  similarity: number;
  createdAt: string;
};

export type RecentTurn = {
  thought: string;
  question: string;
};

export type VaultTurn = {
  id: string;
  createdAt: string;
  language: LanguageCode;
  thought: string;
  question: string;
  mode: MirrorMode;
  embedding: number[] | null;
  prism: PrismSignal | null;
};

export type ShapeItem = {
  title: string;
  why: string;
  sourceQuote: string;
};

export type TodayShape = {
  reflection: string;
  deepMove: ShapeItem;
  easyWin: ShapeItem;
  dropToday: ShapeItem;
};

export type TodayShapeRecord = {
  date: string;
  generatedAt: string;
  turnCount: number;
  language: LanguageCode;
  shape: TodayShape;
};

export type VaultState = {
  version: 1;
  createdAt: string;
  turns: VaultTurn[];
  atlas: AtlasVector;
  mentalLoad: number;
  readyForAction: number;
  shape: TodayShapeRecord | null;
};

export type ApiError = {
  error: string;
  code: string;
  requestId?: string;
};

export type PrismRequest = {
  thought: string;
  language: LanguageCode;
  sessionContext?: RecentTurn[];
  rollingAtlas?: AtlasVector;
};

export type PrismResponse = PrismSignal;

export type MirrorRequest = {
  thought: string;
  language: LanguageCode;
  prism?: MirrorPrismContext | null;
  memories?: MemoryEcho[];
  recentTurns?: RecentTurn[];
};

export type MirrorResponse = {
  reply: string;
  mode: MirrorMode;
  model: string;
};

export type EmbedRequest = {
  text: string;
};

export type EmbedResponse = {
  embedding: number[];
  dimensions: number;
  model: string;
  usage?: {
    promptTokens: number;
    totalTokens: number;
  };
};

export type ShapeTurnInput = {
  thought: string;
  question: string;
  createdAt?: string;
  prism?: Partial<MirrorPrismContext> | null;
};

export type ShapeRequest = {
  date: string;
  language: LanguageCode;
  turns: ShapeTurnInput[];
  atlas?: AtlasVector;
  mentalLoad?: number;
  readyForAction?: number;
};

export type ShapeResponse = {
  date: string;
  language: LanguageCode;
  shape: TodayShape;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    reasoningTokens: number;
  };
};
