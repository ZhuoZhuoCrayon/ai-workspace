import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SessionStore, conversationKey } from "../src/store.js";
import { loadConfig } from "../src/config.js";
import { temporary, message } from "./helpers.js";

test("状态目录锁定、原子持久化、权限和损坏检测", () => {
  const temp = temporary();
  let store = new SessionStore(temp.directory);
  try {
    assert.throws(() => new SessionStore(temp.directory), /锁定/);
    const key = conversationKey(message("hi"));
    store.put(key, {
      selectedAgent: "cursor",
      sessions: { cursor: "cursor-session" },
      updatedAt: Date.now(),
    });
    assert.equal(
      statSync(join(temp.directory, "sessions.json")).mode & 0o777,
      0o600,
    );
    assert.equal(statSync(temp.directory).mode & 0o777, 0o700);
    const clone = store.get(key)!;
    clone.selectedAgent = "codex";
    assert.equal(store.get(key)!.selectedAgent, "cursor");
    store.close();
    store = new SessionStore(temp.directory);
    assert.equal(store.get(key)!.sessions.cursor, "cursor-session");
    store.close();
    writeFileSync(join(temp.directory, "sessions.json"), "invalid");
    assert.throws(() => new SessionStore(temp.directory));
    writeFileSync(
      join(temp.directory, "sessions.json"),
      JSON.stringify({ version: 1, sessions: [] }),
    );
    store = new SessionStore(temp.directory);
  } finally {
    store.close();
    temp.cleanup();
  }
});

test("配置拒绝旧执行器和错误类型，相对路径按配置目录解析", () => {
  const temp = temporary(),
    file = join(temp.directory, "config.json");
  try {
    writeFileSync(
      file,
      JSON.stringify({
        workspace: ".",
        agents: { codex: { writable: false } },
      }),
    );
    const cfg = loadConfig(file);
    assert.equal(
      cfg.workspace.endsWith(temp.directory.split("/").at(-1)!),
      true,
    );
    assert.equal(cfg.defaultAgent, "codex");
    assert.equal(cfg.agents.cursor.writable, false);
    assert.equal(cfg.idleTimeoutMs, 600_000);
    assert.equal(cfg.hardTimeoutMs, 3_600_000);
    assert.equal(cfg.wecom.streamWindowMs, 570_000);
    for (const streamWindowMs of [300_000, 570_000]) {
      writeFileSync(file, JSON.stringify({ wecom: { streamWindowMs } }));
      assert.equal(loadConfig(file).wecom.streamWindowMs, streamWindowMs);
    }
    for (const invalid of [
      { defaultAgent: "claude" },
      { agents: { claude: {} } },
      { agents: { cursor: { writable: "yes" } } },
      { agents: { codex: { networkAccess: "yes" } } },
      { agents: { codex: { fullAccess: "yes" } } },
      { agents: { cursor: { fullAccess: true } } },
      { timeoutMs: 0 },
      { idleTimeoutMs: 0 },
      { hardTimeoutMs: -1 },
      { idleTimeoutMs: "600000" },
      { wecom: { allowedUsers: ["*"] } },
      { wecom: { streamWindowMs: 570_001 } },
      { agents: { codex: { models: ["--bad"] } } },
    ]) {
      writeFileSync(file, JSON.stringify(invalid));
      assert.throws(() => loadConfig(file));
    }
  } finally {
    temp.cleanup();
  }
});

test("旧绝对时限继续生效，显式新配置优先且不丢失空闲默认值", () => {
  const temp = temporary(),
    file = join(temp.directory, "config.json");
  try {
    writeFileSync(file, JSON.stringify({ timeoutMs: 120_000 }));
    assert.equal(loadConfig(file).hardTimeoutMs, 120_000);
    assert.equal(loadConfig(file).idleTimeoutMs, 600_000);
    writeFileSync(
      file,
      JSON.stringify({
        timeoutMs: 120_000,
        hardTimeoutMs: 3_600_000,
        idleTimeoutMs: 900_000,
      }),
    );
    assert.equal(loadConfig(file).hardTimeoutMs, 3_600_000);
    assert.equal(loadConfig(file).idleTimeoutMs, 900_000);
  } finally {
    temp.cleanup();
  }
});

test("旧会话合并为全局执行器与模型，显式偏好优先于会话记录", () => {
  const temp = temporary();
  const older = conversationKey(message("old", { conversationId: "dm" }));
  const newer = conversationKey(message("new", { conversationId: "group" }));
  let store = new SessionStore(temp.directory);
  try {
    store.put(older, {
      selectedAgent: "cursor",
      sessions: { cursor: "cursor-session" },
      models: { cursor: "model-a" },
      updatedAt: 1,
    });
    store.put(newer, {
      selectedAgent: "codex",
      sessions: {},
      models: { codex: "model-b", cursor: "model-c" },
      updatedAt: 2,
    });
    store.close();
    store = new SessionStore(temp.directory);
    assert.equal(store.getPreference()?.selectedAgent, "codex");
    assert.equal(store.getPreference()?.models.cursor, "model-c");
    assert.equal(store.getPreference()?.models.codex, "model-b");
    assert.equal(store.get(older)?.selectedAgent, "cursor");
    store.put(
      older,
      {
        selectedAgent: "codex",
        sessions: { cursor: "cursor-session" },
        updatedAt: 3,
      },
      {
        selectedAgent: "cursor",
        models: { cursor: "kept" },
        updatedAt: 4,
      },
    );
    store.put(newer, {
      selectedAgent: "codex",
      sessions: {},
      models: { codex: "later" },
      updatedAt: 5,
    });
    store.close();
    store = new SessionStore(temp.directory);
    assert.equal(store.getPreference()?.selectedAgent, "cursor");
    assert.equal(store.getPreference()?.models.cursor, "kept");
    assert.equal(store.getPreference()?.models.codex, undefined);
    store.close();
    writeFileSync(
      join(temp.directory, "sessions.json"),
      JSON.stringify({
        version: 1,
        sessions: [],
        preference: { selectedAgent: "claude", models: {}, updatedAt: 1 },
      }),
    );
    assert.throws(() => new SessionStore(temp.directory), /模型偏好/);
  } finally {
    store.close();
    temp.cleanup();
  }
});

test("workspace 参与会话身份，切换工作目录不复用会话", () => {
  const input = message("hello");
  assert.notEqual(
    conversationKey(input, "/repo/a"),
    conversationKey(input, "/repo/b"),
  );
});

test("当前会话与模型闲置不丢失，只有过期归档被过滤", () => {
  const temp = temporary();
  let store = new SessionStore(temp.directory, 100);
  const key = conversationKey(message("hi")),
    past = Date.now() - 1000;
  try {
    store.put(key, {
      selectedAgent: "cursor",
      sessions: { cursor: "cursor-current" },
      models: { cursor: "model-a" },
      history: {
        cursor: [{ id: "old-session", title: "old", updatedAt: past }],
      },
      updatedAt: past,
    });
    assert.deepEqual(store.get(key)?.history?.cursor, []);
    store.close();
    store = new SessionStore(temp.directory, 100);
    assert.equal(store.get(key)?.selectedAgent, "cursor");
    assert.equal(store.get(key)?.sessions.cursor, "cursor-current");
    assert.equal(store.get(key)?.models?.cursor, "model-a");
    assert.deepEqual(store.get(key)?.history?.cursor, []);
  } finally {
    store.close();
    temp.cleanup();
  }
});
