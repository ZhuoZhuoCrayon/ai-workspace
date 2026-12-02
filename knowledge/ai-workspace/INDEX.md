# ai-workspace 知识库

> AI 工作区 — 知识管理与多项目协作中枢

## 0x01 索引

| 分类 | 路径 | 数量 | 说明 |
|------|------|------|------|
| Issues | [issues/](./issues/INDEX.md) | 5 篇 | 进行中任务与需求调研 |
| 已归档 Issues | [issues/](./issues/INDEX.md) | 1 篇 | 已完结的任务记录 |
| 文章 | [articles/](./articles/INDEX.md) | 2 篇 | 工作区架构与实践复盘 |

## 0x02 Issues

| 文件 | 标签 | 摘要 | 更新日期 |
|------|------|------|---------|
| [通用聊天 Agent 桥接组件](./issues/2026-10-17-agent-chat-bridge/README.md) | `agent` `bridge` `codex` `cursor` | 在聊天平台中调用本地 Codex 和 Cursor，全局切换执行器与模型，并按会话保留上下文 | 2026-10-23 |
| [工作区跨主机一键初始化](./issues/2026-10-11-workspace-portable-bootstrap/README.md) | `ai-workspace` `bootstrap` `skills` `registry` `portability` | 让 ai-workspace 在 macOS 或 Linux 主机克隆后，执行一次 make bootstrap 即可拉取项目仓库和私有仓库并挂载 skills | 2026-10-11 |
| [Skills-First 架构演进](./issues/2026-04-06-skills-first-architecture/README.md) | `ai-workspace` `skills` `architecture` `open-source` | 将工作区规范体系从 AGENTS.md 中心化模式演进为 Skills-First 分布式模式，并面向开源社区输出方法论 | 2026-05-30 |
| [AI 工作区知识资产可视化页面](./issues/2026-04-04-knowledge-visualization-site/README.md) | `ai-workspace` `docs` `visualization` `github-pages` `search` | 通过 GitHub Pages 为 AI 工作区提供知识资产可视化与检索页面 | 2026-04-04 |
| [文档规范检查工具替代调研](./issues/2026-04-04-doc-style-tooling-research/README.md) | `ai-workspace` `docs` `tooling` `lint` | 调研成熟文档检查工具是否可替代 scripts/check_doc_style.py | 2026-06-01 |

## 0x03 已归档 Issues

| 文件 | 标签 | 摘要 | 归档日期 |
|------|------|------|---------|
| [AI 工作区项目启动](./issues/2026-02-06-AI%E5%B7%A5%E4%BD%9C%E5%8C%BA%E9%A1%B9%E7%9B%AE%E5%90%AF%E5%8A%A8/README.md) | `ai-workspace` `规划` | AI 工作区的整体规划和建设 | 2026-02-09 |

## 0x04 文章

| 文件 | 标签 | 摘要 | 更新日期 |
| --- | --- | --- | --- |
| [一天 1000 条群消息，哪些该进事项](./articles/2026-12-02-superagent-event-routing/README.md) | `superagent` `event-routing` `triage` `implementation` | 从 Super-Agent 工作台的事项队列出发，用企微原话、PR 和历史单据比较三种归桶架构，划清 Thread 与 Ticket 的边界。 | 2026-12-02 |
| [AI 工作区半年架构复盘](./articles/2026-11-16-workspace-evolution/README.md) | `ai-workspace` `skills` `evaluation` `portability` | 用半年提交、技能安装检查和外部实证研究判断哪些工作区机制应保留，哪些应先验证再扩展。 | 2026-11-16 |
