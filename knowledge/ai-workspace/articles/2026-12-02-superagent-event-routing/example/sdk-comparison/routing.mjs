import { z } from "zod";

export async function readReceipt(db, runId, eventId) {
  const { rows } = await db.query(
    `SELECT r.evidence_id, array_agg(m.matter_id ORDER BY m.matter_id) AS matter_ids
     FROM receipts r JOIN matter_events m USING (run_id, event_id)
     WHERE r.run_id = $1 AND r.event_id = $2 GROUP BY r.evidence_id`,
    [runId, eventId],
  );
  return rows[0];
}

export async function routeEvent(db, { runId, eventId, runAgent, model }) {
  const saved = await readReceipt(db, runId, eventId);
  if (saved) return { trace: [], receipt: saved };

  const { rows: [event] } = await db.query("SELECT * FROM events WHERE id = $1", [eventId]);
  if (!event) throw new Error("找不到待处理事件");
  const trace = [];
  const seenEvents = new Set();
  const seenMatters = new Set();

  const tools = [
    {
      name: "read_thread", description: "读取本会话在当前消息之前的发言。",
      schema: z.object({}),
      async execute() {
        const { rows } = await db.query(
          "SELECT id, body FROM events WHERE thread = $1 AND seq < $2 ORDER BY seq",
          [event.thread, event.seq],
        );
        for (const row of rows) seenEvents.add(row.id);
        return rows;
      },
    },
    {
      name: "find_matters", description: "从前文挑一到三个短词，搜索已有事项的标题和验收条件。",
      schema: z.object({ keywords: z.array(z.string().trim().min(1)).min(1).max(3) }),
      async execute({ keywords }) {
        const { rows } = await db.query(
          `SELECT id, title, acceptance FROM matters
           WHERE EXISTS (SELECT FROM unnest($1::text[]) AS k(word)
                         WHERE strpos(title || ' ' || acceptance, k.word) > 0)
           ORDER BY id LIMIT 5`, [keywords],
        );
        for (const row of rows) seenMatters.add(row.id);
        return rows;
      },
    },
    {
      name: "write_links", description: "提交本事件的事项归属和一条能说明目标的前文 ID。",
      schema: z.object({ matter_ids: z.array(z.string()).min(1), evidence_id: z.string() }),
      async execute({ matter_ids, evidence_id }) {
        if (!seenEvents.has(evidence_id) || matter_ids.some(id => !seenMatters.has(id))) {
          return { error: "请先读取前文并检索事项，只能引用实际读到的 ID。" };
        }
        // 回执和全部关联在同一条 SQL 中提交；已有回执时保留首次写入。
        await db.query(
          `WITH first_write AS (
             INSERT INTO receipts (run_id, event_id, evidence_id) VALUES ($1, $2, $3)
             ON CONFLICT DO NOTHING RETURNING run_id, event_id
           )
           INSERT INTO matter_events (run_id, event_id, matter_id)
           SELECT run_id, event_id, id FROM first_write CROSS JOIN unnest($4::text[]) AS m(id)`,
          [runId, eventId, evidence_id, [...new Set(matter_ids)]],
        );
        return readReceipt(db, runId, eventId);
      },
    },
  ];

  await runAgent({
    ...model, limit: 6,
    instructions: "为待判消息归入已有事项。先读前文，再用前文关键词找事项，最后写入有依据的归属。写入成功立即结束，证据不足则结束并留待处理。只使用提供的三个工具。",
    prompt: JSON.stringify({ event_id: event.id, body: event.body }),
    tools: tools.map(def => ({
      ...def,
      async execute(args) {
        trace.push(def.name);
        return JSON.stringify(await def.execute(args));
      },
    })),
  });

  return { trace, receipt: await readReceipt(db, runId, eventId) };
}
