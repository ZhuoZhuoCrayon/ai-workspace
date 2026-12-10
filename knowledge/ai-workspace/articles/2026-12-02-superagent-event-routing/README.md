---
title: Super-Agent 如何把企微消息和 GitHub 事件归入事项
tags: [superagent, event-routing, triage, implementation]
description: 以企微和 GitHub 为例，设计可追溯的事项时间线、Agent 分诊与人工纠偏，并用真实工作日核对归属依据。
created: 2026-12-02
updated: 2026-12-02
---

# Super-Agent 如何把企微消息和 GitHub 事件归入事项

以一次 CSV 导出故障为例，同事在企微单聊里报告少了 17 行，群里发来复测截图，GitHub 上的修复 PR 随后合并。打开“修复 CSV 缺行”，三条记录应该出现在同一条时间线上。**工作台保存每条原始事件，Agent 判断它属于哪些事项，Web 按这份关系还原时间线。** 点记录上的来源，就能回看有权访问的原会话或 PR。

## 0x01 从来源会话到事项时间线

同一群可以讨论两件事，同一事项也可以横跨几个群、私聊和 PR。在 DSH 中，来源把按时间排列的一组事件划为 **Thread**。工作台的**事项**聚合多个 Thread 里的相关原话。需要启动新工作时，DSH 的 Eval 判断是否授权，接受后才创建 Ticket。*[1]*

一条刚到的消息可以找到已有事项。反过来，下午才建“修复 CSV 缺行”时，也要找回上午那句“还少 17 行”。补回的消息仍排在上午。*[2]*

```mermaid
---
config:
  flowchart:
    rankSpacing: 22
    padding: 8
---
flowchart TB
    S["企微消息 / GitHub 事件"] --> E["来源插件保存原始事件"]
    E -->|已绑定 PR 的原生状态变更| R["保存事件与事项的关联"]
    E -->|需要判读| Q["按来源会话领取一批事件"]
    M["新建或拆分事项"] -->|找回相关历史事件| Q
    Q --> A["Agent 核对上下文与事项目标"]
    A -->|提交逐条归属和依据| R
    R --> W["事项聊天框按时间显示原文"]
```

