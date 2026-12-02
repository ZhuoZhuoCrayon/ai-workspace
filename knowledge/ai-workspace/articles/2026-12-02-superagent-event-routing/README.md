---
title: 一天 1000 条群消息，哪些该进事项
tags: [superagent, event-routing, triage]
description: 用发版群里的消息说明何时提醒、凭什么归单，以及原型还会在哪里误判。
created: 2026-12-02
updated: 2026-12-02
---

# 一天 1000 条群消息，哪些该进事项

本地回放里，「收到」「午饭去哪里？」「这条不用跟进」一共关联了 **0 个事项**，却给同一个群留下 **3 条待判断记录**。处理群聊、PR 和邮件时，要把**是否需要人行动**与**能否确定所属事项**分开判断。 *[1]*

以发版群为例，今天同时验收 CSV 导出和 iOS 回放。图中为演练数据，Issue `#218` 已绑定 CSV 事项。

```mermaid
---
config:
  sequence:
    width: 52
    actorMargin: 12
    mirrorActors: false
---
sequenceDiagram
    participant C as CSV 导出
    participant S as 消息来源
    participant R as iOS 回放
    S->>C: 09:01 企微报少 17 行
    S->>R: 09:02 同群回复回放原话
    Note over S: 09:03 同群“好了，发吧”<br/>待确认
    S->>C: 09:05 PR 53 修复 Issue 218
    S->>C: 09:07 验收邮件仍少 17 行
```

- *[1] 本地独立收件箱回放，使用默认关注设置。分桶与界面标签见本地原型 `outputs/dsh-workspace-panel/desk/workers/store.mjs:326` 和 `outputs/dsh-workspace-panel/desk/inbox.jsx:39`。*

## 0x01 什么时候再提醒一次

按**事项和检查对象**记录尚未恢复的这一轮故障。恢复时关闭本轮，再失败就开启新一轮。按对象合并通知的做法可参照 Alertmanager。*[1]*

```mermaid
stateDiagram-v2
    direction TB
    state "待检查" as Ready
    state "失败 · 提醒一次" as Open
    state "本轮已恢复" as Recovered
    Ready --> Open: 首报 · 120 行
    Open --> Open: 再报 11 次 · 追加原话
    Open --> Recovered: d7 · 导出 137 行
    Recovered --> Recovered: d7 重试 · 去重
    Recovered --> Open: d8 · 又少 17 行
```

