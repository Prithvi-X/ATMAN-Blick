const BASE = process.env.ATMAN_BASE_URL ?? "http://localhost:3000";
const thought = "Kal presentation hai, par main aaj bhi scroll kar raha hoon.";

async function post(path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function main() {
  console.log(`ATMAN-Blick smoke → ${BASE}`);

  const prism = await post("/api/prism", { thought, language: "hinglish" });
  console.log(
    "prism",
    prism.status,
    prism.data?.atlasLayer,
    prism.data?.atlasTopProbability,
    "clarify:",
    prism.data?.needsClarification,
  );
  assert(prism.status === 200, `Prism failed: ${prism.status} ${JSON.stringify(prism.data)}`);
  assert(typeof prism.data.atlasLayer === "string", "Prism missing atlasLayer");
  assert(
    prism.data.mentalLoad >= 1 && prism.data.mentalLoad <= 5,
    "Prism mentalLoad out of range",
  );
  assert(typeof prism.data.readyForAction === "boolean", "Prism missing readyForAction");
  assert(
    typeof prism.data.needsClarification === "boolean",
    "Prism missing needsClarification",
  );

  const embed = await post("/api/embed", { text: thought });
  console.log("embed", embed.status, embed.data?.dimensions, embed.data?.embedding?.length);
  assert(embed.status === 200, `Embed failed: ${embed.status} ${JSON.stringify(embed.data)}`);
  assert(
    Array.isArray(embed.data.embedding) && embed.data.embedding.length === 768,
    "Embedding length is not 768",
  );
  const norm = Math.sqrt(
    embed.data.embedding.reduce((sum, value) => sum + value * value, 0),
  );
  assert(Math.abs(norm - 1) < 0.02, `Embedding norm is not ~1: ${norm}`);

  const mirror = await post("/api/mirror", {
    thought,
    language: "hinglish",
    prism: {
      atlasLayer: prism.data.atlasLayer,
      atlasTopProbability: prism.data.atlasTopProbability,
      mentalLoad: prism.data.mentalLoad,
      mentalLoadTopProbability: prism.data.mentalLoadTopProbability,
      readyForAction: prism.data.readyForAction,
      readyForActionProbability: prism.data.readyForActionProbability,
      readyForActionTopProbability: prism.data.readyForActionTopProbability,
      needsClarification: prism.data.needsClarification,
    },
    memories: [],
    recentTurns: [],
    goals: [],
  });
  console.log("mirror", mirror.status, mirror.data?.mode, mirror.data?.reply?.slice(0, 80));
  assert(mirror.status === 200, `Mirror failed: ${mirror.status} ${JSON.stringify(mirror.data)}`);
  assert(
    typeof mirror.data.reply === "string" && mirror.data.reply.length > 0,
    "Mirror reply missing",
  );
  assert(
    mirror.data.mode === (prism.data.needsClarification ? "clarify" : "mirror"),
    "Mirror mode does not match the Prism gate",
  );

  if (mirror.data.action) {
    const action = mirror.data.action;
    assert(
      typeof action.id === "string" &&
        typeof action.title === "string" &&
        typeof action.reason === "string",
      "Action proposal is malformed",
    );
    if (action.kind === "sprint") {
      assert(
        Array.isArray(action.payload.options) &&
          action.payload.options.join(",") === "5,15,25",
        "Sprint options must be 5,15,25",
      );
    }
    if (action.kind === "goal") {
      assert(
        Array.isArray(action.payload.steps) && action.payload.steps.length === 3,
        "Goal action must have exactly 3 steps",
      );
    }
  }

  const clarifyMirror = await post("/api/mirror", {
    thought,
    language: "hinglish",
    prism: {
      atlasLayer: prism.data.atlasLayer,
      atlasTopProbability: prism.data.atlasTopProbability,
      mentalLoad: prism.data.mentalLoad,
      mentalLoadTopProbability: prism.data.mentalLoadTopProbability,
      readyForAction: prism.data.readyForAction,
      readyForActionProbability: prism.data.readyForActionProbability,
      readyForActionTopProbability: prism.data.readyForActionTopProbability,
      needsClarification: true,
    },
    memories: [],
    recentTurns: [],
    goals: [],
  });
  assert(
    clarifyMirror.status === 200 && clarifyMirror.data.action === null,
    "Clarify mode must not propose an action",
  );

  const draftAction = {
    id: "act_smoke_draft",
    kind: "draft",
    title: "Draft the follow-up message to Rohan in Hinglish?",
    reason: "You said you still haven't replied to Rohan.",
    groundedIn: "I still haven't replied to Rohan",
    payload: {
      recipient: "Rohan",
      channel: "message",
      intent: "Follow up on the project update and ask for two more days",
      tone: "warm, direct, Hinglish",
      language: "hinglish",
    },
  };
  const action = await post("/api/action", {
    kind: "draft",
    language: "hinglish",
    thought: "I still haven't replied to Rohan about the project update.",
    action: draftAction,
  });
  console.log("action", action.status, action.data?.draft?.slice(0, 60));
  assert(action.status === 200, `Action failed: ${action.status} ${JSON.stringify(action.data)}`);
  assert(
    typeof action.data.draft === "string" && action.data.draft.length > 0,
    "Draft missing",
  );

  const badAction = await post("/api/action", {
    kind: "sprint",
    language: "hinglish",
    thought,
    action: {
      id: "act_smoke_sprint",
      kind: "sprint",
      title: "Start a 5-min sprint?",
      reason: "Test",
      groundedIn: thought,
      payload: { step: "Open the deck", durationMinutes: 5, options: [5, 15, 25] },
    },
  });
  assert(badAction.status === 400, "Non-draft action should be rejected");

  const shape = await post("/api/shape", {
    date: new Date().toLocaleDateString("en-CA"),
    language: "hinglish",
    turns: [
      {
        thought,
        question: mirror.data.reply,
        createdAt: new Date().toISOString(),
        prism: {
          atlasLayer: prism.data.atlasLayer,
          atlasTopProbability: prism.data.atlasTopProbability,
          mentalLoad: prism.data.mentalLoad,
          readyForAction: prism.data.readyForAction,
        },
      },
    ],
    atlas: prism.data.atlasProbabilities,
    mentalLoad: prism.data.mentalLoad,
    readyForAction: prism.data.readyForActionProbability,
  });
  console.log("shape", shape.status, shape.data?.shape?.deepMove?.title);
  assert(shape.status === 200, `Shape failed: ${shape.status} ${JSON.stringify(shape.data)}`);

  const shapeData = shape.data.shape;
  assert(shapeData && typeof shapeData.reflection === "string", "Shape reflection missing");

  for (const key of ["deepMove", "easyWin", "dropToday"]) {
    const item = shapeData[key];
    assert(
      item &&
        typeof item.title === "string" &&
        typeof item.why === "string" &&
        typeof item.sourceQuote === "string",
      `Shape ${key} is malformed`,
    );
    assert(
      normalize(thought).includes(normalize(item.sourceQuote)),
      `Shape ${key}.sourceQuote is not grounded: ${item.sourceQuote}`,
    );
  }

  console.log("All smoke checks passed.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
