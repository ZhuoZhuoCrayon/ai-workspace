---
title: RUM 分析数据协议
tags: [rum, data-protocol, opentelemetry, web]
description: 按指标列出 Web RUM 的可用维度与计算口径，并定义 Session 和 View 聚合记录的字段。
created: 2026-11-30
updated: 2026-12-04
---

# RUM 分析数据协议

Web RUM 提供单次事件的 Span 明细、按时间窗口查询的指标，以及会话聚合记录 `session` 和页面访问聚合记录 `view`。各组指标共用业务、应用和运行环境等维度，页面路径、请求方法和异常类型的适用范围见各组维度表。

| 状态                                                             | 描述               |
| -------------------------------------------------------------- | ---------------- |
| ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | 已稳定的字段或指标。        |
| ![Deprecated](https://img.shields.io/badge/-deprecated-red)    | 兼容旧数据，新查询使用替代字段。 |
| ![Development](https://img.shields.io/badge/-development-blue) | 新增提案或尚在演进的字段。    |

## 0x01 用户真实监控模型

```text
Session                    一次会话
└── View                   一次页面访问或路由切换
    ├── Resource           资源加载，包括 Fetch 和 XHR
    ├── Error              错误事件
    ├── Action             用户操作
    ├── Long Task          长任务
    └── Vital              一项 Web Vital 的观测
```

| 数据 | 每条记录代表什么 | 读取方式 |
| --- | --- | --- |
| 原始 Span *[1]* | 单次资源、异常、操作或性能观测 | 按 Trace ID 和 Span ID 读取单条记录，按 Session 或 View 索引分页读取上下文。 |
| 指标 | 所选时间窗口和维度下的一项计数、去重数或分布 | 按应用、日期、页面或环境查询。 |
| 聚合数据 *[2]* | 一个 Session 或一个逻辑 View | 按实体键更新，可筛选、排序和下钻。 |

- *[1] 同一 Span 重传时，按 Trace ID 和 Span ID 的组合去重。*
- *[2] 所有实体均在同一业务和应用内标识。应用取 `app_name`，缺失时取 `resource.service.name`。Session 用 `attributes.session.id` 标识，Session 内的 View 用 `attributes.view.id` 标识。*

## 0x02 公共维度

下表适用于原始 Span、所有指标以及 `session` 和 `view`。业务和应用限定查询范围，SDK 字段用于筛选，环境、版本、设备、浏览器和网络等有观测值时可用于分组。

各指标组的维度默认适用于本组全部指标。表下注脚只列出不适用的指标。

| 字段                                     | 状态                                                             | 类型   | 描述     | 备注                 |
| -------------------------------------- | -------------------------------------------------------------- | ---- | ------ | ------------------ |
| `bk_biz_id`                            | ![Stable](https://img.shields.io/badge/-stable-lightgreen)       | str  | 业务 ID  | 隔离查询范围。            |
| `app_name`                             | ![Stable](https://img.shields.io/badge/-stable-lightgreen)       | str  | 应用名称   | 后端注入，选择应用。         |
| `resource.service.name`                | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 服务名称   | 应用名缺失时用于定位服务。      |
| `resource.service.version`             | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 应用版本   | 按发布版本筛选或分组。        |
| `resource.deployment.environment.name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 部署环境   | 按生产、灰度等环境筛选。       |
| `resource.telemetry.sdk.name`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | SDK 名称 | 筛选采集端。             |
| `resource.telemetry.sdk.version`       | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | SDK 版本 | 筛选采集版本。            |
| `resource.telemetry.sdk.language`      | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | enum | SDK 语言 | Web 端为 `webjs`。    |
| `resource.device.type`                 | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | enum | 设备类型   | 桌面或移动设备。           |
| `resource.user_agent.name`             | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 浏览器    | 如 Chrome、Safari。   |
| `resource.user_agent.version`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 浏览器版本  | 与浏览器名称联合下钻。        |
| `resource.user_agent.os.name`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 操作系统   | 如 Windows、Android。 |
| `attributes.network.connection.type`   | ![Development](https://img.shields.io/badge/-development-blue) | enum | 网络连接类型 | 物理媒介，如 Wi-Fi、蜂窝网络。 |
| `attributes.network.effective_type`    | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 有效网络质量 | 浏览器估算值，如 `4g`。     |

## 0x03 指标

下列 `rum.` 指标由蓝鲸规划，联调时以服务端实际注册的指标为准。计量单位遵循 [OpenTelemetry 指标语义约定](https://opentelemetry.io/docs/specs/semconv/general/metrics/)。

### a. 访问

#### 1）指标

| 指标               | 状态                                                       | 类型    | 单位       | 描述        | 统计口径              |
| ---------------- | -------------------------------------------------------- | ----- | -------- | --------- | ----------------- |
| `rum.view.count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Sum   | `{view}` | 页面浏览量（PV） | 每条 `view` 计一次。    |
| `rum.user.count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | 窗口去重数 | `{user}` | 访问用户数（UV） | 按 `view` 的非空用户 ID 去重。 |

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 用法 |
| --- | --- | --- | --- | --- |
| `attributes.view.url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | 按被访问页面的路径统计 PV，并在各路径内对用户去重。 |

### b. JS 异常

#### 1）指标

| 指标                        | 状态                                                       | 类型    | 单位        | 描述         | 统计口径                      |
| ------------------------- | -------------------------------------------------------- | ----- | --------- | ---------- | ------------------------- |
| `rum.js.error.count`      | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Sum   | `{error}` | JS 异常次数    | 每个 JS 异常 Span 计一次。        |
| `rum.js.error.user.count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | 窗口去重数 | `{user}`  | JS 异常影响用户数 | 匹配 JS 异常后，按所属 `view` 的非空用户 ID 去重。 |

JS 异常取 Error Span 中 `attributes.error.source` 为 `window.error` 或 `unhandledrejection` 的记录。白屏、CSP 和静态资源加载错误计入全部错误数。

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 用法 |
| --- | --- | --- | --- | --- |
| `attributes.view.url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | 按发生异常的 `view` 归属页面。 |
| `error.type` | ![Development](https://img.shields.io/badge/-development-blue) | str | 异常类型 *[1]* | 按类型筛选指标卡、趋势和错误列表。 |

- *[1] 建议按上报顺序取 `events[].attributes.exception.type` 的首个非空原值，缺失时留空，仍计入「全部」。`Network Error` 和 `Unhandled Promise Rejection` 的取值待 SDK 样本确认。*

### c. 请求与资源

#### 1）指标

| 指标                              | 状态                                                       | 类型        | 单位          | 描述        | 统计口径                                               |
| ------------------------------- | -------------------------------------------------------- | --------- | ----------- | --------- | -------------------------------------------------- |
| `rum.api.request.count`         | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Sum       | `{request}` | API 请求数   | 每个 Fetch 或 XHR Resource 计一次。                       |
| `rum.api.request.failure.count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Sum       | `{request}` | API 失败请求数 | API 请求中，`status.code = 2` 的次数。                     |
| `rum.api.request.slow.count`    | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Sum       | `{request}` | 慢请求数      | API 请求中，耗时 > 2 s 的次数。                              |
| `rum.api.failure.user.count`    | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | 窗口去重数     | `{user}`    | 请求失败影响用户数 | 先匹配筛选范围内的失败请求，再按所属 `view` 的非空用户 ID 去重。                 |
| `rum.api.request.duration`      | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s`         | API 请求耗时  | 每个 API 请求贡献一个耗时样本。                                 |
| `rum.resource.duration`         | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s`         | 资源加载耗时    | 每个 Resource 贡献一个耗时样本。                              |
| `rum.resource.transfer.size`    | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `By`        | 资源传输大小    | 每个 Resource 的 `attributes.resource.transfer_size`。 |

API 的 `attributes.resource.type` 取 `fetch` 或 `xhr`。窗口指标面向已采样事件，计数型 Sum 只累加去重并封账的增量。两项耗时以入库的 `(end_time − start_time) / 1,000,000` 换算为秒。

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 用法 |
| --- | --- | --- | --- | --- |
| `attributes.view.url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | 按发起请求或加载资源的页面分组。 |
| `attributes.url.template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 请求地址模板 | 按所请求的 API 或资源路径分组。 |
| `attributes.resource.type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 资源类型 | 按资源类型筛选或分组，API 指标限于 `fetch` 和 `xhr`。 |
| `attributes.http.request.method` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | HTTP 方法 *[1]* | 按请求方法区分同一路径，例如 `GET` 和 `POST`。 |
| `attributes.http.response.status_code` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | HTTP 状态码 | 按已上报的响应码筛选或分组，失败总数包含无响应码的失败请求。 |
| `attributes.resource.initiator_type` | ![Development](https://img.shields.io/badge/-development-blue) | str | 资源发起类型 *[2]* | 按 Resource Timing 上报的发起类型筛选。 |

- *[1] 不适用于资源加载耗时和资源传输大小。*
- *[2] 不适用于本节的 API 指标。*

### d. 页面体验

#### 1）指标

| 指标 | 状态 | 类型 | 单位 | 描述 | 统计口径 |
| --- | --- | --- | --- | --- | --- |
| `rum.view.lcp` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 最大内容绘制（LCP） | `web_vitals.lcp / 1000` |
| `rum.view.inp` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 交互到下一帧绘制（INP） | `web_vitals.inp / 1000` |
| `rum.view.cls` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `1` | 累积布局偏移（CLS） | `web_vitals.cls` |
| `rum.view.fcp` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 首次内容绘制（FCP） | `web_vitals.fcp / 1000` |
| `rum.view.ttfb` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 首字节时间（TTFB） | `web_vitals.ttfb / 1000` |
| `rum.view.slow_lcp.user.count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | 窗口去重数 | `{user}` | 慢加载影响用户数 | LCP > 2.5 s 的 `view` 按用户 ID 去重。 |

每条 `view` 对每项 Web Vital 最多贡献一个有效样本。慢加载影响用户数在所选窗口内按用户去重。指标服务的耗时单位为秒，`view` 保留 SDK 的毫秒值。

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 用法 |
| --- | --- | --- | --- | --- |
| `attributes.view.url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | 按产生观测的页面路径统计 Web Vitals 和慢加载影响用户数。 |
| `attributes.view.loading_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 加载类型 *[1]* | 按首次加载或路由切换筛选，仅统计所选指标有有效观测的 `view`。 |

- *[1] 不适用于慢加载影响用户数。*

## 0x04 View、Session

### a. 公共字段

关联事件先按 Trace ID 与 Span ID 去重，再按所属会话或页面访问计算。子 Span 只有会话 ID 时只更新 `session`。

| 字段 | 状态 | 类型 | 描述 | 备注 |
| --- | --- | --- | --- | --- |
| `attributes.user.id` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 用户 ID | 用于用户去重、分群与明细下钻。 |
| `attributes.session.id` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 会话 ID | 关联会话及其 View。 |
| `start_time` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 开始时间（µs） | `MIN(start_time)` |
| `duration` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 持续时长（µs） | `MAX(end_time) − MIN(start_time)` |
| `trace_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 关联 Trace 链接数 | `COUNT(links[].trace_id)`，同一 Trace 的多条 Link 分别计数。 |
| `error_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 全部错误数 | Error Span 数。 |
| `js_error_count` | ![Development](https://img.shields.io/badge/-development-blue) | int | JS 异常数 | 全部错误中符合 JS 异常来源的 Span 数。 |
| `action_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 动作数 | Action Span 数。 |
| `frustration_count` | ![Development](https://img.shields.io/badge/-development-blue) | int | 挫败行为数 | `attributes.action.frustration.type` 非空数组的 Action 数；多种信号计一次。 |
| `request_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | API 请求数 | 关联的 Fetch 和 XHR 请求数。 |
| `request_error_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | API 失败请求数 | 关联 API 中 `status.code = 2` 的次数。 |
| `long_task_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 长任务数 | Long Task Span 数。 |
| `is_active` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | boolean | 进行中 | 收到本实体的 end 或窗口超时后为 false。 |
| `close_reason` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 关闭原因 | 收到 end 时为 `normal`，窗口超时为 `timeout`，进行中为空。 |
| `close_time` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 关闭时间（µs） | 聚合窗口关闭时刻，进行中为空。 |

迟到的 end 可以修正超时结果。按原实体键更新并修正受影响时间桶；空闲超时和允许迟到时长由部署配置决定。

### b. session

同一业务、应用和 `attributes.session.id` 对应一条会话记录。环境、版本和网络等可变维度取会话开始时的首个有效值。按页面分析时，取命中筛选条件的 `view` 的维度，再按会话去重。

| 字段 | 状态 | 类型 | 描述 | 备注 |
| --- | --- | --- | --- | --- |
| `view_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | View 数量 | 同一会话内去重的逻辑 View 数。 |
| `enter_url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 入口路径 | 首条 `view` 的 `attributes.view.url_template`。 |
| `exit_url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 退出路径 | 最后一条 `view` 的 `attributes.view.url_template`。 |
| `attributes.session.has_replay` | ![Deprecated](https://img.shields.io/badge/-deprecated-red) | boolean | 回放标记 | 当前 SDK 固定为 false。 |

首尾均按 `view` 的开始时间排序，同一时刻以 View ID 排序。选中的 `view` 路径模板为空时保留空值。进行中会话的退出路径为最近一次观测值。

### c. view

在同一业务和应用内，`attributes.session.id` 与 `attributes.view.id` 共同标识一次页面访问。每次页面访问只计一次 PV。

| 字段                                      | 状态                                                             | 类型     | 描述            | 备注                                                                                |
| --------------------------------------- | -------------------------------------------------------------- | ------ | ------------- | --------------------------------------------------------------------------------- |
| `attributes.view.id`                    | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str    | View ID       | 与会话键共同标识一次访问。                                                                     |
| `attributes.view.name`                  | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str    | 视图名称          | 接入方可覆盖默认名称。                                                                       |
| `attributes.view.loading_type`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str    | 加载类型          | 用于区分首次加载与路由切换。                                                                    |
| `attributes.view.url`                   | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str    | 页面 URL        | 完整地址用于单次访问明细，按页面分组使用路径模板。                                                         |
| `attributes.view.url_template`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str    | 页面路径          | 用于排行、路径分析及关联事件分组。                                                                 |
| `attributes.view.previous_url_template` | ![Development](https://img.shields.io/badge/-development-blue) | str    | 前序路径模板        | 用于筛选直接来源页面。                                                                       |
| `attributes.view.loading_time`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | View 加载耗时（ms） | SDK 上报的最后有效值，用于检索排序。                                                              |
| `resource_count`                        | ![Development](https://img.shields.io/badge/-development-blue) | int    | 资源数           | 该 View 关联的全部 Resource Span 数，含 API。                                               |
| `web_vitals.lcp`                        | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | LCP（ms）       | 取 `attributes.vital.metric = lcp` 的有效值。                                           |
| `web_vitals.inp`                        | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | INP（ms）       | 取 `attributes.vital.metric = inp` 的有效值。                                           |
| `web_vitals.cls`                        | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | CLS（1）        | 取 `attributes.vital.metric = cls` 的有效值。                                           |
| `web_vitals.fcp`                        | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | FCP（ms）       | 取 `attributes.vital.metric = fcp` 的有效值。                                           |
| `web_vitals.ttfb`                       | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | number | TTFB（ms）      | 取 `attributes.vital.metric = ttfb` 的有效值。                                          |

## 0x05 竞品对照

### a. 数据概览

#### PV、UV

| [蓝鲸 · 数据概览 / PV、UV](images/scenes/bk-pv-uv.webp) | [Datadog · PV 与趋势](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/performance/) | [Datadog · UV 与会话数](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/usage/) |
| --- | --- | --- |
| [![蓝鲸 · 数据概览 / PV、UV](images/scenes/bk-pv-uv.webp)](images/scenes/bk-pv-uv.webp) | [![Datadog · PV 与趋势](images/scenes/datadog-pv.webp)](images/scenes/datadog-pv.webp) | [![Datadog · UV 与会话数](images/scenes/datadog-uv.webp)](images/scenes/datadog-uv.webp) |
| [ARMS · PV、UV 与会话数](https://help.aliyun.com/zh/arms/user-experience-monitoring/view-monitoring-dashboard/) | [腾讯云 · PV、UV](https://cloud.tencent.com/document/product/248/139600) | [Dynatrace · PV、UV（社区仪表盘）](https://community.dynatrace.com/t/unique-visitors-higher-or-equal-to-total-visits/41850) *[1]* |
| [![ARMS · PV、UV 与会话数](images/scenes/arms-pv-uv.webp)](images/scenes/arms-pv-uv.webp) | [![腾讯云 · PV、UV](images/scenes/tencent-pv-uv.webp)](images/scenes/tencent-pv-uv.webp) | [![Dynatrace · PV、UV（社区仪表盘）](images/scenes/dynatrace-pv-uv.webp)](images/scenes/dynatrace-pv-uv.webp) |

- *[1] Dynatrace 图来自用户公开分享的 Enterprise Web Dashboard。*

#### 指标趋势与页面排行

| [蓝鲸 · 数据概览 / 指标趋势 / PV、UV](images/scenes/bk-traffic-trend.webp) | [阿里云 ARMS · PV、UV 访问趋势](https://help.aliyun.com/zh/arms/user-experience-monitoring/view-monitoring-dashboard) | [Datadog · PV 与趋势](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/performance/) |
| --- | --- | --- |
| [![蓝鲸 · 数据概览 / 指标趋势 / PV、UV](images/scenes/bk-traffic-trend.webp)](images/scenes/bk-traffic-trend.webp) | [![阿里云 ARMS · PV、UV 访问趋势](images/analytics-protocol/arms-overview.png)](images/analytics-protocol/arms-overview.png) | [![Datadog · PV 与趋势](images/scenes/datadog-pv.webp)](images/scenes/datadog-pv.webp) |
| [蓝鲸 · 数据概览 / 页面排行](images/scenes/bk-rank.webp) | [火山引擎 · 按 PV 排行，逐页看 UV 和 JS 错误数](https://docs.volcengine.com/docs/apmplus/page-list?lang=zh) | [Datadog · 各页面的访问量](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) |
| [![蓝鲸 · 数据概览 / 页面排行](images/scenes/bk-rank.webp)](images/scenes/bk-rank.webp) | [![火山引擎 · 按 PV 排行，逐页看 UV 和 JS 错误数](images/scenes/volc-pages-request-errors.webp)](images/scenes/volc-pages-request-errors.webp) | [![Datadog · 各页面的访问量](images/scenes/datadog-most-visited.webp)](images/scenes/datadog-most-visited.webp) |

#### 问题摘要与影响范围

| [蓝鲸 · 数据概览 / JS 错误会话数、API 请求失败会话数、慢加载影响用户数](images/scenes/bk-overview-impact.webp) | [Datadog · 单个 JS 错误的发生趋势与影响会话](https://docs.datadoghq.com/error_tracking/frontend/) | [Datadog · 按受影响会话数排列失败请求](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/errors/) |
| --- | --- | --- |
| [![蓝鲸 · 数据概览 / JS 错误会话数、API 请求失败会话数、慢加载影响用户数](images/scenes/bk-overview-impact.webp)](images/scenes/bk-overview-impact.webp) | [![Datadog · 单个 JS 错误的发生趋势与影响会话](images/scenes/datadog-js-issue.webp)](images/scenes/datadog-js-issue.webp) | [![Datadog · 按受影响会话数排列失败请求](images/scenes/datadog-network-error-impact.webp)](images/scenes/datadog-network-error-impact.webp) |
| [蓝鲸 · 数据概览 / 请求分析、JS 异常分析](images/scenes/bk-problem.webp) | [Dynatrace · HTTP 和 JS 错误排行](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/performance-analysis) | [腾讯云 · 问题发生次数与影响用户数](https://cloud.tencent.com/document/product/248/141655) |
| [![蓝鲸 · 数据概览 / 请求分析、JS 异常分析](images/scenes/bk-problem.webp)](images/scenes/bk-problem.webp) | [![Dynatrace · HTTP 和 JS 错误排行](images/scenes/dynatrace-top-errors.webp)](images/scenes/dynatrace-top-errors.webp) | [![腾讯云 · 问题发生次数与影响用户数](images/scenes/tencent-issue-users.webp)](images/scenes/tencent-issue-users.webp) |

蓝鲸的「慢加载影响用户数」按用户去重。五家公开资料中未查到同口径实图。

### b. 页面性能

#### Web Vitals 与趋势

| [蓝鲸 · 页面性能 / Web Vitals](images/scenes/bk-vitals.webp) | [Datadog · LCP 分位与等级](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) | [腾讯云 · LCP、FID、CLS、FCP 分级](https://cloud.tencent.com/document/product/248/87221) |
| --- | --- | --- |
| [![蓝鲸 · 页面性能 / Web Vitals](images/scenes/bk-vitals.webp)](images/scenes/bk-vitals.webp) | [![Datadog · LCP 分位与等级](images/analytics-protocol/datadog-vitals.png)](images/analytics-protocol/datadog-vitals.png) | [![腾讯云 · LCP、FID、CLS、FCP 分级](images/scenes/tencent-vitals-grade.webp)](images/scenes/tencent-vitals-grade.webp) |
| [蓝鲸 · 页面性能 / 指标趋势](images/scenes/bk-vital-trend.webp) | [Dynatrace · 各页面的 LCP、CLS、INP 与应用趋势](https://www.dynatrace.com/hub/detail/experience-vitals/) | [火山引擎 · 单页 FP、FCP 耗时趋势](https://docs.volcengine.com/docs/apmplus/page-list?lang=zh) |
| [![蓝鲸 · 页面性能 / 指标趋势](images/scenes/bk-vital-trend.webp)](images/scenes/bk-vital-trend.webp) | [![Dynatrace · 各页面的 LCP、CLS、INP 与应用趋势](images/scenes/dynatrace-view-vitals.webp)](images/scenes/dynatrace-view-vitals.webp) | [![火山引擎 · 单页 FP、FCP 耗时趋势](images/scenes/volc-page-paint-trend.webp)](images/scenes/volc-page-paint-trend.webp) |

#### 按页面查看性能

| [蓝鲸 · 页面性能 / 页面性能统计列表](images/scenes/bk-perf-list.webp) | [Datadog · 各页面的访问量与 Web Vitals](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) | [火山引擎 · 按页面比较 FCP、LCP 与慢页面次数](https://docs.volcengine.com/docs/apmplus/performance-monitor?lang=zh) |
| --- | --- | --- |
| [![蓝鲸 · 页面性能 / 页面性能统计列表](images/scenes/bk-perf-list.webp)](images/scenes/bk-perf-list.webp) | [![Datadog · 各页面的访问量与 Web Vitals](images/scenes/datadog-most-visited.webp)](images/scenes/datadog-most-visited.webp) | [![火山引擎 · 按页面比较 FCP、LCP 与慢页面次数](images/scenes/volc-page-performance-list.webp)](images/scenes/volc-page-performance-list.webp) |
| [蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 维度分析](images/scenes/bk-health-dimension.webp) | [Datadog · 按国家和设备比较同一页面的 LCP P75](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) | [腾讯云 · 按运营商、网络和平台查看样本占比](https://cloud.tencent.com/document/product/248/87222) |
| [![蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 维度分析](images/scenes/bk-health-dimension.webp)](images/scenes/bk-health-dimension.webp) | [![Datadog · 按国家和设备比较同一页面的 LCP P75](images/analytics-protocol/datadog-vitals.png)](images/analytics-protocol/datadog-vitals.png) | [![腾讯云 · 按运营商、网络和平台查看样本占比](images/scenes/tencent-performance-dimensions.webp)](images/scenes/tencent-performance-dimensions.webp) |

#### 从页面下钻到资源

| [蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 资源分析](images/scenes/bk-health-resources.webp) | [Datadog · 当前页面的资源大小与耗时](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) | [Dynatrace · 单页加载的文档与资源瀑布图](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/waterfall-analysis) |
| --- | --- | --- |
| [![蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 资源分析](images/scenes/bk-health-resources.webp)](images/scenes/bk-health-resources.webp) | [![Datadog · 当前页面的资源大小与耗时](images/scenes/datadog-resource-table.webp)](images/scenes/datadog-resource-table.webp) | [![Dynatrace · 单页加载的文档与资源瀑布图](images/scenes/dynatrace-page-load-waterfall.webp)](images/scenes/dynatrace-page-load-waterfall.webp) |
| [火山引擎 · 页面性能样本的资源与接口瀑布图](https://docs.volcengine.com/docs/apmplus/performance-monitor?lang=zh) |  |  |
| [![火山引擎 · 页面性能样本的资源与接口瀑布图](images/scenes/volc-page-resource-waterfall.webp)](images/scenes/volc-page-resource-waterfall.webp) |  |  |

#### 页面关联的异常与失败请求

| [蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / JS 异常](images/scenes/bk-health-errors.webp) | [火山引擎 · 页面内的异常次数与影响用户](https://docs.volcengine.com/docs/apmplus/page-list?lang=zh) | [火山引擎 · 各页面的 JS 错误次数与影响用户数](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) |
| --- | --- | --- |
| [![蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / JS 异常](images/scenes/bk-health-errors.webp)](images/scenes/bk-health-errors.webp) | [![火山引擎 · 页面内的异常次数与影响用户](images/scenes/volc-page-errors.webp)](images/scenes/volc-page-errors.webp) | [![火山引擎 · 各页面的 JS 错误次数与影响用户数](images/scenes/volc-js-pages.webp)](images/scenes/volc-js-pages.webp) |
| [蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 请求分析](images/scenes/bk-health-requests.webp) | [阿里云 ARMS · 按页面筛选 API，查看请求次数和错误次数](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-details) |  |
| [![蓝鲸 · 页面性能 / 页面性能统计列表 / 页面访问分析 / 请求分析](images/scenes/bk-health-requests.webp)](images/scenes/bk-health-requests.webp) | [![阿里云 ARMS · 按页面筛选 API，查看请求次数和错误次数](images/scenes/arms-page-api-list.webp)](images/scenes/arms-page-api-list.webp) |  |

### c. 请求分析

#### 请求总量、失败和慢请求

| [蓝鲸 · 请求分析 / 请求总数、请求失败数、请求失败率](images/scenes/bk-req-kpi.webp) | [ARMS · API 成功率与错误用户数](https://www.alibabacloud.com/help/en/arms/browser-monitoring/user-guide/api-details) | [火山引擎 · 请求错误数、错误率与影响用户数](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) |
| --- | --- | --- |
| [![蓝鲸 · 请求分析 / 请求总数、请求失败数、请求失败率](images/scenes/bk-req-kpi.webp)](images/scenes/bk-req-kpi.webp) | [![ARMS · API 成功率与错误用户数](images/analytics-protocol/arms-api-failure.png)](images/analytics-protocol/arms-api-failure.png) | [![火山引擎 · 请求错误数、错误率与影响用户数](images/scenes/volc-request-error-trend.webp)](images/scenes/volc-request-error-trend.webp) |
| [蓝鲸 · 请求分析 / 请求趋势](images/scenes/bk-req-trend.webp) | [腾讯云 · 请求失败率和耗时](https://cloud.tencent.com/document/product/248/139600) | [Datadog · API 调用量与耗时趋势](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/performance/) |
| [![蓝鲸 · 请求分析 / 请求趋势](images/scenes/bk-req-trend.webp)](images/scenes/bk-req-trend.webp) | [![腾讯云 · 请求失败率和耗时](images/scenes/tencent-api-trend.webp)](images/scenes/tencent-api-trend.webp) | [![Datadog · API 调用量与耗时趋势](images/scenes/datadog-xhr.webp)](images/scenes/datadog-xhr.webp) |
| [蓝鲸 · 请求分析 / 请求趋势 / 慢请求数（> 2 秒）](images/scenes/bk-slow-request-count.png) | [阿里云 ARMS · 缓慢次数（> 1 秒）](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-details) | [火山引擎 WebPro · 慢请求数（阈值可调，图中为 500 ms）](https://docs.volcengine.com/docs/apmplus/Requestmonitor?lang=zh) |
| [![蓝鲸 · 请求分析 / 请求趋势 / 慢请求数（> 2 秒）](images/scenes/bk-slow-request-count.png)](images/scenes/bk-slow-request-count.png) | [![阿里云 ARMS · 缓慢次数（> 1 秒）](images/analytics-protocol/arms-api-slow.png)](images/analytics-protocol/arms-api-slow.png) | [![火山引擎 WebPro · 慢请求数（阈值可调，图中为 500 ms）](images/scenes/volc-slow-request-count.png)](images/scenes/volc-slow-request-count.png) |

#### 接口列表与单接口趋势

| [蓝鲸 · 请求分析 / 请求列表](images/scenes/bk-req-list.webp) | [阿里云 ARMS · 各接口的请求数、错误数与耗时](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-details) | [Datadog · XHR、Fetch 请求排行](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/performance/) |
| --- | --- | --- |
| [![蓝鲸 · 请求分析 / 请求列表](images/scenes/bk-req-list.webp)](images/scenes/bk-req-list.webp) | [![阿里云 ARMS · 各接口的请求数、错误数与耗时](images/scenes/arms-request-list.webp)](images/scenes/arms-request-list.webp) | [![Datadog · XHR、Fetch 请求排行](images/scenes/datadog-xhr.webp)](images/scenes/datadog-xhr.webp) |
| [蓝鲸 · 请求分析 / 请求列表 / 请求详情 / 趋势 / 请求详情趋势](images/scenes/bk-request-only-detail.webp) | [火山引擎 · 单个接口的请求数、成功率与慢请求趋势](https://docs.volcengine.com/docs/apmplus/Requestmonitor?lang=zh) | [阿里云 ARMS · 所选接口的调用次数、成功率趋势](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-request) |
| [![蓝鲸 · 请求分析 / 请求列表 / 请求详情 / 趋势 / 请求详情趋势](images/scenes/bk-request-only-detail.webp)](images/scenes/bk-request-only-detail.webp) | [![火山引擎 · 单个接口的请求数、成功率与慢请求趋势](images/scenes/volc-endpoint-trend.webp)](images/scenes/volc-endpoint-trend.webp) | [![阿里云 ARMS · 所选接口的调用次数、成功率趋势](images/scenes/arms-selected-api.webp)](images/scenes/arms-selected-api.webp) |

#### 接口分组与失败分布

| [蓝鲸 · 请求分析 / 请求列表 / 浏览器](images/scenes/bk-request-group-by.webp) | [阿里云 ARMS · 各浏览器的 API 成功率与样本占比](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-request) |  |
| --- | --- | --- |
| [![蓝鲸 · 请求分析 / 请求列表 / 浏览器](images/scenes/bk-request-group-by.webp)](images/scenes/bk-request-group-by.webp) | [![阿里云 ARMS · 各浏览器的 API 成功率与样本占比](images/scenes/arms-request-browser.webp)](images/scenes/arms-request-browser.webp) |  |
| [蓝鲸 · 请求分析 / 请求列表 / 请求详情 / 分布 / 失败分布](images/scenes/bk-request-only-dist.webp) | [Dynatrace · HTTP 请求错误的国家和环境分布](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/session-segmentation/user-sessions) | [火山引擎 · 按接口查看错误状态码分布](https://docs.volcengine.com/docs/apmplus/Requestmonitor?lang=zh) |
| [![蓝鲸 · 请求分析 / 请求列表 / 请求详情 / 分布 / 失败分布](images/scenes/bk-request-only-dist.webp)](images/scenes/bk-request-only-dist.webp) | [![Dynatrace · HTTP 请求错误的国家和环境分布](images/scenes/dynatrace-request-error-distribution.webp)](images/scenes/dynatrace-request-error-distribution.webp) | [![火山引擎 · 按接口查看错误状态码分布](images/scenes/volc-request-status.webp)](images/scenes/volc-request-status.webp) |

### d. JS 异常分析

#### 统计值与异常趋势

| [蓝鲸 · JS 异常分析 / 异常总数、异常页面数、影响用户数、影响会话数](images/scenes/bk-js-kpi.webp) | [Datadog · 单条 Issue 的影响用户与会话](https://docs.datadoghq.com/error_tracking/explorer/) | [火山引擎 · 各页面的 JS 错误次数与影响用户数](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) |
| --- | --- | --- |
| [![蓝鲸 · JS 异常分析 / 异常总数、异常页面数、影响用户数、影响会话数](images/scenes/bk-js-kpi.webp)](images/scenes/bk-js-kpi.webp) | [![Datadog · 单条 Issue 的影响用户与会话](images/scenes/datadog-error-impact.webp)](images/scenes/datadog-error-impact.webp) | [![火山引擎 · 各页面的 JS 错误次数与影响用户数](images/scenes/volc-js-pages.webp)](images/scenes/volc-js-pages.webp) |
| [蓝鲸 · JS 异常分析 / 异常趋势](images/scenes/bk-js-trend.webp) | [火山引擎 · JS 错误数、影响用户数与错误趋势](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) | [腾讯云 · JS 错误次数与错误率的当日、前日对比](https://cloud.tencent.com/document/product/248/139600) |
| [![蓝鲸 · JS 异常分析 / 异常趋势](images/scenes/bk-js-trend.webp)](images/scenes/bk-js-trend.webp) | [![火山引擎 · JS 错误数、影响用户数与错误趋势](images/scenes/volc-js-trend.webp)](images/scenes/volc-js-trend.webp) | [![腾讯云 · JS 错误次数与错误率的当日、前日对比](images/scenes/tencent-js.webp)](images/scenes/tencent-js.webp) |

#### 错误聚合与单条错误详情

| [蓝鲸 · JS 异常分析 / 错误聚合列表](images/scenes/bk-js-group.webp) | [Dynatrace Classic · 错误列表与趋势](https://docs.dynatrace.com/docs/observe/digital-experience/web-applications/analyze-and-use/multi-dimensional-analysis) | [火山引擎 · 按错误聚合次数、影响用户和处理状态](https://www.volcengine.com/docs/6431/102455) |
| --- | --- | --- |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表](images/scenes/bk-js-group.webp)](images/scenes/bk-js-group.webp) | [![Dynatrace Classic · 错误列表与趋势](images/analytics-protocol/dynatrace-errors.png)](images/analytics-protocol/dynatrace-errors.png) | [![火山引擎 · 按错误聚合次数、影响用户和处理状态](images/scenes/volc-js-issue-list.webp)](images/scenes/volc-js-issue-list.webp) |
| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 趋势 / 异常详情趋势](images/scenes/bk-error-only-detail.webp) | [Datadog · 单个 JS 错误的发生趋势与影响会话](https://docs.datadoghq.com/error_tracking/frontend/) |  |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 趋势 / 异常详情趋势](images/scenes/bk-error-only-detail.webp)](images/scenes/bk-error-only-detail.webp) | [![Datadog · 单个 JS 错误的发生趋势与影响会话](images/scenes/datadog-js-issue.webp)](images/scenes/datadog-js-issue.webp) |  |
| [蓝鲸 · JS 异常分析 / 错误聚合列表 / Issue / 关联 Issue](images/scenes/bk-error-only-issue.webp) | [Datadog · Error Tracking 关联已有 Jira 工单](https://docs.datadoghq.com/error_tracking/ticketing_systems/jira/) |  |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / Issue / 关联 Issue](images/scenes/bk-error-only-issue.webp)](images/scenes/bk-error-only-issue.webp) | [![Datadog · Error Tracking 关联已有 Jira 工单](images/scenes/datadog-jira-link.webp)](images/scenes/datadog-jira-link.webp) |  |

#### 错误分组与来源分布

| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 浏览器](images/scenes/bk-error-group-by.webp) | [Datadog · 按浏览器筛选 JS 错误](https://docs.datadoghq.com/error_tracking/frontend/) |  |
| --- | --- | --- |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 浏览器](images/scenes/bk-error-group-by.webp)](images/scenes/bk-error-group-by.webp) | [![Datadog · 按浏览器筛选 JS 错误](images/scenes/datadog-js-issue.webp)](images/scenes/datadog-js-issue.webp) |  |
| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 分布 / 异常分布](images/scenes/bk-error-only-dist.webp) | [腾讯云 · 单个问题的系统、地域和浏览器分布](https://cloud.tencent.com/document/product/248/141655) | [Datadog · 查看异常集中的国家与浏览器](https://docs.datadoghq.com/real_user_monitoring/explorer/watchdog_insights/) |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 分布 / 异常分布](images/scenes/bk-error-only-dist.webp)](images/scenes/bk-error-only-dist.webp) | [![腾讯云 · 单个问题的系统、地域和浏览器分布](images/scenes/tencent-issue-breakdown.webp)](images/scenes/tencent-issue-breakdown.webp) | [![Datadog · 查看异常集中的国家与浏览器](images/scenes/datadog-browser-error-breakdown.webp)](images/scenes/datadog-browser-error-breakdown.webp) |

### e. 用户分析

#### 访问用户

| [蓝鲸 · 用户分析 / 访问用户、首次访问用户、多日访问用户数](images/scenes/bk-users.webp) | [Datadog · 访问用户与会话](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/usage/) | [Dynatrace · 新访客与回访客趋势](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/user-behavior-analysis) |
| --- | --- | --- |
| [![蓝鲸 · 用户分析 / 访问用户、首次访问用户、多日访问用户数](images/scenes/bk-users.webp)](images/scenes/bk-users.webp) | [![Datadog · 访问用户与会话](images/scenes/datadog-uv.webp)](images/scenes/datadog-uv.webp) | [![Dynatrace · 新访客与回访客趋势](images/analytics-protocol/dynatrace-new-returning-users.png)](images/analytics-protocol/dynatrace-new-returning-users.png) |
| [蓝鲸 · 用户分析 / 访问用户趋势](images/scenes/bk-user-trend.webp) | [火山引擎 · JS 错误数、影响用户数与错误趋势](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) | [火山引擎 · 请求错误数、错误率与影响用户数](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh) |
| [![蓝鲸 · 用户分析 / 访问用户趋势](images/scenes/bk-user-trend.webp)](images/scenes/bk-user-trend.webp) | [![火山引擎 · JS 错误数、影响用户数与错误趋势](images/scenes/volc-js-trend.webp)](images/scenes/volc-js-trend.webp) | [![火山引擎 · 请求错误数、错误率与影响用户数](images/scenes/volc-request-error-trend.webp)](images/scenes/volc-request-error-trend.webp) |

#### 用户构成

| [蓝鲸 · 用户分析 / 用户分群与对比 / 用户构成 / 浏览器](images/scenes/bk-group-dimension.webp) | [Datadog · 按地区比较会话数、页面加载耗时和错误率](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/usage/) |  |
| --- | --- | --- |
| [![蓝鲸 · 用户分析 / 用户分群与对比 / 用户构成 / 浏览器](images/scenes/bk-group-dimension.webp)](images/scenes/bk-group-dimension.webp) | [![Datadog · 按地区比较会话数、页面加载耗时和错误率](images/scenes/dd-country-comparison.webp)](images/scenes/dd-country-comparison.webp) |  |

蓝鲸按用户分组，Datadog 图中的地区分布按会话计数。

#### 次日与后续留存

| [蓝鲸 · 用户分析 / 首次访问用户留存](images/scenes/bk-retention.webp) | 五家 Web RUM 的公开资料中未找到同口径实图。 |  |
| --- | --- | --- |
| [![蓝鲸 · 用户分析 / 首次访问用户留存](images/scenes/bk-retention.webp)](images/scenes/bk-retention.webp) |  |  |

#### 用户列表与访问记录

| [蓝鲸 · 用户分析 / 周期流转 / 用户列表 / 全部用户](images/scenes/bk-user-list.webp) | [Dynatrace Classic · 单个用户的会话](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/session-segmentation/user-sessions) | [阿里云 ARMS · 按用户 ID 查看请求数与成功率](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-details) |
| --- | --- | --- |
| [![蓝鲸 · 用户分析 / 周期流转 / 用户列表 / 全部用户](images/scenes/bk-user-list.webp)](images/scenes/bk-user-list.webp) | [![Dynatrace Classic · 单个用户的会话](images/scenes/dynatrace-user-sessions.webp)](images/scenes/dynatrace-user-sessions.webp) | [![阿里云 ARMS · 按用户 ID 查看请求数与成功率](images/scenes/arms-user-requests.webp)](images/scenes/arms-user-requests.webp) |

访问频次、周期流转和首日回访见[竞品少见的用户分析功能](#h-竞品少见的用户分析功能)。

### f. 页面分析

蓝鲸按 `view` 统计页面浏览量和访问用户，按 `session` 的入口、退出路径统计入口和退出会话数。

#### 单页统计与页面表现

| [蓝鲸 · 页面分析 / 页面浏览量、访问用户、入口会话数、退出会话数](images/scenes/bk-page-kpi.webp) | [Dynatrace · 入口与退出操作的会话数](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/user-behavior-analysis) | [腾讯云 · 单个页面的流入来源、流出去向与退出量](https://cloud.tencent.com/document/product/248/141791) |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 页面浏览量、访问用户、入口会话数、退出会话数](images/scenes/bk-page-kpi.webp)](images/scenes/bk-page-kpi.webp) | [![Dynatrace · 入口与退出操作的会话数](images/scenes/dynatrace-entry-exit.webp)](images/scenes/dynatrace-entry-exit.webp) | [![腾讯云 · 单个页面的流入来源、流出去向与退出量](images/scenes/tencent-page-paths.webp)](images/scenes/tencent-page-paths.webp) |
| [蓝鲸 · 页面分析 / 页面表现](images/scenes/bk-pages.webp) | [火山引擎 · 按 PV 排行，逐页看 UV 和 JS 错误数](https://docs.volcengine.com/docs/apmplus/page-list?lang=zh) | [Datadog · 各页面的访问量](https://docs.datadoghq.com/real_user_monitoring/application_monitoring/browser/optimizing_performance/) |
| [![蓝鲸 · 页面分析 / 页面表现](images/scenes/bk-pages.webp)](images/scenes/bk-pages.webp) | [![火山引擎 · 按 PV 排行，逐页看 UV 和 JS 错误数](images/scenes/volc-pages-request-errors.webp)](images/scenes/volc-pages-request-errors.webp) | [![Datadog · 各页面的访问量](images/scenes/datadog-most-visited.webp)](images/scenes/datadog-most-visited.webp) |

#### 来源路径、后续路径与流转图

| [蓝鲸 · 页面分析 / 路径列表 / 后续路径](images/scenes/bk-page-path.webp) | [腾讯云 · 单个页面的流入来源、流出去向与退出量](https://cloud.tencent.com/document/product/248/141791) |  |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 路径列表 / 后续路径](images/scenes/bk-page-path.webp)](images/scenes/bk-page-path.webp) | [![腾讯云 · 单个页面的流入来源、流出去向与退出量](images/scenes/tencent-page-paths.webp)](images/scenes/tencent-page-paths.webp) |  |
| [蓝鲸 · 页面分析 / 页面流转图](images/scenes/bk-page-flow.webp) | [腾讯云 · 页面流转路径与会话数](https://cloud.tencent.com/document/product/248/141791) |  |
| [![蓝鲸 · 页面分析 / 页面流转图](images/scenes/bk-page-flow.webp)](images/scenes/bk-page-flow.webp) | [![腾讯云 · 页面流转路径与会话数](images/scenes/tencent-journey-path.webp)](images/scenes/tencent-journey-path.webp) |  |

#### 转化漏斗

| [蓝鲸 · 页面分析 / 路径列表 / 后续路径 / 查看转化 / 页面流转漏斗](images/scenes/bk-page-funnel.webp) | [腾讯云 · 各步骤会话数与流失率](https://cloud.tencent.com/document/product/248/141802) | [Dynatrace · 从落地页到支付的转化漏斗](https://www.dynatrace.com/news/blog/understand-and-optimize-user-journeys-with-funnel-charting/) |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 路径列表 / 后续路径 / 查看转化 / 页面流转漏斗](images/scenes/bk-page-funnel.webp)](images/scenes/bk-page-funnel.webp) | [![腾讯云 · 各步骤会话数与流失率](images/scenes/tencent-funnel.webp)](images/scenes/tencent-funnel.webp) | [![Dynatrace · 从落地页到支付的转化漏斗](images/scenes/dynatrace-conversion-funnel.webp)](images/scenes/dynatrace-conversion-funnel.webp) |

#### 指定页面回访

| [蓝鲸 · 页面分析 / 单页回访（筛选范围）](images/scenes/bk-page-return.webp) | 五家 Web RUM 的公开资料中未找到同口径实图。 |  |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 单页回访（筛选范围）](images/scenes/bk-page-return.webp)](images/scenes/bk-page-return.webp) |  |  |

#### 点击热力

| [蓝鲸 · 页面分析 / 页面热力图 / 点击热力（未接入）](images/scenes/bk-page-heat.webp) | [Datadog · 点击热力](https://docs.datadoghq.com/session_replay/heatmaps/) | [阿里云 · 元素点击次数与点击热力图](https://developer.aliyun.com/article/1747707) |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 页面热力图 / 点击热力](images/scenes/bk-page-heat.webp)](images/scenes/bk-page-heat.webp) | [![Datadog · 点击热力](images/analytics-protocol/datadog-click.png)](images/analytics-protocol/datadog-click.png) | [![阿里云 · 元素点击次数与点击热力图](images/scenes/aliyun-click-heatmap.webp)](images/scenes/aliyun-click-heatmap.webp) |

#### 滚动深度

| [蓝鲸 · 页面分析 / 页面热力图 / 滚动热力（未接入）](images/scenes/bk-page-scroll.webp) | [Datadog · 滚动深度](https://docs.datadoghq.com/session_replay/heatmaps/) | [阿里云 · 不同滚动深度的访问占比](https://developer.aliyun.com/article/1747707) |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 页面热力图 / 滚动热力](images/scenes/bk-page-scroll.webp)](images/scenes/bk-page-scroll.webp) | [![Datadog · 滚动深度](images/analytics-protocol/datadog-scroll.png)](images/analytics-protocol/datadog-scroll.png) | [![阿里云 · 不同滚动深度的访问占比](images/scenes/aliyun-scroll-heatmap.webp)](images/scenes/aliyun-scroll-heatmap.webp) |

#### 页面日趋势与请求关系

| [蓝鲸 · 页面分析 / 页面指标趋势](images/scenes/bk-page-trend.webp) | [火山引擎 · 单页 JS 错误趋势与影响用户](https://docs.volcengine.com/docs/apmplus/page-list?lang=zh) |  |
| --- | --- | --- |
| [![蓝鲸 · 页面分析 / 页面指标趋势](images/scenes/bk-page-trend.webp)](images/scenes/bk-page-trend.webp) | [![火山引擎 · 单页 JS 错误趋势与影响用户](images/scenes/volc-page-error-trend.webp)](images/scenes/volc-page-error-trend.webp) |  |
| [蓝鲸 · 页面分析 / 页面请求关系](images/scenes/bk-page-deps.webp) | [阿里云 ARMS · 按页面筛选 API，查看请求次数和错误次数](https://help.aliyun.com/zh/arms/browser-monitoring/user-guide/api-details) |  |
| [![蓝鲸 · 页面分析 / 页面请求关系](images/scenes/bk-page-deps.webp)](images/scenes/bk-page-deps.webp) | [![阿里云 ARMS · 按页面筛选 API，查看请求次数和错误次数](images/scenes/arms-page-api-list.webp)](images/scenes/arms-page-api-list.webp) |  |

### g. 维度分析

#### 按维度分组、排序

| [蓝鲸 · 维度分析 / 拆维 / 浏览器 / 按指标](images/scenes/bk-slices.webp) | [Dynatrace Classic · 选择维度和性能度量](https://docs.dynatrace.com/docs/observe/digital-experience/web-applications/analyze-and-use/multi-dimensional-analysis) | [Datadog · 按浏览器排列 View 数](https://docs.datadoghq.com/real_user_monitoring/explorer/visualize/) |
| --- | --- | --- |
| [![蓝鲸 · 维度分析 / 拆维 / 浏览器 / 按指标](images/scenes/bk-slices.webp)](images/scenes/bk-slices.webp) | [![Dynatrace Classic · 选择维度和性能度量](images/analytics-protocol/dynatrace-slice.png)](images/analytics-protocol/dynatrace-slice.png) | [![Datadog · 按浏览器排列 View 数](images/scenes/datadog-browser-ranking.webp)](images/scenes/datadog-browser-ranking.webp) |

#### 切片排行与趋势

| [蓝鲸 · 维度分析 / 拆维 / 浏览器 / 浏览器 · 最高三项](images/scenes/bk-top3.webp) | [Datadog · 按地区比较会话数、页面加载耗时和错误率](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/usage/) | [Datadog · 错误率最高的页面与影响会话最多的失败请求](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/errors/) |
| --- | --- | --- |
| [![蓝鲸 · 维度分析 / 拆维 / 浏览器 / 浏览器 · 最高三项](images/scenes/bk-top3.webp)](images/scenes/bk-top3.webp) | [![Datadog · 按地区比较会话数、页面加载耗时和错误率](images/scenes/dd-country-comparison.webp)](images/scenes/dd-country-comparison.webp) | [![Datadog · 错误率最高的页面与影响会话最多的失败请求](images/scenes/datadog-network-error-impact.webp)](images/scenes/datadog-network-error-impact.webp) |
| [蓝鲸 · 维度分析 / 最差 3 个切片 · 趋势](images/scenes/bk-worst-trend.webp) | [火山引擎 · 性能劣化前五的页面与所选页面趋势](https://docs.volcengine.com/docs/apmplus/performance-monitor?lang=zh) |  |
| [![蓝鲸 · 维度分析 / 最差 3 个切片 · 趋势](images/scenes/bk-worst-trend.webp)](images/scenes/bk-worst-trend.webp) | [![火山引擎 · 性能劣化前五的页面与所选页面趋势](images/scenes/volc-performance-change.webp)](images/scenes/volc-performance-change.webp) |  |
| [蓝鲸 · 维度分析 / 其他维度里最差的切片](images/scenes/bk-cross-slice.webp) | [Datadog · 标出错误集中的域名和屏幕高度](https://docs.datadoghq.com/real_user_monitoring/explorer/watchdog_insights/) |  |
| [![蓝鲸 · 维度分析 / 其他维度里最差的切片](images/scenes/bk-cross-slice.webp)](images/scenes/bk-cross-slice.webp) | [![Datadog · 标出错误集中的域名和屏幕高度](images/scenes/dd-watchdog-outliers.webp)](images/scenes/dd-watchdog-outliers.webp) |  |

蓝鲸按指标值取前三组，火山引擎按耗时变化选前五页。跨维度对照中，Datadog 提示错误集中的标签，五家公开资料中未查到为每个维度固定列出最差一组的实图。

### h. 竞品少见的用户分析功能

| Demo 功能路径 | 蓝鲸 Demo | 五家 Web RUM 中查到的实现 |
| --- | --- | --- |
| 用户分析 / 访问用户趋势 / 每日数据 / 首次访问用户 | [![用户分析 / 访问用户趋势 / 每日数据 / 首次访问用户](images/scenes/bk-user-daily.webp)](images/scenes/bk-user-daily.webp) | 1 家 · [Dynatrace](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/user-behavior-analysis)<br>[![Dynatrace 新访客和回访客趋势](images/analytics-protocol/dynatrace-new-returning-users.png)](images/analytics-protocol/dynatrace-new-returning-users.png) |
| 用户分析 / 访问用户趋势 / 每日数据 / 多日访问用户数 | [![用户分析 / 访问用户趋势 / 每日数据 / 多日访问用户数](images/scenes/bk-user-daily.webp)](images/scenes/bk-user-daily.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 访问天数 | [![用户分析 / 用户分群与对比 / 访问天数](images/scenes/bk-group-frequency.webp)](images/scenes/bk-group-frequency.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 访问间隔 | [![用户分析 / 用户分群与对比 / 访问间隔](images/scenes/bk-group-interval.webp)](images/scenes/bk-group-interval.webp) | 未查到 |
| 用户分析 / 周期流转 | [![用户分析 / 周期流转](images/scenes/bk-cycle.webp)](images/scenes/bk-cycle.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 体验分群 | [![用户分析 / 用户分群与对比 / 体验分群](images/scenes/bk-group-experience.webp)](images/scenes/bk-group-experience.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 首日体验与回访 | [![用户分析 / 用户分群与对比 / 首日体验与回访](images/scenes/bk-group-retention.webp)](images/scenes/bk-group-retention.webp) | 未查到 |
