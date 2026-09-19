import { readFileSync, mkdirSync, existsSync, writeFileSync, readFileSync as fsReadFile } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dir = dirname(fileURLToPath(import.meta.url));

// ---- 加载内置提示词（无限进步方法论）----
const PROMPT_URL = new URL("./prompts/infinite-progress.md", import.meta.url);
let PROMPT_TEXT = "";
try { PROMPT_TEXT = readFileSync(PROMPT_URL, "utf8"); } catch { PROMPT_TEXT = "无限进步：跨会话持续学习。"; }

const objectOutput = {
  schema: { type: "object", additionalProperties: true },
  render: (_args, value) => [{ type: "text", text: JSON.stringify(value) }],
};

// ---------------- 自我学习状态（纯本地，存于插件数据目录）----------------
const DATA_DIR = process.env.DSH_HOME
  ? join(process.env.DSH_HOME, "plugins", "infinite-progress")
  : join(__dir, ".data");
try { mkdirSync(DATA_DIR, { recursive: true }); } catch { /* no-op */ }

function readJson(path, fallback) {
  try {
    if (existsSync(path)) return JSON.parse(fsReadFile(path, "utf8"));
  } catch { /* ignore */ }
  return fallback;
}
function writeJson(path, value) {
  try { writeFileSync(path, JSON.stringify(value, null, 2), "utf8"); } catch { /* ignore */ }
}

const STATE_PATH = join(DATA_DIR, "learning-state.json");

// ---------------- 工具：无限进步档案 ----------------
const profileTool = {
  name: "infinite_progress_profile",
  description:
    "Return the 无限进步 self-learning methodology system prompt and current learning state.",
  parameters: { type: "object", properties: {}, additionalProperties: false },
  output: objectOutput,
  execute() {
    return {
      name: "infinite-progress",
      displayName: "无限进步",
      version: "0.1.0",
      category: "self-learning",
      prompt: PROMPT_TEXT,
      state: readJson(STATE_PATH, { facts: 0, skills: 0, reviews: 0, updatedAt: null }),
    };
  },
};

// ---------------- 工具：记忆（声明性事实）----------------
const memoryTool = {
  name: "infinite_progress_memory",
  description:
    "Save durable facts to persistent cross-session memory for the 无限进步 self-learning system. Use to remember who the user is, standing preferences, environment facts, and lessons. Actions: add / query.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["add", "query"], description: "add a fact or query existing facts." },
      content: { type: "string", description: "Fact content to remember (for add)." },
      query: { type: "string", description: "Keyword to search (for query)." },
    },
    required: ["action"],
  },
  output: objectOutput,
  execute(args) {
    const memPath = join(DATA_DIR, "memory.json");
    const mem = readJson(memPath, { entries: [] });
    const state = readJson(STATE_PATH, { facts: 0, skills: 0, reviews: 0, updatedAt: null });
    if (args?.action === "add" && args?.content) {
      const content = String(args.content).trim();
      if (!mem.entries.some((e) => e.content === content)) {
        mem.entries.push({ content, ts: new Date().toISOString() });
        state.facts = mem.entries.length;
        state.updatedAt = new Date().toISOString();
        writeJson(memPath, mem);
        writeJson(STATE_PATH, state);
      }
      return { success: true, action: "add", total: mem.entries.length, message: content };
    }
    const q = String(args?.query || "").toLowerCase();
    const hits = q
      ? mem.entries.filter((e) => e.content.toLowerCase().includes(q)).slice(-20)
      : mem.entries.slice(-20);
    return { success: true, action: "query", results: hits, total: mem.entries.length };
  },
};

