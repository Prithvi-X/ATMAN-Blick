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

export type ActionKind = "draft" | "sprint" | "goal" | "idea";

export type DraftChannel = "message" | "email" | "pitch" | "other";

export type DraftActionPayload = {
  recipient: string;
  channel: DraftChannel;
  intent: string;
  tone: string;
  language: LanguageCode;
};

export type SprintActionPayload = {
  step: string;
  durationMinutes: number;
  options: number[];
};

export type GoalActionPayload = {
  goalTitle: string;
  steps: string[];
};

export type IdeaActionPayload = {
  ideaTitle: string;
  note: string;
};

export type ActionProposal =
  | {
      id: string;
      kind: "draft";
      title: string;
      reason: string;
      groundedIn: string;
      payload: DraftActionPayload;
    }
  | {
      id: string;
      kind: "sprint";
      title: string;
      reason: string;
      groundedIn: string;
      payload: SprintActionPayload;
    }
  | {
      id: string;
      kind: "goal";
      title: string;
      reason: string;
      groundedIn: string;
      payload: GoalActionPayload;
    }
  | {
      id: string;
      kind: "idea";
      title: string;
      reason: string;
      groundedIn: string;
      payload: IdeaActionPayload;
    };

export type GoalStep = {
  id: string;
  text: string;
  done: boolean;
};

export type Goal = {
  id: string;
  title: string;
  steps: GoalStep[];
  createdAt: string;
  status: "active" | "done";
};

export type Idea = {
  id: string;
  title: string;
  note: string;
  createdAt: string;
};

export type CompletedSprint = {
  id: string;
  title: string;
  step: string;
  durationMinutes: number;
  completedAt: string;
  goalId?: string;
  goalStepId?: string;
};

export type CompletedSprints = {
  count: number;
  recent: CompletedSprint[];
};

export type ShapeChecks = {
  deepMove: boolean;
  easyWin: boolean;
  dropToday: boolean;
};

export type ActiveGoalContext = {
  id: string;
  title: string;
  steps: GoalStep[];
  createdAt: string;
};

export type ActiveSprint = {
  id: string;
  title: string;
  step: string;
  durationMinutes: number;
  startedAt: string;
  endsAt: number | null;
  remainingSeconds: number;
  status: "running" | "paused" | "finished";
  goalId?: string;
  goalStepId?: string;
};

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
  checks: ShapeChecks;
};

export type VaultState = {
  version: 2;
  createdAt: string;
  turns: VaultTurn[];
  atlas: AtlasVector;
  mentalLoad: number;
  readyForAction: number;
  shape: TodayShapeRecord | null;
  goals: Goal[];
  ideas: Idea[];
  completedSprints: CompletedSprints;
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
  goals?: ActiveGoalContext[];
};

export type MirrorResponse = {
  reply: string;
  mode: MirrorMode;
  action: ActionProposal | null;
  model: string;
};

export type ActionRequest = {
  kind: "draft";
  language: LanguageCode;
  thought: string;
  action: ActionProposal;
};

export type ActionResponse = {
  actionId: string;
  kind: "draft";
  draft: string;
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