- *[1] 多个 Ticket 可以订阅同一 Thread。一个 Thread 同时只运行一个 Eval，期间新到的触发进入下一批。[DSH 领域模型](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/001-domain.md#concepts) · [研判输入的组装代码](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/assessment.ts#L183-L219)*
- *[2] Pylon 从已处理的会话中给需求收集证据，创建需求和重新检索都能触发收集。这里借用它的回填思路，反查已知对象键、引用和可见历史发言。[Pylon 的证据收集与适用范围](https://docs.usepylon.com/pylon-docs/product-intelligence/feature-requests#how-it-works)*

### a. 个人 Agent 在用什么技术栈

2026 年 Stack Overflow 调查中，4,400 位开发者回答了过去一年用过哪些 Agent 编排工具。LangChain 占 30.2%，OpenAI Agents SDK 占 23.8%，LangGraph 占 18.8%，Vercel AI SDK 占 9.0%，Pydantic AI 占 8.9%。这道题允许多选。*[1]*

| 项目 | 语言与运行时 | 源码里值得借用的做法 |
| --- | --- | --- |
| Inbox Zero · 个人邮箱 | TypeScript，Vercel AI SDK 的 `ToolLoopAgent` | 对话助手可以连续查邮件、读附件。后台匹配邮件规则时，先筛候选，只把需要模型判断的规则交给模型 *[2]* |
| OpenClaw · 多渠道助手 | TypeScript，自有 `@openclaw/agent-core` | Gateway 保存定时作业并唤醒 Agent，核心循环负责模型、工具和上下文压缩 *[3]* |
| Hermes Agent · 常驻助手 | Python，自有 `AIAgent`，SQLite 会话库 | 定时作业默认开新会话，需要前文时再用 `session_search` 找回历史。适合借鉴“这一批很短，也能查到昨天的交办” *[4]* |
| Pi · 个人编码助手 | TypeScript，`pi-ai` 适配模型，`pi-agent-core` 运行工具循环 | 可嵌入核心，也可用 SDK 驱动完整编码会话。工作台将来要进工作区改文件、跑测试时，可把这类运行时接给执行 Worker *[5]* |

- *[1] 比例的分母是本题作答者，选项可以重叠，调查未单列个人 Agent 开发者。[Stack Overflow Developer Survey 2026 原始数据](https://survey.stackoverflow.co/2026/ai/data/ai-orch)*
- *[2] 交互助手和自动分流是两个入口，前者安装工具并设置停止条件，后者将规则匹配结果与模型选择合并。[Inbox Zero 的工具循环](https://github.com/elie222/inbox-zero/blob/c049961665982df208b68578a33375d12b5cd3bb/apps/web/utils/llms/index.ts#L974-L985) · [邮件规则分流](https://github.com/elie222/inbox-zero/blob/c049961665982df208b68578a33375d12b5cd3bb/apps/web/utils/ai/choose-rule/match-rules.ts#L130-L205)*
- *[3] [OpenClaw 运行时职责](https://github.com/openclaw/openclaw/blob/f7694c3d17f97bc37a673c98c38ef8e021e4e4dd/docs/agent-runtime-architecture.md#L12-L22) · [Gateway 定时作业](https://github.com/openclaw/openclaw/blob/f7694c3d17f97bc37a673c98c38ef8e021e4e4dd/docs/automation/cron-jobs.md#L10-L18)*
- *[4] [Hermes 定时调度](https://github.com/NousResearch/hermes-agent/blob/5c3aaed6830356add792602acafc90d20b40c65e/website/docs/developer-guide/cron-internals.md#L150-L167) · [历史会话检索](https://github.com/NousResearch/hermes-agent/blob/5c3aaed6830356add792602acafc90d20b40c65e/website/docs/user-guide/sessions.md#L966-L976)*
- *[5] 2026 年 11 月，Thoughtworks 将“把编码 Agent 的运行时用于通用任务”列入 Trial（建议试用），并披露了内部迁移项目的实践。[Pi 的包与职责](https://github.com/earendil-works/pi/blob/052ae3a09354654bae4a605b569d2ce250da4b05/README.md#L74-L86) · [Thoughtworks 技术雷达](https://www.thoughtworks.com/en-us/radar/techniques/coding-harness-for-general-purpose-agents)*

### b. 首版用 TypeScript 写分诊 Agent

**首版用一个 Node.js Worker，两套 SDK 都能驱动分诊工具，PostgreSQL 负责记录进度。** 用同一条模拟私聊“直接开始搞这块”对照，两份实现都依次读前文、找事项、写归属。两边各向 Magpie 请求 4 次，都把原话归入“瀑布图与时间轴联调”。重新启动客户端重放，两边都直接读到回执，模型请求均为 0 次。*[1]*

| 组件 | 选型 | 职责 |
| --- | --- | --- |
| Agent | Vercel AI SDK 的 `ToolLoopAgent` 或 LangChain JS 的 `createAgent` | 两者复用同一套 Zod 工具。前者用 `stopWhen` 限制轮数，后者用 `modelCallLimitMiddleware` 限制调用次数 |
| 模型 | Magpie `/v1/chat/completions` → Cursor 模型 | 两种客户端适配器都可直连同一网关 *[2]* |
| 业务库与任务 | PostgreSQL、Node 驱动 `pg` | 存事件、事项、关联和待判任务，记录来源游标与处理进度 *[3]* |
| 检索与附件 | `pgvector`、BGE-M3、私有 S3 兼容存储 | 数据库找相近事项，对象存储保存原图和缩略图 |

- *[1] 两边使用同一提示词、3 个工具和 PostgreSQL 18.6，按实验组隔离回执。样例只检索两个既有事项，使用关键词匹配。此次对照验证工具调用和进度持久化，全天分诊准确率需另行衡量。[Vercel 实现](./example/sdk-comparison/vercel.mjs) · [LangChain 实现](./example/sdk-comparison/langchain.mjs) · [共用的工具和事务](./example/sdk-comparison/routing.mjs)*
- *[2] 两组均使用 `cursor/claude-opus-5-5@300k`。4 次是客户端观察到的网关请求，前 3 次分别触发一个工具，最后一次读取写入回执并结束。[对照入口](./example/sdk-comparison/compare.mjs) · [Magpie 网关协议](https://github.com/yetone/magpie/blob/main/docs/integrating.md#1-talk-to-the-gateway)*
- *[3] 演示工作台使用 SQLite，生产方案用独立关联表表达多对多，两端的复合外键都带工作区 ID。[PostgreSQL 外键与多对多关系](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK)*

### c. 从成熟产品借用哪些判断

| 消息里有什么 | 已有产品怎样判断 | 工作台怎样用 |
| --- | --- | --- |
| 回复键或原生线程 | Chatwoot 用邮件回复头找原会话，Linear Asks 沿已绑定的 Slack 线程同步。Unthread 对缺回复键的连续发言使用时间窗 *[1]* | 优先回读父消息。时间相近只能帮助找前文，同一人也可能连着交办两件事 |
| 不同措辞描述同一个目标 | Linear 检索并排序历史 Issue，模型补读资料后建议重复、相关或无关 *[2]* | 先找少量候选，再对照交付目标和验收条件 |
| 多段对话提到同一件事 | Pylon 自动给需求补证据，可单独控制新建需求。Productboard Spark 可将指定原话关联到功能 *[3]* | 给已有事项挂原话可以自动完成。新目标先形成草稿，负责人决定单列或并入 |

- *[1] [Chatwoot 邮件适配器源码](https://github.com/chatwoot/chatwoot/blob/e4d85c9121d262295e8697fa438b6c19f41e8932/app/mailboxes/imap/imap_mailbox.rb#L52-L95)及[普通回复、转发回复的测试](https://github.com/chatwoot/chatwoot/blob/e4d85c9121d262295e8697fa438b6c19f41e8932/spec/mailboxes/imap/imap_mailbox_spec.rb#L204-L265)给出了沿引用查找和转发另开会话的边界。另见[Linear Asks 的线程同步](https://linear.app/docs/linear-asks#slack-asks)和[Unthread 的会话跟踪规则](https://docs.unthread.io/docs/conversational-ticketing/how-conversations-are-tracked)。*
- *[2] Linear 公开的是 Issue 分诊，迁移到企微散聊后的准确率需要单独评测。[Linear 工程团队的实现说明](https://linear.app/now/how-we-built-triage-intelligence) · [产品文档](https://linear.app/docs/triage-intelligence#duplicate-and-relationship-detection)*
- *[3] Pylon 可关闭自动建需求，继续向已有需求关联证据。Spark 由用户指定目标，之后可以回原文、补关联或撤销。[Pylon 的需求识别与创建设置](https://docs.usepylon.com/pylon-docs/product-intelligence/feature-requests) · [Productboard Spark 的关联与撤销](https://support.productboard.com/hc/en-us/articles/55749388975635-Link-feedback-to-your-product-hierarchy-with-Spark)*

## 0x02 后台存什么，聊天框读什么

### a. 来源插件交付一条事件

插件用 CloudEvents 的 `source + id` 标识一次事件，`subject` 定位事件发生在哪个会话或对象上。*[1]* 下面是一条模拟的企微单聊消息。群聊使用相同格式，`conversation_kind` 取 `group`。*[2]* GitHub 的事件沿用这层结构，保留 PR 或 Issue 自己的数据字段。*[3]*

```json
{
  "specversion": "1.0",
  "source": "/wecom/tenant-demo",
  "id": "msg-42",
  "type": "com.example.wecom.message.received",
  "time": "2026-12-01T16:31:00+08:00",
  "subject": "conversations/direct/chat-7",
  "data": {
    "conversation_kind": "direct",
    "message_kind": "rich_content",
    "sender_id": "user-3",
    "parts": [
      { "type": "text", "text": "这是复测后的结果" },
      { "type": "image", "attachment_id": "img-1" }
    ]
  }
}
```

- *[1] `specversion`、`source`、`id` 和 `type` 为必填字段，工作台约定 `data` 的结构。[CloudEvents 规范](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md#required-attributes) · [Azure Event Grid](https://learn.microsoft.com/en-us/azure/event-grid/cloud-event-schema) · [Google Eventarc](https://docs.cloud.google.com/eventarc/docs/cloudevents)*
- *[2] 12 月 2 日本机读取器返回的 `chat.type` 有 `direct`、`group`，`chat.id` 定位会话。消息另有 `id`、`sender_id`、`time` 和 `kind`。样本含富文本、模板卡片、Markdown 和邀请入群通知。有可靠父消息 ID 时才填 `reply_to`。[工作区企微读取器](../../../../.agents/skills/wecom-local-reader/SKILL.md)*
- *[3] 企微存档按页拉取，同一事务保存原文、待判任务和新游标。GitHub 验签并持久化投递后返回成功。同一 PR 的打开和合并共用 `subject`（如 `repos/123/pulls/17`），各有投递 ID。`closed` 且 `merged=true` 才是合并。[企微存档](https://developer.work.weixin.qq.com/document/path/91774) · [GitHub Webhook](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) · [GitHub 合并事件条件](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#running-your-pull_request-workflow-when-a-pull-request-merges) · [DSH 来源契约](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/sources/kind.ts)*

### b. 一条原话可以出现在两个事项里

单聊先报导出缺行，群里接着说“黑屏已修，CSV 还少 17 行”。**原事件存一份，两个事项分别引用相关半句。** GitHub 合并修复 PR 后，“导出缺行”的时间线上再添一条状态记录。*[1]* *[2]*

```mermaid
flowchart LR
    D["企微单聊 · 导出少了 17 行"] --> C["修复 CSV 缺行"]
    G["企微群聊 · 黑屏已修，CSV 还少 17 行"] -->|CSV 还少 17 行| C
    G -->|黑屏已修| I["修复会话回放黑屏"]
    P["GitHub · PR #17 已合并"] --> C
```

- *[1] `events` 按 `(workspace_id, source_instance_id, source_event_id)` 去重，类型、来源对象、发生与接收时间独立成列，来源特有数据存 `jsonb`。`matters` 存目标和验收条件。`matter_events` 按 `(workspace_id, matter_id, event_id)` 唯一，保存依据、引用片段、判定版本、操作者和撤销状态。[PostgreSQL 的关系字段与 JSON 设计](https://www.postgresql.org/docs/current/datatype-json.html#JSON-DOC-DESIGN)*
- *[2] `GET /matters/{id}/events` 返回当前用户可见的有效关联，支持按来源会话筛选。按发生时间和内部事件 ID 排序分页，缺少发生时间时标明使用接收时间。PGlite 合成样例原有群发言、PR 打开、PR 合并和 Issue 关闭四条记录，重投合并事件后仍是四条。撤销一条群消息关联后重放并重开数据库，另一个事项仍可读取它。*

### c. 单独发图和图文混排

纯图片消息可以没有正文。图文消息用 `data.parts` 保留发送顺序，例如“复测前 → 图 A → 复测后 → 图 B”。**图还没取到，先保留它在原消息里的位置。** 本机抽样时，单聊和群聊各查了 8 个图片附件，群聊中有 3 个未命中缓存。*[1]*

| 图片处境 | 处理方式 |
| --- | --- |
| 附件记录已到，文件未到 | PostgreSQL 的 `event_attachments` 保存附件 ID、事件、片段位置、媒体类型、取回状态和对象键。原图保存成功后在原处显示缩略图，只唤醒等待该图的事件 |
| 对方只说“看这里” | 先回读前文，仍有歧义才让 Agent 读取指定附件。图不可用且证据不足，记为待补上下文 *[2]* |
| 私聊截图关联到共享事项 | Web 读取原话、缩略图、大图或识别文字时，同时校验事项和来源会话权限。原消息撤回或失去授权时，停止展示相关摘录，补图任务重新校验权限 *[3]* |

- *[1] 12 月 2 日的单聊样本是 8 个内嵌图，群聊样本是 5 个内嵌图和 3 个独立图。附件以 `(workspace_id, event_id, part_index)` 去重。[读取器的图片字段](../../../../.agents/skills/wecom-local-reader/SKILL.md#输出字段)*
- *[2] Magpie 上的 Cursor 模型正确读出合成测试图的四色顺序，这验证了图像输入。业务截图归属准确率仍待回放。DSH 也先发现图片引用，再按 ID 读取。[DSH 的读图接口](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/src/app/assessment.ts#L62-L75)*
- *[3] 已签发的预签名地址在有效期内可凭链接使用。需要即时撤权时，由后台逐次鉴权并代理读取。[S3 预签名地址的有效期与访问方式](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html)*

## 0x03 Agent 怎样决定一条消息的去向

### a. 用 PR 号找对象，用验收条件定归属

“下一版要支持按地区导出，可以参考 PR #17。”按仓库和 PR 号查，找到的是缺行修复。用 BGE-M3 把“按地区导出”编码成向量，`pgvector` 能从可见事项中找出目标最接近的 5 项。*[1]* **Agent 读候选的验收条件，判断哪一项能接下这次请求。** *[2]*

```mermaid
---
config:
  flowchart:
    rankSpacing: 22
    padding: 8
---
flowchart TB
    M["按地区导出，参考 PR #17"] --> K["精确查找 · PR #17 修复 CSV 缺行"]
    M --> V["语义检索 · 按地区导出"]
    K --> A{"候选的验收条件覆盖这次请求吗？"}
    V --> A
    A -->|已有事项要求只导出所选省份| B["关联到「分省生成 CSV」"]
    A -->|旧事项只验收行数，新目标明确| D["起草「按地区导出」交负责人确认"]
```

- *[1] 事项创建或目标变更时，用 `FlagEmbedding` 加载 `BAAI/bge-m3`，把标题、目标和验收条件编码为 `vector(1024)`，连同目标版本入库。查询用 `ORDER BY embedding <=> $1 LIMIT 5` 排序，合并对象键与关键词命中。候选数须用历史回放校准，精确查询超出延迟预算时再评估 HNSW。[BGE-M3 的模型规格和 Python 示例](https://huggingface.co/BAAI/bge-m3#usage) · [pgvector 的查询和索引说明](https://github.com/pgvector/pgvector#querying)*
- *[2] 演示工作台的 `proposeRoute` 对同一 PR 链接配“已修复”和“请支持新需求，参考这个 PR”均返回 `matched / reference`。已绑定 PR 自身的合并事件可以直连事项，人在聊天里贴出同一链接时，仍需读原话。*

### b. 同一会话成批读，每条事件单独写

定时 Worker 调用 `claim_batch`，每次领取同一工作区、同一来源实例、同一会话的待判事件。同一会话串行处理，Agent 共读前文，逐条给出结果。能确认目标的关联到一个或多个事项，只是致意的留在原会话，指代不清的等后续证据。*[1]*

| Agent 的工具 | 何时调用 | 后台返回什么 |
| --- | --- | --- |
| `read_thread` | “这块”指什么？给出会话和消息 ID，沿父消息或游标往前读 | 有来源、时间、ID 的原话 |
| `search_buckets` | 根据前文中的目标、对象或已确认绑定找事项 | 可见的候选事项及命中依据 |
| `read_bucket` | 比较候选的交付边界 | 目标、验收条件、最新总结、已确认消息及产物索引 |
| `read_artifact` / `read_image` | 总结不足以区分候选时，核对指定的 PR、文档、结论或截图 | 有出处的产物片段、获准交给模型的图片，或附件不可用状态 |
| `commit_batch` | 按事件提交结果，附目标事项、引用的原话或附件、判定版本 | 逐条回执。后台校验权限，原子保存该事件的全部关联与处理结果 *[2]* |

- *[1] `triage_jobs` 保存待判事件及版本。后台用 `FOR UPDATE SKIP LOCKED` 领取就绪会话，写租约、提交事务后再调用模型。写回须匹配租约版本。如果消息等待过久，可按条数或最长等待时间唤醒。[PostgreSQL 队列行锁](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE) · [Inngest 的批次触发条件](https://www.inngest.com/docs/durable-execution/flow-control/batching)*
- *[2] 例如 10 条中已有 9 条独立提交，第 10 条查询超时，只重试未完成的事件和依赖它的后续记录。同版本重投返回已有回执，后到的父消息或附件只唤醒相关事件。人工撤销优先于自动回填。[AWS 对部分批次失败的处理](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html#services-sqs-batchfailurereporting)*

## 0x04 用一个真实工作日核对归属

### a. 那天处理的 11 项工作

12 月 1 日，134 个可读取的群里有 36 个活跃，按消息 ID 去重后共 **1,686 条群消息**。单聊另计。结合本人发言、私聊交办、Codex 任务和交付记录，人工还原出**至少 11 项工作**。当天缺少逐条的人工归属标注，无法据此算出自动分诊后每天还要看几组。

“原地下钻刷新”和“点击耗时区间过滤”在同一段话里交办，等同一份带边界自测的 PR，合为一项。“瀑布图与时间轴”另有交办，要验收接口协议，单列一项。

| 事项 | 当时用来核对的证据 | 截至 12 月 1 日的进展 |
| --- | --- | --- |
| 告警规则迁移 | 39 条源规则、迁移 MR、测试群接入通知机器人 | 迁移已有提交，生产环境启用时间待确认 |
| 服务返回码调整 | 11:05 私聊要求调整两个返回码，11:10 相应服务的配置提交包含这对码 | 三个项目生效，13:35 回原私聊反馈，14:10 对方确认收到 |
| 低流量接口告警降噪 | 对照告警分析文档和群内对返回码、低流量接口 P99 的答复 | 已调整返回码的统计口径，耗时告警建议改看平均值 |
| 接口筛选项为空 | 从“手输能查，下拉为空”追到同一服务的预计算运行记录 | 已定位候选值缺失原因，待确认恢复 |
| Agent 异常会话排查 | 用各会话的 Trace 核对工具报错和最终答复 | 5 个标错会话中，1 个两轮均中断，另 4 个有最终答复 |
| 诊断工具发布 | 待发布的 MR 和请求方的下载追问 | 已确认 CLI 可下载 |
| 查询下钻与耗时过滤 | 15:05 的交办原话同时指定两项交互 | 已交办，等带边界自测的 PR |
| 瀑布图与时间轴联调 | 前夜约定对协议，次日沿原私聊确认开工、补权限、发协议 | 可以并行联调，交付待验收 |
| SDK 首版评审 | 私聊约定首版范围，按 PR 核查重复实现和初始化参数 | 已给出精简目标，待作者交付 |
| 助手身份与数据隔离 | 群内承接双用户验证，向助手核对身份，再回群明确隔离条件 | 单账号已回显，双用户隔离待验证 |
| Agent 接入与评测 | 从评分需求追到链路示例、Token 分析和接入材料 | 已对齐分工，尚待接入 |

### b. 哪些原话靠链接就能定位，哪些要读前文

| 当时收到什么 | 核对后，事项里应该看到什么 |
| --- | --- |
| 发布私聊里先贴 MR，后来只问“CLI 可以下载了吗？” | 5 条发言中只有 1 条有完整链接，顺读能找回同一次发布的 4 步。15:29 请求发版 → 15:52 已合并 → 16:08 追问下载 → 16:11 确认可下载，最后一个表情留在私聊 |
| 15:05 交办点击过滤，16:31 回复“不用，直接开始搞这块” | 前一句仅在过滤事项命中“点击”“过滤”，后一句在两个候选中均未命中。回读同一私聊，前夜约定的是瀑布图联调，16:31 的答复给它补上了“可以开工” *[1]* |
| 群里后来才提到两份 PR | 原审阅人分别在 10:27、15:44 批准“异步缓存正确性”和“异常输入回归覆盖”两项修改，群内到 10:54、17:27 才首次提及。评审事件补全了阻塞解除的时间 *[2]* |
| 有人贴修复 PR 报进展，也有人用旧 PR 交办新需求 | 4 个群的 7 个交付片段中，3 个可归到“筛选按钮无效”，4 个可归到“页面跳转 404”。另外，15:34 的交办把旧 PR 当作参考，照链接投旧缺陷会丢掉新需求的原话 *[3]* |

- *[1] 人工先选定过滤和瀑布图两个候选，只用当时可见的两段交办做本地词面匹配，中文按相邻两个汉字比较。这个例子验证了短回复需要前文，未测试 BGE-M3 或 Agent 的效果。*
- *[2] 核查范围是当天群内提及的 17 个 PR，批准时间来自评审记录。*
- *[3] 两张缺陷单均在群消息到达前登记了修复 PR。按“整条消息只提一个 PR，且该 PR 只绑一张单”另查，共有 4 条。15:34 这条已证实会错归，其余 3 条缺少独立判定。*

### c. 怎样量出每天还要人看几组

当天的“告警规则迁移”已有提交，测试群也已接入，两条进展可以静默追加。生产环境何时启用，轮到我拍板就进“需要决定”，已经问了对方则进“跟进中”。决定有了答复，迁移本身仍要跟到启用和验收。

**衡量分诊的收益，要数每天还有几组这样的决定。** 给完整工作日标注原话归属、阻塞和需要人决定的问题。回放时只开放当时已有的事项、前文和产物，用同一份标注比较规则、单次模型判断和可补读上下文的 Agent。

| 要验收的判断 | 应该数什么 |
| --- | --- |
| 候选找得全吗 | 对当时已有事项，统计人工确认的目标进入前 5 个候选的比例。对后来新建的事项，单列回填找回和最终仍漏的原话 |
| 自动归属可靠吗 | 每千条消息的自动错归数、被漏掉的阻塞清单，按来源和关系类型核对。人工撤销过的关联在重处理后须保持撤销 |
| 少打断了人吗 | 同一交付目标合为一组，比较分诊前后每天要人处理的组数，同时记录等待时间和模型开销 |