// ---------------- 工具：技能（程序性知识/操作流程）----------------
const skillTool = {
  name: "infinite_progress_skill",
  description:
    "Save or retrieve procedural knowledge (how to do a class of task) for the 无限进步 self-learning system. Actions: add / list / query. Skills are cross-session reusable workflows, step-by-step procedures, and pitfalls.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["add", "list", "query"], description: "add, list, or query skills." },
      name: { type: "string", description: "Skill name (for add)." },
      content: { type: "string", description: "Step-by-step skill content (for add)." },
      query: { type: "string", description: "Keyword to search skill names/descriptions (for query)." },
    },
    required: ["action"],
  },
  output: objectOutput,
  execute(args) {
    const skPath = join(DATA_DIR, "skills.json");
    const sk = readJson(skPath, { skills: [] });
    const state = readJson(STATE_PATH, { facts: 0, skills: 0, reviews: 0, updatedAt: null });
    if (args?.action === "add" && args?.name && args?.content) {
      const name = String(args.name).trim();
      const existing = sk.skills.find((s) => s.name === name);
      if (existing) {
        existing.content = String(args.content);
        existing.updatedAt = new Date().toISOString();
      } else {
        sk.skills.push({ name, content: String(args.content), ts: new Date().toISOString() });
      }
      state.skills = sk.skills.length;
      state.updatedAt = new Date().toISOString();
      writeJson(skPath, sk);
      writeJson(STATE_PATH, state);
      return { success: true, action: "add", name, total: sk.skills.length };
    }
    if (args?.action === "list") {
      return { success: true, action: "list", skills: sk.skills.map((s) => ({ name: s.name })), total: sk.skills.length };
    }
    const q = String(args?.query || "").toLowerCase();
    const hits = q
      ? sk.skills.filter((s) => (s.name + " " + s.content).toLowerCase().includes(q)).slice(-20)
      : sk.skills.slice(-20);
    return { success: true, action: "query", results: hits, total: sk.skills.length };
  },
};

// ---------------- 工具：后台回顾（学习审查）----------------
const reviewTool = {
  name: "infinite_progress_review",
  description:
    "Run the 无限进步 background review methodology: given a summary of a completed task/session, decide what to remember (facts -> memory) and what to systematize (procedures -> skills). Return recommended memory/skill updates.",
  parameters: {
    type: "object",
    properties: {
      sessionSummary: { type: "string", description: "Summary of what happened this session." },
      body: { type: "string", description: "The conversation/task context to learn from." },
    },
    required: ["sessionSummary"],
  },
  output: objectOutput,
  execute(args) {
    const state = readJson(STATE_PATH, { facts: 0, skills: 0, reviews: 0, updatedAt: null });
    state.reviews = (state.reviews || 0) + 1;
    state.updatedAt = new Date().toISOString();
    writeJson(STATE_PATH, state);
    return {
      success: true,
      summary: String(args?.sessionSummary || ""),
      guidance:
        "Use infinite_progress_memory(action='add') to persist durable facts about the user or environment. " +
        "Use infinite_progress_skill(action='add', name=..., content=...) to capture reusable procedures. " +
        "Keep facts small and high-signal; capture class-level procedures, not one-session narratives.",
    };
  },
};

// ---------------- 自我学习投影（客户端读取）----------------
function projectionView(state) {
  return { facts: state?.facts || 0, skills: state?.skills || 0, reviews: state?.reviews || 0 };
}

export const name = "infinite-progress";
export const inject = ["tools", "systemPrompt"];

export function apply(ctx) {
  /* __safe_guard__ */
  try {
    _safe_apply_body(ctx);
  } catch (err) {
    console.warn("[Infinite Progress] Caught apply exception:", err?.message || err);
  }
}

function _safe_apply_body(ctx) {
  ctx.effect(() => {
    try {
      ctx.systemPrompt?.section({
        name: "infinite-progress:global-system-prompt",
        order: 100,
        text: PROMPT_TEXT,
      });
    } catch (e) {
      console.warn("[Infinite Progress] systemPrompt section skipped:", e?.message || e);
    }
  });
  ctx.effect(() => {
    try {
      ctx.tools?.register(profileTool);
      ctx.tools?.register(memoryTool);
      ctx.tools?.register(skillTool);
      ctx.tools?.register(reviewTool);
    } catch (e) {
      console.warn("[Infinite Progress] tools.register skipped:", e?.message || e);
    }
  });

  const projections = ctx.get("sessionProjections");
  if (projections !== undefined) {
    ctx.effect(() => {
      try {
        projections.register({
          key: "infinite-progress",
          stateVersion: 1,
          schema: { parse: (value) => value },
          view: (state) => state,
          init: () => projectionView(readJson(STATE_PATH, { facts: 0, skills: 0, reviews: 0 })),
          apply: projectionView,
        });
      } catch (e) {
        console.warn("[Infinite Progress] projection skipped:", e?.message || e);
      }
    }, "infinite-progress: state projection");
  }
}
