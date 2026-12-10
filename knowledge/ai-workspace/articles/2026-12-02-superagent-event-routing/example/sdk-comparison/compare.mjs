import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { run as vercel } from "./vercel.mjs";
import { run as langchain } from "./langchain.mjs";
import { routeEvent } from "./routing.mjs";

const { DATABASE_URL, MAGPIE_MODEL } = process.env;
if (!DATABASE_URL || !MAGPIE_MODEL) throw new Error("请设置 DATABASE_URL 和 MAGPIE_MODEL");
const model = {
  modelId: MAGPIE_MODEL,
  baseURL: process.env.MAGPIE_BASE_URL || "http://127.0.0.1:3425/v1",
  apiKey: process.env.MAGPIE_API_KEY || "magpie-routing-comparison",
};
const comparison = process.env.COMPARISON_RUN || randomUUID();
const fixture = await readFile(new URL("./fixture.sql", import.meta.url), "utf8");

// 共享原始消息和候选事项，分别保存回执，避免第二个 SDK 跳过首次研判。
for (const [sdk, runAgent] of Object.entries({ vercel, langchain })) {
  const db = new Client({ connectionString: DATABASE_URL });
  const requests = [];
  const observedModel = {
    ...model,
    fetch(input, init) {
      requests.push(new URL(input instanceof Request ? input.url : input).pathname);
      return globalThis.fetch(input, init);
    },
  };
  try {
    await db.connect();
    await db.query(fixture);
    const task = { runId: comparison + "/" + sdk, eventId: "e43", runAgent, model: observedModel };
    const first = await routeEvent(db, task);
    console.log(JSON.stringify({ sdk, requests, ...first }));
    assert.deepEqual(first.receipt, { evidence_id: "e41", matter_ids: ["M17"] }, "与样例的预期归属不符");
    requests.length = 0;
    const replay = await routeEvent(db, task);
    console.log(JSON.stringify({ sdk, requests, replay }));
    assert.deepEqual(replay, { trace: [], receipt: first.receipt });
    assert.deepEqual(requests, []);
  } catch (error) {
    console.error(sdk, error.name, error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