- *[1] [Prometheus Alertmanager 的分组与抑制](https://prometheus.io/docs/alerting/latest/alertmanager/) · [AWS 的托管实践](https://docs.aws.amazon.com/prometheus/latest/userguide/AMP-alert-manager.html)*

## 0x02 同一句回复应该挂到哪里

先用已确认的 Issue 链接或原话建立绑定，再看新消息是否仍谈同一个验收问题。本地只改「好了，发吧」所回复的消息，前两条路径都只补证、零新增派工。第三条在原型中停在“未匹配”，图中的追问是本方案要补的行为。*[1]*

```mermaid
flowchart LR
    reply["好了，发吧"] -->|回复 CSV 验收原话| csv["给 CSV 补证"]
    reply -->|回复双机回放原话| replay["给回放补证"]
    reply -.->|同群，无引用| ask["问一次<br/>指 CSV 还是回放？"]
    classDef csvStyle fill:#e6f3eb,stroke:#438968,color:#173e2a
    classDef replayStyle fill:#eef0ff,stroke:#6879b9,color:#273a79
    classDef askStyle fill:#fff3dc,stroke:#bc8834,color:#684713
    class csv csvStyle
    class replay replayStyle
    class ask askStyle
```

- *[1] 引用匹配见本地原型 `outputs/dsh-workspace-panel/desk/router.mjs:127`。[DSH 的订阅与授权](https://github.com/deepseek-ai/dsh-superagent-prototype/blob/8c32a9dc5d72c033816c6a8110b37f40cf94fba4/docs/002-authorization.md#context-only-subscriptions)。DSH 用 `Subscription` 将讨论更新送给事项（`Ticket`），派工、放行另查原授权（`Mandate`）。*

## 0x03 群里提到旧故障，这次也算它吗

`BUG-7812` 是“CSV 导出少了 17 行”的缺陷号。有人提起它，可能是说“老问题又出现了”，也可能是说“我查过了，这次是别的问题”。**决定消息放哪儿，要看发言人正在跟进哪个问题。**

本地回放时，原型把下面两句都放进了“导出少 17 行”，因为两句里都有同一个编号。*[1]* 图中是各自应该去的地方。

```mermaid
flowchart LR
    repeatMsg["“BUG-7812 又出现了。<br/>列表 137 行，导出只有 120 行。”"] -->|确认旧故障| old["记到旧事项<br/>CSV 导出少 17 行"]
    otherMsg["“这次点下载没反应。<br/>查过了，和 BUG-7812 无关。”"] -->|排除旧故障| other["按“点下载没反应”找事项<br/>找不到就暂留待归属"]
```

- *[1] 编号匹配见本地原型 `outputs/dsh-workspace-panel/desk/router.mjs:124`。如果发言人只说“像上次”，可把旧事项列出来供核对。[Linear 的相似事项建议](https://linear.app/now/how-we-built-triage-intelligence) · [Retool 的分诊实践](https://linear.app/customers/retool)*

## 0x04 四种来源，各自能提供什么证据

本方案让插件先把原话写入收件箱，再异步归单。每条记录带来源实例、事件 ID、类型、作者、发生与接收时间、原文和可见范围。新增来源沿用这份契约，缺回复标识就留空。私聊原话及摘要沿用原权限。*[1]*

| 来源 | 识别重投或重读 | 找归属时最有用的字段 |
| --- | --- | --- |
| GitHub PR／Issue | 连接和 `X-GitHub-Delivery` | 实例、仓库、对象编号，PR 普通评论走 `issue_comment` *[2]* |
| 企微群聊／私聊 | 企业和 `msgid`，整批存妥再推进 `seq` | 可核实的被引原话，群 ID 或私聊双方只定位会话 *[3]* |
| 飞书群聊／机器人私聊 | 租户、来源实例和 `message_id` | `parent_id` 指被回复消息，话题内可能统一指向根 *[4]* |
| 邮件 | 邮箱和服务商消息 ID | `In-Reply-To`、`References` 找父件，标识复用时核对冲突 *[5]* |

- *[1] [CloudEvents 的事件身份](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md#id)。*
- *[2] [GitHub 投递与应答](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks) · [评论载荷](https://docs.github.com/en/webhooks/webhook-events-and-payloads#issue_comment)。*
- *[3] [企微授权存档、分页与撤回](https://developer.work.weixin.qq.com/document/path/91774)。撤回按 `pre_msgid` 定位并复核旧判断。*
- *[4] [飞书接收权限与去重](https://open.feishu.cn/document/server-docs/im-v1/message/events/receive.md) · [回复树](https://open.feishu.cn/document/server-docs/im-v1/message/intro.md)。*
- *[5] [邮件回复头](https://datatracker.ietf.org/doc/html/rfc5322#section-3.6.4) · [Zendesk 的真实串单原因](https://support.zendesk.com/hc/en-us/articles/4408821051034-Why-do-emails-thread-to-the-wrong-ticket) · [Gmail 增量恢复](https://developers.google.com/workspace/gmail/api/guides/sync)。*

## 0x05 用一天真实消息验收

取获授权的连续多日记录，用前几日建绑定，留最后一天盲测。让人按原会话标出关键原话、正确事项和是否需要介入，同时抽查被静默的消息。与“同群最近事项”和“只认已绑定对象”两种基线对照，按来源分别计数。

| 能否开放自动归单 | 首轮建议门槛，真实群聊尚待测量 |
| --- | --- |
| 自动挂对了多少 | 正确关联数 ÷ 自动关联数 ≥ `99%`，同时报自动覆盖率 |
| 有没有漏关键消息 | 入箱 `5` 分钟内到达正确事项或待判队列的关键消息 ÷ 人工标出的关键消息 ≥ `95%` |
| 每天要打断人几次 | 每 `1000` 条唯一消息需人裁决 ≤ `10` 组，同时看人工耗时和最老待判项 |
