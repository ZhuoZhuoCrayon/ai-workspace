# bkmonitor 知识库

> 蓝鲸监控平台（bk-monitor/bkmonitor）

## 0x01 索引

### a. Issues

| 需求 | 标签 | 状态 | 更新日期 |
|------|------|------|----------|
| [APM 配置中心](./issues/2026-12-16-apm-config-center/README.md) | `apm` `config-center` `sdk` `collector` `rpc` | RPC 分桶已通过 bkte 隔离实例热加载验证，SDK 拉取待接入 | 2026-12-16 |
| [APM 服务数据状态下沉到后台服务发现](./issues/2026-09-16-apm-service-data-status-heartbeat/README.md) | `apm` `data-status` `discover` `heartbeat` `topo-node` `log` `profiling` | 主体改造与后续优化已合入；常规 Trace 发现切换 UnifyQuery 完成复审，待处理 P1 项后合入 | 2026-12-10 |
| [优化首页 TraceID 全局搜索的预计算延迟](./issues/2026-05-02-overview-trace-id-low-latency-search/README.md) | `overview` `search` `apm` `trace` `pre-calculate` `low-latency` | 批量 TraceID 检索后端复查通过，待合入；5s 目标待收口 | 2026-11-04 |
| [APM 日志存储支持切换 ES 集群](./issues/2026-10-23-apm-log-storage-cluster-switch/README.md) | `apm` `log` `storage` `frontend` | 方案完成，待开发 | 2026-10-23 |
| [LLM 消息截断容错展示](./issues/2026-10-20-llm-message-truncation/README.md) | `apm` `llm` `json` `truncation` `frontend` | 方案待验证 | 2026-10-20 |
| [RUM 分层统一查询](./issues/2026-08-07-rum-unified-query/README.md) | `rum` `apm` `query` `span` `view` `session` `factory` `unify-query` `semconv` | 实现中 | 2026-10-30 |
| [指标元信息存储与 SaaS/APM 自定义指标改造](./issues/2026-09-15-custom-metric-metadata/README.md) | `metadata` `custom-metric` `apm` `histogram` `bmw` | 方案完成 | 2026-10-14 |
| [APM 跨应用 Trace 检索](./issues/2026-07-31-apm-cross-app-trace-search/README.md) | `apm` `trace` `cross-app-search` `index-set` `bklog` `celery` `unify-query` | 待合入 | 2026-08-06 |
| [日志、调用链与事件枚举值查询接入 UnifyQuery](./issues/2026-07-31-enum-values-unify-query/README.md) | `unify-query` `enum-values` `dimension-query` `log` `trace` `event` | 方案完成 | 2026-07-31 |
| [日志 UnifyQuery 环境变量黑名单与 query_string 增强](./issues/2026-03-05-log-uq-env-whitelist-and-query-string/README.md) | `log` `unify-query` `data-source` `query-string` `config` `blacklist` | 代码已合入，Helm 配置中 | 2026-07-21 |
| [APM 关联容器日志采集项慢接口优化](./issues/2026-07-10-apm-k8s-log-relation-cache/README.md) | `apm` `log-relation` `k8s` `cache` `latency` `index-set` | 待合入 | 2026-07-17 |
| [APM Span 详情支持 Links 反向关联展示](./issues/2026-06-04-apm-span-links-reverse-relation/README.md) | `apm` `span` `trace` `links` `relation` `otlp` | 已完成 | 2026-06-25 |
| [日志数据源切换前后保持原始日志结构一致](./issues/2026-06-08-log-uq-object-structure-restore/README.md) | `log` `unify-query` `data-source` `object-field` | 新建 | 2026-06-08 |
| [主机场景容器事件关联准确性提升](./issues/2026-06-03-alert-host-k8s-event-relation-accuracy/README.md) | `alert` `k8s-event` `host-target` `k8s-node` `scene-view` `unify-query` | 待合入 | 2026-06-04 |
| [【告警中心】优化关联日志条件构造不准确的问题](./issues/2026-06-04-alert-log-search-condition-accuracy/README.md) | `alert` `log` `log-relation` `query-string` `alert-drilling` `lucene` | 新建 | 2026-06-04 |
| [错误视图 tRPC 场景适配](./issues/2026-05-31-apm-error-view-trpc-adaptation/README.md) | `apm` `error-view` `trpc` `rpc` `exception-type` `scene-view` `code-remark` | 设计中 | 2026-06-08 |
| [APM 预计算适配共享数据源](./issues/2026-05-14-apm-precalc-shared-multi-app/README.md) | `apm` `pre-calculate` `shared-datasource` `multi-app` `bmw` | 实现中 | 2026-05-22 |
| [APM 支持跨应用共享数据源](./issues/2026-03-03-apm-shared-datasource/README.md) | `apm` `datasource` `es` `shared-storage` `migration` | 设计中 | 2026-07-23 |
| [APM Span 内置指标支持声明式引用](./issues/2026-05-07-apm-span-builtin-metric-declarative-reference/README.md) | `apm` `span` `metric-group` `trace` `unify-query` `declarative` | 新建 | 2026-05-07 |
| [优化 APM 接口统计偶现查询报错](./issues/2026-04-21-apm-endpoint-stat-hot-window-divide-by-zero/README.md) | `apm` `endpoint-stat` `hot-window` `aggregation` `bucket-inconsistency` | 设计中 | 2026-04-21 |
| [优化告警详情主机日志关联准确性](./issues/2026-04-15-alert-detail-host-collector-log-relation/README.md) | `alert` `log` `host-target` `collector` `log-relation` `accuracy` | 里程碑 2 待合入 | 2026-07-27 |
| [APM 返回码重定义规则清空不生效](./issues/2026-04-10-apm-code-redefine-clear-not-effective/README.md) | `apm` `code-redefine` `code-relabel` `config-refresh` | 设计中 | 2026-05-24 |
| [APM 支持应用级别配置](./issues/2026-03-04-apm-app-level-config/README.md) | `apm` `service-config` `log-relation` `code-redefine` `code-remark` `app-level` | 设计中 | 2026-05-24 |
| [APM 策略模板下发更新不覆盖部分非管理配置](./issues/2026-03-27-apm-strategy-template-no-overwrite/README.md) | `apm` `strategy` `template` `dispatch` | 新建 | 2026-03-27 |
| [Tracing MCP 新增服务列表工具](./issues/2026-03-24-tracing-mcp-service-list/README.md) | `apm` `tracing` `mcp` `service-list` `entity-set` | 新建 | 2026-03-24 |
| [【告警中心】APM 应用/服务页面嵌入列表页支持](./issues/2026-03-19-alert-apm-embedded-list/README.md) | `alert` `apm` `embedded-list` `frontend` | 新建 | 2026-03-19 |
| [告警日志查询支持 Doris 数据源](./issues/2026-03-12-log-query-doris-support/README.md) | `log` `unify-query` `doris` `data-source` | 已关闭（UQ 侧修复） | 2026-03-12 |
| [日志数据源切换 unify-query](./issues/2026-02-10-log-ds-to-unify-query/README.md) | `log` `unify-query` `data-source` | 对账中 | 2026-06-08 |

### b. Articles

| 分类 | 路径 | 数量 | 说明 |
|------|------|------|------|
| 主题文章 | [articles/](./articles/INDEX.md) | 8 篇 | 领域知识整理与主题归档 |

### c. Troubleshooting

| 分类 | 路径 | 数量 | 说明 |
|------|------|------|------|
| 排障经验 | [troubleshooting/](./troubleshooting/INDEX.md) | 5 篇 | 问题排查与修复记录，含 APM 内置 ES 配置刷新脚本 |

### d. Snippets

代码片段集合，包含告警、APM、自定义上报等常用操作。

- [Snippets 索引](./snippets/INDEX.md) — 16 个代码片段
