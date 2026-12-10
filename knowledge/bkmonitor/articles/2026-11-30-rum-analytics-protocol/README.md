---
title: RUM 分析数据协议
tags: [rum, data-protocol, opentelemetry, web]
description: 按指标列出 Web RUM 的可用维度与计算口径，并定义 Session 和 View 聚合记录的字段。
created: 2026-11-30
updated: 2026-12-10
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

## 0x02 指标

### a. 公共字段

各组指标共用下表中的标签。

| 指标字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `bk_biz_id` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 业务 ID | `bk_biz_id` |
| `app_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 应用名称 | `app_name` |
| `service_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 服务名称 | `resource.service.name` |
| `service_version` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 应用版本 | `resource.service.version` |
| `env_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 部署环境 | `resource.deployment.environment.name` |
| `sdk_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | SDK 名称 | `resource.telemetry.sdk.name` |
| `sdk_version` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | SDK 版本 | `resource.telemetry.sdk.version` |
| `sdk_language` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | SDK 语言 | `resource.telemetry.sdk.language` |
| `device_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 设备类型 | `resource.device.type` |
| `user_agent_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 浏览器 | `resource.user_agent.name` |
| `user_agent_version` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 浏览器版本 | `resource.user_agent.version` |
| `user_agent_os_name` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 操作系统 | `resource.user_agent.os.name` |
| `network_connection_type` | ![Development](https://img.shields.io/badge/-development-blue) | enum | 网络连接类型 | `attributes.network.connection.type` |
| `network_effective_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 有效网络质量 | `attributes.network.effective_type` |
| `user_ext1` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 预留扩展维度 | -- |
| `user_ext2` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 预留扩展维度 | -- |
| `user_ext3` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 预留扩展维度 | -- |

### b. 访问

#### 1）基础指标

| 指标                         | 状态                                                         | 指标类型  | 单位  | 描述      | 计算方式                        |
| -------------------------- | ---------------------------------------------------------- | ----- | --- | ------- | --------------------------- |
| `page_views`               | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge | `1` | 页面浏览量   | 统计该自然分钟内开始的页面访问次数。          |
| `minutely_unique_visitors` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge | `1` | 分钟独立访客数 | 对该自然分钟内开始的页面访问，按非空用户 ID 去重。 |
| `hourly_unique_visitors`   | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge | `1` | 小时独立访客数 | 对该自然小时内开始的页面访问，按非空用户 ID 去重。 |
| `daily_unique_visitors`    | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge | `1` | 日独立访客数  | 对该自然日内开始的页面访问，按非空用户 ID 去重。  |

- *[1]* **分钟 PV 可相加**：每次页面访问只计入开始的那一分钟，重复上报只计一次。
- *[2]* **分钟、小时、日 UV 用于概览和趋势**：各窗口独立去重，同一访客可能跨窗口出现，直接累加会重复计数。司内平台目前仅 PV 支持维度分析（页面性能和请求分析页底部的统计表）。
- *[3]* **自选时段的 UV 查访问明细**：取所选时段内开始且符合筛选条件的原始页面访问记录，按非空用户 ID 去重计数。
- *[4]* **按需估算 UV**：[腾讯云 RUM](https://cloud.tencent.com/document/product/248/135230) 和 [Dynatrace 经典版](https://docs.dynatrace.com/docs/analyze-explore-automate/metrics-classic/built-in-metrics) 用 [HLL](https://dmtcs.episciences.org/articles/3545) 估算访客数。查询任意时段的 UV，可直接在 ES 中按时间筛选访问明细，对用户 ID 做 [cardinality 聚合](https://www.elastic.co/docs/reference/aggregations/search-aggregations-metrics-cardinality-aggregation)（HLL++）。

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | `attributes.view.url_template` |

### c. View、Session 计数

#### 1）基础指标

| 指标         | 状态                                                             | 指标类型  | 单位  | 描述          | 计算方式                     |
| ---------- | -------------------------------------------------------------- | ----- | --- | ----------- | ------------------------ |
| `views`    | ![Development](https://img.shields.io/badge/-development-blue) | Gauge | `1` | 按结果统计的页面访问数 | 每次页面访问只计一次：<br />[a] 有 Error Span：计入首次异常发生的分钟。<br />[b] 无 Error Span：计入正常结束或超时关闭的分钟。 |
| `sessions` | ![Development](https://img.shields.io/badge/-development-blue) | Gauge | `1` | 按结果统计的会话数   | 每次会话只计一次：<br />[a] 有 Error Span：计入首次异常发生的分钟。<br />[b] 无 Error Span：计入正常结束或超时关闭的分钟。 |

若迟到的数据改变了结果或计数时间，对应分钟的统计值会随之更新。

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | `attributes.view.url_template` |
| `code_type` *[1]* | ![Development](https://img.shields.io/badge/-development-blue) | enum | 访问结果 | -- |

页面路径仅适用于 `views`。

**[1] `code_type`**：页面访问或会话的结果。

| 值 | 判定规则 |
| --- | --- |
| `exception` | 至少有一条 Error Span，计入首条 Error Span 发生的分钟。 |
| `success` | 无 Error Span，计入正常结束或超时关闭的分钟。 |

### d. JS 异常

#### 1）基础指标

| 指标       | 状态                                                         | 指标类型  | 单位  | 描述   | 计算方式                                       |
| -------- | ---------------------------------------------------------- | ----- | --- | ---- | ------------------------------------------ |
| `errors` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge | `1` | 错误次数 | 每个自然分钟按错误来源统计 Error Span 数，同一 Span 重传只计一次。 |

#### 2）维度

| 字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `error_type` *[2]* | ![Development](https://img.shields.io/badge/-development-blue) | `string` | 异常类型 | `events[].attributes.exception.type` |
| `error_source` *[1]* | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | `enum` | 错误来源 | `attributes.error.source` |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | `string` | 页面路径 | `attributes.view.url_template` |

**[1] `error_source`**

[Web SDK 0.1.6](https://www.npmjs.com/package/@blueking/rum-web/v/0.1.6) 上报以下错误来源。异常分析统计全部 Error Span，可按来源分组。

| 值                    | 描述                               |
| -------------------- | -------------------------------- |
| `window.error`       | JS 执行错误                          |
| `unhandledrejection` | Promise 错误 |
| `resource`           | 资源加载错误 |
| `console`            | 控制台错误（默认关闭采集）                    |
| `custom`             | 业务主动上报的错误                        |
| `csp`                | 违反内容安全策略                         |
| `blank_screen`       | 检测到白屏                            |

**[2] `error_type`**：取主异常事件（`events[].name = exception`）的 `attributes.exception.type`。

### e. API 请求

#### 1）基础指标

| 指标                             | 状态                                                         | 指标类型      | 单位      | 描述       | 计算方式                                                   |
| ------------------------------ | ---------------------------------------------------------- | --------- | ------- | -------- | ------------------------------------------------------ |
| `api_requests`                 | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge     | `1`     | API 请求次数 | 按请求开始时间归入自然分钟，每个 API 请求计一次。                            |
| `api_request_duration_seconds` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s`     | API 请求耗时 | `(span.end_time - span.start_time) / 1000000`          |
| `api_transfer_size_bytes`      | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `bytes` | API 传输大小 | 每个有传输大小的请求记录一个 `attributes.resource.transfer_size` 样本。 |

**接收端分类**：接收端在生成指标前，对 `attributes.span_type = resource` 的 Span 按下表归类，每条记录只进入一组指标。

| `attributes.resource.type` | `attributes.url.full` 的路径后缀                                                                                                                                                    | 指标组    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| `fetch`、`xhr`              | 未命中静态资源后缀，包括 `.json`、无后缀或 URL 缺失。                                                                                                                                              | API 请求 |
| 其余组合（含类型缺失）                | [a] 以下扩展名归为静态资源：<br />- 脚本：`js`、`mjs`<br />- 样式表：`css`<br />- 图片：`png`、`jpg`、`jpeg`、`gif`、`svg`、`webp`、`avif`、`ico`<br />- 字体：`woff`、`woff2`、`ttf`、`otf`、`eot`<br />- 音视频：`mp3`、`mp4`、`webm`、`ogg`<br />- WebAssembly：`wasm`。<br />[b] 匹配时只看 URL 路径最后一段的扩展名，忽略大小写、查询参数和片段。 | 静态资源   |

**请求计数**：总量取全部 `api_requests`，失败量取 `api_requests{code_type="exception"}`。

#### 2）维度

| 字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | string | 页面路径 | `attributes.view.url_template` |
| `target_url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | string | 接口路径 | `attributes.url.template` |
| `resource_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 资源类型 | `attributes.resource.type` |
| `http_request_method` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | string | HTTP 方法 | `attributes.http.request.method` |
| `code_type` *[1]* | ![Development](https://img.shields.io/badge/-development-blue) | enum | 返回码类型 | -- |
| `code` | ![Development](https://img.shields.io/badge/-development-blue) | string | 返回码 | `attributes.http.response.status_code` |

**[1] `code_type`**: 接收端按 [OpenTelemetry HTTP 客户端 Span 状态约定](https://opentelemetry.io/docs/specs/semconv/http/http-spans/#status)推导此维度，默认映射如下。

| 值           | 判定规则                                               |
| ----------- | -------------------------------------------------- |
| `success`   | HTTP 状态码为 `100–399`，且请求正常完成。                       |
| `exception` | HTTP 状态码为 `400–599`、客户端无法解析状态码，或请求因网络错误、超时等原因未能完成。 |
| `timeout`   | 保留值，当前不产生样本。                                       |

### f. 静态资源

#### 1）基础指标

| 指标                            | 状态                                                         | 指标类型      | 单位      | 描述     | 计算方式                                          |
| ----------------------------- | ---------------------------------------------------------- | --------- | ------- | ------ | --------------------------------------------- |
| `asset_loads`                 | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Gauge     | `1`     | 加载次数   | 每个自然分钟统计静态资源加载尝试次数，包含失败的加载。                   |
| `asset_load_duration_seconds` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s`     | 加载耗时   | `(span.end_time - span.start_time) / 1000000` |
| `asset_transfer_size_bytes`   | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `bytes` | 资源传输大小 | `attributes.resource.transfer_size`           |

#### 2）维度

| 字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | string | 页面路径 | `attributes.view.url_template` |
| `target_url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | string | 资源路径 | `attributes.url.template` |
| `resource_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 资源类型 | `attributes.resource.type` |
| `code_type` | ![Development](https://img.shields.io/badge/-development-blue) | enum | 返回码类型 | -- |
| `code` | ![Development](https://img.shields.io/badge/-development-blue) | string | 返回码 | `attributes.http.response.status_code` |
| `initiator_type` | ![Development](https://img.shields.io/badge/-development-blue) | string | 发起类型 | `attributes.resource.initiator_type` |

### g. 页面体验

#### 1）指标
> 为什么伽利略用 FID 不用

每条 `view` 对每项 Web Vital 最多贡献一个有效样本。Google 已在 Core Web Vitals 中[用 INP 取代 FID](https://web.dev/blog/inp-cwv-launch)。

| 指标                  | 状态                                                         | 类型        | 单位  | 描述            | 计算方式 *[1]*               |
| ------------------- | ---------------------------------------------------------- | --------- | --- | ------------- | ------------------------ |
| `view_lcp_seconds`  | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 最大内容绘制（LCP）   | `web_vitals.lcp / 1000`  |
| `view_inp_seconds`  | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 交互到下一帧绘制（INP） | `web_vitals.inp / 1000`  |
| `view_cls`          | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `1` | 累积布局偏移（CLS）   | `web_vitals.cls`         |
| `view_fcp_seconds`  | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 首次内容绘制（FCP）   | `web_vitals.fcp / 1000`  |
| `view_ttfb_seconds` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | Histogram | `s` | 首字节时间（TTFB）   | `web_vitals.ttfb / 1000` |

#### 2）维度

| 维度字段 | 状态 | 类型 | 描述 | 来源字段 |
| --- | --- | --- | --- | --- |
| `url_template` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 页面路径 | `attributes.view.url_template` |
| `loading_type` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 加载类型 | `attributes.view.loading_type` |

## 0x03 View、Session

### a. 公共字段

关联事件先按 Trace ID 与 Span ID 去重，再按所属会话或页面访问计算。子 Span 只有会话 ID 时只更新 `session`。

| 字段 | 状态 | 类型 | 描述 | 备注 |
| --- | --- | --- | --- | --- |
| `bk_biz_id`                            | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 业务 ID  | 隔离查询范围。            |
| `app_name`                             | ![Stable](https://img.shields.io/badge/-stable-lightgreen)     | str  | 应用名称   | 后端注入，选择应用。         |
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
| `attributes.user.id` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 用户 ID | 用于用户去重、分群与明细下钻。 |
| `attributes.session.id` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | str | 会话 ID | 关联会话及其 View。 |
| `start_time` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 开始时间（µs） | `MIN(start_time)` |
| `duration` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 持续时长（µs） | `MAX(end_time) − MIN(start_time)` |
| `trace_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 关联 Trace 链接数 | `COUNT(links[].trace_id)`，同一 Trace 的多条 Link 分别计数。 |
| `error_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 全部错误数 | Error Span 数。 |
| `js_error_count` | ![Development](https://img.shields.io/badge/-development-blue) | int | JS 异常数 | 来源为 `window.error` 或 `unhandledrejection` 的 Error Span 数。 |
| `action_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 动作数 | Action Span 数。 |
| `frustration_count` | ![Development](https://img.shields.io/badge/-development-blue) | int | 挫败行为数 | `attributes.action.frustration.type` 非空数组的 Action 数；多种信号计一次。 |
| `request_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | API 请求数 | 按 API 与静态资源分类后，统计关联的 API 请求次数。 |
| `request_error_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | API 失败请求数 | 关联 API 中 `status.code = 2` 的次数。 |
| `long_task_count` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 长任务数 | Long Task Span 数。 |
| `is_active` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | boolean | 进行中 | 收到本实体的 end 或窗口超时后为 false。 |
| `close_reason` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | enum | 关闭原因 | 收到 end 时为 `normal`，窗口超时为 `timeout`，进行中为空。 |
| `close_time` | ![Stable](https://img.shields.io/badge/-stable-lightgreen) | int | 关闭时间（µs） | 聚合窗口关闭时刻，进行中为空。 |

### b. session

同一业务、应用和 `attributes.session.id` 对应一条会话记录。

| 字段                              | 状态                                                          | 类型      | 描述      | 备注                                            |
| ------------------------------- | ----------------------------------------------------------- | ------- | ------- | --------------------------------------------- |
| `view_count`                    | ![Stable](https://img.shields.io/badge/-stable-lightgreen)  | int     | View 数量 | 同一会话内去重的逻辑 View 数。                            |
| `enter_url_template`            | ![Stable](https://img.shields.io/badge/-stable-lightgreen)  | str     | 入口路径    | 首条 `view` 的 `attributes.view.url_template`。   |
| `exit_url_template`             | ![Stable](https://img.shields.io/badge/-stable-lightgreen)  | str     | 退出路径    | 最后一条 `view` 的 `attributes.view.url_template`。 |

### c. view

在同一业务和应用内，`attributes.session.id` 与 `attributes.view.id` 共同标识一次页面访问，每次页面访问只计一次 PV。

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

## 0x04 数据计算口径

### a. 数据概览

#### 1）概览与指标趋势

| 展示项               | 依赖数据                       | 计算规则                                                                                                                              |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| PV                | `page_views`               | `sum(sum_over_time(page_views[5m]))`                                                                                              |
| UV（自然分钟） *[1]*    | `minutely_unique_visitors` | `last_over_time(minutely_unique_visitors[1m])`                                                                                    |
| UV（自然小时） *[1]*    | `hourly_unique_visitors`   | `last_over_time(hourly_unique_visitors[1h])`                                                                                      |
| UV（自然日） *[1]*     | `daily_unique_visitors`    | `last_over_time(daily_unique_visitors[1d])`                                                                                       |
| UV（自选时段） *[1]*    | `view`                     | `COUNT(DISTINCT attributes.user.id)`                                                                                              |
| JS 异常会话数 *[2]* | `sessions` | `sum(sum_over_time(sessions{code_type="exception"}[5m]))` |
| API 请求失败数 | `api_requests` | `sum(sum_over_time(api_requests{code_type="exception"}[5m]))` |
| 静态资源加载失败数 | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception"}[5m]))` |
| ~~API 请求失败会话数~~ *[3]* | -- | -- |
| ~~静态资源失败会话数~~ *[3]* | -- | -- |
| API 请求成功率 | `api_requests` | `sum(sum_over_time(api_requests{code_type="success"}[5m])) / sum(sum_over_time(api_requests[5m]))` |
| 静态资源加载成功率 *[4]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="success"}[5m])) / sum(sum_over_time(asset_loads{code_type=~"success\|exception"}[5m]))` |
| 未恢复告警 | -- | -- |

- *[1]* **UV 查询选型**：筛选维度与自然窗口完全匹配时直接读取对应粒度的 UV 指标，跨窗口或包含明细筛选条件时查 `view` 并仅统计非空 `attributes.user.id`。
- *[2]* **异常会话归桶**：`sessions{code_type="exception"}` 计入会话首次异常发生的分钟，按页面或错误来源筛选时查 Error Span 取 `COUNT(DISTINCT attributes.session.id)`。
- *[3]* **指标替换**：移除「API 请求失败会话数」和「静态资源失败会话数」，改用「API 请求失败数」和「静态资源加载失败数」。按会话去重需直查 `span` 明细且缺少主流 Web RUM 概览先例；替换后直接复用 `api_requests`、`asset_loads` 指标，并与成功率成对展示、与请求分析及静态资源页口径一致。
- *[4]* **可判定加载**：`code_type` 为 `success` 或 `exception` 表示结果可判定，缺少状态码且无失败信号的跨域资源只计入加载次数。

#### 2）页面排行

| 列名 | 依赖数据 | 取值或计算规则 |
| --- | --- | --- |
| 页面路径 | `page_views` | `url_template` |
| PV | `page_views` | `sum by (url_template) (sum_over_time(page_views[5m]))` |
| LCP P75 | `view_lcp_seconds` | `histogram_quantile(0.75, sum by (le, url_template) (rate(view_lcp_seconds_bucket[5m])))` |
| JS 异常数 | `errors` | `sum by (url_template) (sum_over_time(errors[5m]))` |
| 请求失败数 | `api_requests` | `sum by (url_template) (sum_over_time(api_requests{code_type="exception"}[5m]))` |

#### 3）问题摘要

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 请求失败率 | `api_requests` | `sum(sum_over_time(api_requests{code_type="exception"}[5m])) / sum(sum_over_time(api_requests[5m]))` |
| 请求失败数 | `api_requests` | `sum(sum_over_time(api_requests{code_type="exception"}[5m]))` |
| 失败接口 Top 5 | `api_requests` | `topk(5, sum by (target_url_template) (sum_over_time(api_requests{code_type="exception"}[5m])) > 0)` |
| 异常 View 占比 *[1]* | [a] `views`<br />[b] `page_views` | `sum(sum_over_time(views{code_type="exception"}[5m])) / sum(sum_over_time(page_views[5m]))` |
| 异常次数 | `errors` | `sum(sum_over_time(errors[5m]))` |
| 异常摘要 Top 5 | `span` | `COUNT(*) WHERE attributes.span_type = 'error' GROUP BY attributes.error.message ORDER BY COUNT(*) DESC LIMIT 5` |

- *[1]* **异常 View 占比**：分子按首次异常分钟统计问题 View 数，若需严格限定本期开始的页面访问，查 `view` 取 `COUNT(*) FILTER (WHERE error_count > 0) / COUNT(*)`。

### b. 页面性能

#### 1）Web Vitals、指标趋势与页面性能统计列表

| 列名或展示项 | 依赖数据 | 取值或计算规则 |
| --- | --- | --- |
| 页面 URL *[1]* | `page_views` | `url_template` |
| PV *[1]* | `page_views` | `sum by (url_template) (sum_over_time(page_views[5m]))` |
| LCP *[1]* *[2]* | `view_lcp_seconds` | `histogram_quantile(0.75, sum by (le, url_template) (rate(view_lcp_seconds_bucket[5m])))` |
| INP *[1]* *[2]* | `view_inp_seconds` | `1000 * histogram_quantile(0.75, sum by (le, url_template) (rate(view_inp_seconds_bucket[5m])))` |
| CLS *[1]* *[2]* | `view_cls` | `histogram_quantile(0.75, sum by (le, url_template) (rate(view_cls_bucket[5m])))` |
| FCP *[1]* *[2]* | `view_fcp_seconds` | `histogram_quantile(0.75, sum by (le, url_template) (rate(view_fcp_seconds_bucket[5m])))` |
| TTFB *[1]* *[2]* | `view_ttfb_seconds` | `1000 * histogram_quantile(0.75, sum by (le, url_template) (rate(view_ttfb_seconds_bucket[5m])))` |
| 地区分组 | -- | -- |

- *[1]* **分组与分位数**：概览卡片只保留 `by (le)`，切换 `P95`、`P99` 时将分位参数改为 `0.95`、`0.99`，统计列表切换或组合维度时同步替换 `by` 标签。
- *[2]* **体验评级**：良好与待改进上限依次为 LCP `2.5 s` / `4 s`、INP `200 ms` / `500 ms`、CLS `0.1` / `0.25`、FCP `1.8 s` / `3 s`、TTFB `800 ms` / `1,800 ms`，超过待改进上限评为较差。

#### 2）页面加载时序（平均）

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 平均里程碑 / TTFB | `view_ttfb_seconds` | `1000 * sum(rate(view_ttfb_seconds_sum{loading_type="initial_load"}[5m])) / sum(rate(view_ttfb_seconds_count{loading_type="initial_load"}[5m]))` |
| 平均里程碑 / FCP | `view_fcp_seconds` | `1000 * sum(rate(view_fcp_seconds_sum{loading_type="initial_load"}[5m])) / sum(rate(view_fcp_seconds_count{loading_type="initial_load"}[5m]))` |
| 平均里程碑 / LCP | `view_lcp_seconds` | `1000 * sum(rate(view_lcp_seconds_sum{loading_type="initial_load"}[5m])) / sum(rate(view_lcp_seconds_count{loading_type="initial_load"}[5m]))` |
| 发起前等待 *[1]* | `span` | `AVG(t.domain_lookup_start - t.start_time)` |
| DNS 查询 *[1]* | `span` | `AVG(t.domain_lookup_end - t.domain_lookup_start)` |
| TCP 连接 *[1]* | `span` | `AVG(COALESCE(NULLIF(t.secure_connection_start, 0), t.connect_end) - t.connect_start)` |
| TLS 握手 *[1]* | `span` | `AVG(CASE WHEN t.secure_connection_start > 0 THEN t.connect_end - t.secure_connection_start ELSE 0 END)` |
| 等待首字节 *[1]* | `span` | `AVG(t.response_start - t.request_start)` |
| 内容传输 *[1]* | `span` | `AVG(t.response_end - t.response_start)` |
| DOM 解析 *[1]* | `span` | `AVG(attributes.view.dom_interactive - t.response_end)` |
| 资源加载 *[1]* | `span` | `AVG(attributes.view.load_event - attributes.view.dom_interactive)` |
| 页面趋于稳定 | -- | -- |

- *[1]* **阶段耗时**：`t` 指首次导航 View Span 的 `attributes.timing`，连接复用（`connect_start = connect_end`）时 TCP 与 TLS 计 `0 ms`，端点缺失或时间倒序的样本跳过。

#### 3）页面访问分析

各页签限定所选页面路径 `$page`。

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 维度分析 / View 数量 *[1]* | `page_views` | `sum by ($dim) (sum_over_time(page_views{url_template="$page"}[5m]))` |
| 维度分析 / View 占比 *[1]* | `page_views` | `sum by ($dim) (sum_over_time(page_views{url_template="$page"}[5m])) / scalar(sum(sum_over_time(page_views{url_template="$page"}[5m])))` |
| 维度分析 / LCP P75 *[1]* | `view_lcp_seconds` | `histogram_quantile(0.75, sum by (le, $dim) (rate(view_lcp_seconds_bucket{url_template="$page"}[5m])))` |
| 维度分析 / INP P75 *[1]* | `view_inp_seconds` | `1000 * histogram_quantile(0.75, sum by (le, $dim) (rate(view_inp_seconds_bucket{url_template="$page"}[5m])))` |
| 维度分析 / CLS P75 *[1]* | `view_cls` | `histogram_quantile(0.75, sum by (le, $dim) (rate(view_cls_bucket{url_template="$page"}[5m])))` |
| 维度分析 / FCP P75 *[1]* | `view_fcp_seconds` | `histogram_quantile(0.75, sum by (le, $dim) (rate(view_fcp_seconds_bucket{url_template="$page"}[5m])))` |
| 维度分析 / TTFB P75 *[1]* | `view_ttfb_seconds` | `1000 * histogram_quantile(0.75, sum by (le, $dim) (rate(view_ttfb_seconds_bucket{url_template="$page"}[5m])))` |
| 维度分析 / 地区 | -- | -- |
| View 列表 | `view` | `ORDER BY start_time DESC` |
| 资源分析 / 请求次数 *[2]* | [a] `api_requests`<br />[b] `asset_loads` | [a] `sum by (target_url_template, resource_type) (sum_over_time(api_requests{url_template="$page"}[5m]))`<br />[b] `sum by (target_url_template, resource_type) (sum_over_time(asset_loads{url_template="$page"}[5m]))` |
| 资源分析 / 状态次数 *[2]* | [a] `api_requests`<br />[b] `asset_loads` | [a] `sum by (target_url_template, resource_type, code) (sum_over_time(api_requests{url_template="$page"}[5m]))`<br />[b] `sum by (target_url_template, resource_type, code) (sum_over_time(asset_loads{url_template="$page"}[5m]))` |
| 资源分析 / 传输大小 P95 *[2]* | [a] `api_transfer_size_bytes`<br />[b] `asset_transfer_size_bytes` | [a] `histogram_quantile(0.95, sum by (le, target_url_template, resource_type) (rate(api_transfer_size_bytes_bucket{url_template="$page"}[5m])))`<br />[b] `histogram_quantile(0.95, sum by (le, target_url_template, resource_type) (rate(asset_transfer_size_bytes_bucket{url_template="$page"}[5m])))` |
| 资源分析 / 耗时 P95 *[2]* | [a] `api_request_duration_seconds`<br />[b] `asset_load_duration_seconds` | [a] `1000 * histogram_quantile(0.95, sum by (le, target_url_template, resource_type) (rate(api_request_duration_seconds_bucket{url_template="$page"}[5m])))`<br />[b] `1000 * histogram_quantile(0.95, sum by (le, target_url_template, resource_type) (rate(asset_load_duration_seconds_bucket{url_template="$page"}[5m])))` |
| 资源分析 / 发起方脚本文件 | -- | -- |
| JS 异常 / 异常次数 | `span` | `COUNT(*) WHERE attributes.span_type = 'error' GROUP BY attributes.error.message` |
| JS 异常 / 影响用户 | `span` | `COUNT(DISTINCT attributes.user.id) WHERE attributes.span_type = 'error' GROUP BY attributes.error.message` |
| 请求分析 / 失败次数 | `api_requests` | `sum by (target_url_template) (sum_over_time(api_requests{url_template="$page",code_type="exception"}[5m]))` |
| 请求分析 / 失败率 | `api_requests` | `sum(sum_over_time(api_requests{url_template="$page",code_type="exception"}[5m])) / sum(sum_over_time(api_requests{url_template="$page"}[5m]))` |
| 请求分析 / 影响用户 | `span` | `COUNT(DISTINCT attributes.user.id) WHERE (attributes.http.response.status_code BETWEEN 400 AND 599 OR status.code = 2) GROUP BY attributes.url.template` |

- *[1]* **维度卡片**：`$dim` 分别取 `user_agent_name`、`user_agent_version`、`user_agent_os_name`、`device_type`、`network_connection_type`（或 `network_effective_type`）和 `service_version`，点击维度值下钻至具体 View 时查 `view`。
- *[2]* **页面资源**：对比横条长度取当前行耗时 `P95` 除以同表最大值，需按完整资源地址区分同路径文件时改查关联的 Resource Span。

### c. 请求分析

#### 1）概览与请求趋势

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 请求总数 / 请求量 | `api_requests` | `sum(sum_over_time(api_requests[5m]))` |
| 成功率 | `api_requests` | `sum(sum_over_time(api_requests{code_type="success"}[5m])) / sum(sum_over_time(api_requests[5m]))` |
| 异常率 | `api_requests` | `sum(sum_over_time(api_requests{code_type="exception"}[5m])) / sum(sum_over_time(api_requests[5m]))` |
| 平均耗时 | `api_request_duration_seconds` | `1000 * sum(rate(api_request_duration_seconds_sum[5m])) / sum(rate(api_request_duration_seconds_count[5m]))` |
| 请求耗时 / 耗时分布 *[1]* | `api_request_duration_seconds` | `1000 * histogram_quantile(0.75, sum by (le) (rate(api_request_duration_seconds_bucket[5m])))` |

- *[1]* **耗时分位数**：概览卡片可选 `P75`、`P95`、`P99`，趋势图同时对比 `P50`、`P90`、`P95`、`P99`，单位为毫秒。

#### 2）请求列表

每行对应一个接口路径模板，耗时单位为毫秒。

| 列名 | 依赖数据 | 取值或计算规则 |
| --- | --- | --- |
| API *[1]* | `api_requests` | `target_url_template` |
| 请求数 *[2]* | `api_requests` | `sum by (target_url_template) (sum_over_time(api_requests[5m]))` |
| 成功率 *[2]* | `api_requests` | `sum by (target_url_template) (sum_over_time(api_requests{code_type="success"}[5m])) / sum by (target_url_template) (sum_over_time(api_requests[5m]))` |
| 平均耗时 | `api_request_duration_seconds` | `1000 * sum by (target_url_template) (rate(api_request_duration_seconds_sum[5m])) / sum by (target_url_template) (rate(api_request_duration_seconds_count[5m]))` |
| P95 耗时 | `api_request_duration_seconds` | `1000 * histogram_quantile(0.95, sum by (le, target_url_template) (rate(api_request_duration_seconds_bucket[5m])))` |
| P99 耗时 | `api_request_duration_seconds` | `1000 * histogram_quantile(0.99, sum by (le, target_url_template) (rate(api_request_duration_seconds_bucket[5m])))` |

- *[1]* **分组切换**：切换或组合浏览器、操作系统、设备类型、网络、应用版本、来源页面、请求方法、状态码维度时同步替换 `by` 标签，按用户 ID 或不同主机域名下钻时查 API Span，地区维度为 `--`。
- *[2]* **接口筛选**：「有失败的接口」保留 `code_type="exception"` 计数大于 `0` 的行，有请求而无成功样本时成功率显示 `0%`。

#### 3）请求详情

卡片、趋势与分布均限定当前接口 `$method` 与 `$path`。

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 请求次数 | `api_requests` | `sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path"}[5m]))` |
| 失败次数 | `api_requests` | `sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path",code_type="exception"}[5m]))` |
| 成功率 | `api_requests` | `sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path",code_type="success"}[5m])) / sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path"}[5m]))` |
| 异常率 | `api_requests` | `sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path",code_type="exception"}[5m])) / sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path"}[5m]))` |
| 平均耗时 | `api_request_duration_seconds` | `1000 * sum(rate(api_request_duration_seconds_sum{http_request_method="$method",target_url_template="$path"}[5m])) / sum(rate(api_request_duration_seconds_count{http_request_method="$method",target_url_template="$path"}[5m]))` |
| 失败影响用户数 | `span` | `COUNT(DISTINCT attributes.user.id) WHERE attributes.http.response.status_code BETWEEN 400 AND 599 OR status.code = 2` |
| 耗时分布 *[1]* | `api_request_duration_seconds` | `sum by (le) (increase(api_request_duration_seconds_bucket{http_request_method="$method",target_url_template="$path"}[5m]))` |
| 失败分布（指标维度） *[2]* | `api_requests` | `sum by ($dim) (sum_over_time(api_requests{http_request_method="$method",target_url_template="$path",code_type="exception"}[5m])) / scalar(sum(sum_over_time(api_requests{http_request_method="$method",target_url_template="$path",code_type="exception"}[5m])))` |
| 失败分布 / 用户 | `span` | `COUNT(*) / SUM(COUNT(*)) OVER () WHERE attributes.http.response.status_code BETWEEN 400 AND 599 OR status.code = 2 GROUP BY attributes.user.id` |
| 失败分布 / 地区 | -- | -- |
| 历史实例 | `span` | `ORDER BY start_time DESC` |

- *[1]* **耗时区间**：各分段样本数取相邻 `le` 累计桶增量之差，若自定义分段未对齐指标桶边界（如左闭右开 `100`、`300`、`500`、`1,000`、`2,000 ms`），改查 API Span 按耗时分桶。
- *[2]* **失败分布标签**：`$dim` 分别取来源页面 `url_template`、网络 `network_connection_type`（或 `network_effective_type`）、浏览器 `user_agent_name`、浏览器版本 `user_agent_name, user_agent_version`、操作系统 `user_agent_os_name`、设备类型 `device_type` 和状态码 `code`。

### d. JS 异常分析

#### 1）概览与异常趋势

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 异常总数 / JS 异常数 | `errors` | `sum(sum_over_time(errors[5m]))` |
| 异常页面数 *[1]* | `errors` | `count(sum by (url_template) (sum_over_time(errors{url_template!=""}[5m])) > 0)` |
| 影响用户 | `span` | `COUNT(DISTINCT attributes.user.id) WHERE attributes.span_type = 'error'` |
| 影响会话数 *[2]* | `sessions` | `sum(sum_over_time(sessions{code_type="exception"}[5m]))` |

- *[1]* **异常页面去重**：统计所选窗口内出现过异常的非空 `url_template` 个数。
- *[2]* **影响会话筛选**：默认按首次异常分钟统计问题会话数，按特定异常类型或消息筛选时改查匹配的 Error Span 取 `COUNT(DISTINCT attributes.session.id)`。

#### 2）错误聚合列表

列表限定 `attributes.span_type = 'error'` 的 Span，按 `attributes.error.message` 分组。

| 列名 | 依赖数据 | 取值或计算规则 |
| --- | --- | --- |
| 错误摘要 | `span` | `attributes.error.message` |
| 错误次数 | `span` | `COUNT(*)` |
| 影响用户 | `span` | `COUNT(DISTINCT attributes.user.id)` |
| ~~主要来源页~~ *[1]* | -- | -- |
| ~~范围内首次出现~~ *[1]* | -- | -- |
| ~~范围内最近出现~~ *[1]* | -- | -- |
| 状态 *[2]* | -- | -- |
| 操作 | -- | -- |

- *[1]* **列表裁剪**：建议移除主要来源页、范围内首次出现与最近出现三列，切换分组维度时沿用默认列表的统计列与操作。
- *[2]* **处置状态**：数据协议未定义异常处置状态，暂不支持按状态拆分同一错误摘要。

#### 3）异常详情

详情限定当前错误摘要的 Error Span。

| 功能路径 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 趋势 / 异常总数 *[1]* | `span` | `COUNT(*)` |
| 趋势 / 异常页面数 *[1]* | `span` | `COUNT(DISTINCT attributes.view.url_template)` |
| 趋势 / 影响用户 *[1]* | `span` | `COUNT(DISTINCT attributes.user.id)` |
| 趋势 / 影响会话数 *[1]* | `span` | `COUNT(DISTINCT attributes.session.id)` |
| 分布 / 异常分布 *[2]* | `span` | `COUNT(*) / SUM(COUNT(*)) OVER ()` |
| 分布 / 地区 | -- | -- |
| 异常实例 | `span` | `ORDER BY start_time DESC` |
| 调用栈 | `span` | `events[].attributes.exception.stacktrace` |

- *[1]* **趋势对齐**：详情趋势建议与外层四张概览卡片保持同名同序，在每个时间桶内独立重算。
- *[2]* **分布维度**：支持按来源页面（`attributes.view.url_template`）、网络（`attributes.network.connection.type`、`attributes.network.effective_type`）、浏览器（`resource.user_agent.name`）、浏览器版本（`resource.user_agent.version`）、操作系统（`resource.user_agent.os.name`）、设备类型（`resource.device.type`）和用户（`attributes.user.id`）分组，缺少用户身份的条数单独提示。

### e. 静态资源

#### 1）概览与资源加载趋势

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 资源加载次数 / 静态资源加载数 | `asset_loads` | `sum(sum_over_time(asset_loads[5m]))` |
| 资源加载失败数 | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception"}[5m]))` |
| 资源加载失败率 *[1]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception"}[5m])) / sum(sum_over_time(asset_loads{code_type=~"success\|exception"}[5m]))` |
| 失败影响 View 数 *[2]* | `span` | `COUNT(DISTINCT (attributes.session.id, attributes.view.id)) WHERE attributes.http.response.status_code BETWEEN 400 AND 599 OR status.code = 2` |
| 静态资源耗时（平均值） | `asset_load_duration_seconds` | `1000 * sum(rate(asset_load_duration_seconds_sum[5m])) / sum(rate(asset_load_duration_seconds_count[5m]))` |
| 资源加载耗时（分位数） *[3]* | `asset_load_duration_seconds` | `1000 * histogram_quantile(0.75, sum by (le) (rate(asset_load_duration_seconds_bucket[5m])))` |
| JS 加载错误 *[4]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception",target_url_template=~"(?i).*[.]m?js"}[5m]))` |
| CSS 加载错误 *[4]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception",target_url_template=~"(?i).*[.]css"}[5m]))` |
| 图片加载错误 *[4]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception",target_url_template=~"(?i).*[.](png\|jpe?g\|gif\|svg\|webp\|avif\|ico)"}[5m]))` |
| 音视频加载错误 *[4]* | `asset_loads` | `sum(sum_over_time(asset_loads{code_type="exception",target_url_template=~"(?i).*[.](mp3\|mp4\|webm\|ogg)"}[5m]))` |

- *[1]* **可判定分母**：仅统计 `code_type` 为 `success` 或 `exception` 的加载，缺少状态码且无失败信号的跨域资源只计入加载次数。
- *[2]* **失败影响 View**：在归类为静态资源的失败 Resource Span 中按会话 ID 与 View ID 组合去重。
- *[3]* **耗时分位数**：概览卡片与趋势支持 `P75`、`P95`、`P99`，切换时替换 `histogram_quantile` 的分位参数，单位为毫秒。
- *[4]* **文件类别**：按 `target_url_template` 的文件扩展名匹配，路径模板省略扩展名或需结合元素类型补判时改查静态资源 Resource Span。

#### 2）资源列表

每行对应一个静态资源路径模板，地址旁展示 `resource_type` 标签，耗时单位为毫秒，大小单位为字节。

| 列名 | 依赖数据 | 取值或计算规则 |
| --- | --- | --- |
| 资源地址 *[1]* | `asset_loads` | `target_url_template` |
| 加载次数 | `asset_loads` | `sum by (target_url_template) (sum_over_time(asset_loads[5m]))` |
| 加载成功率 *[2]* | `asset_loads` | `sum by (target_url_template) (sum_over_time(asset_loads{code_type="success"}[5m])) / sum by (target_url_template) (sum_over_time(asset_loads{code_type=~"success\|exception"}[5m]))` |
| 平均加载耗时 | `asset_load_duration_seconds` | `1000 * sum by (target_url_template) (rate(asset_load_duration_seconds_sum[5m])) / sum by (target_url_template) (rate(asset_load_duration_seconds_count[5m]))` |
| P95 加载耗时 *[3]* | `asset_load_duration_seconds` | `1000 * histogram_quantile(0.95, sum by (le, target_url_template) (rate(asset_load_duration_seconds_bucket[5m])))` |
| 平均传输大小 *[4]* | `asset_transfer_size_bytes` | `sum by (target_url_template) (rate(asset_transfer_size_bytes_sum[5m])) / sum by (target_url_template) (rate(asset_transfer_size_bytes_count[5m]))` |

- *[1]* **资源标识**：同一路径来自不同域名或路径模板合并多个文件时，改查静态资源 Resource Span 按 `ORIGIN(attributes.url.full) + PATH(attributes.url.full)` 分组。
- *[2]* **成功率下钻**：分母取结果可判定的加载次数，下钻按 `code` 展开各状态码次数，未知结果次数等于加载次数减去可判定次数。
- *[3]* **耗时下钻**：单资源详情展示 `P99` 加载耗时、慢加载实例及 `attributes.resource` 下的 `dns.duration`、`connect.duration`、`first_byte.duration`、`download.duration` 阶段耗时。
- *[4]* **大小下钻**：仅对上报 `attributes.resource.transfer_size` 的样本（含 `0`）求平均，下钻可读取 `increase(asset_transfer_size_bytes_sum[5m])` 查看总传输量及 `P95`、`P99` 传输大小。

### f. 白屏分析

| 展示项 | 依赖数据 | 计算规则 |
| --- | --- | --- |
| 白屏次数 *[1]* | `errors` | `sum(sum_over_time(errors{error_source="blank_screen"}[5m]))` |
| 根元素缺失次数 | `span` | `COUNT(*) WHERE attributes.span_type = 'error' AND attributes.blank_screen.reason = 'missing_root'` |
| 视口空白次数 | `span` | `COUNT(*) WHERE attributes.span_type = 'error' AND attributes.blank_screen.reason = 'empty_viewport'` |
| 受影响 View 数 *[1]* | `span` | `COUNT(DISTINCT (attributes.session.id, attributes.view.id)) WHERE attributes.span_type = 'error' AND attributes.error.source = 'blank_screen'` |
| 白屏 View 占比 *[2]* | [a] `span`<br />[b] `page_views` | [a] `COUNT(DISTINCT (attributes.session.id, attributes.view.id)) WHERE attributes.span_type = 'error' AND attributes.error.source = 'blank_screen'`<br />[b] `sum(sum_over_time(page_views[5m]))` |
| 记录 / 检测原因 | `span` | `attributes.blank_screen.reason` |
| 记录 / 空白点数量 | `span` | `attributes.blank_screen.empty_sample_count` |
| 记录 / 空白点占比 | `span` | `attributes.blank_screen.empty_ratio` |

- *[1]* **分组与归桶**：白屏页面列表支持按页面路径或浏览器分组，`errors` 按白屏上报分钟归桶，需按所属 View 开始时间归桶时关联 `view` 与白屏 Error Span。
- *[2]* **白屏 View 占比**：取受影响 View 数（`[a]`）除以同筛选维度下的 PV（`[b]`）。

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

### d. 资源分析

#### 1）资源总览

| [Datadog · Resources 大盘：请求量、体积与耗时](https://docs.datadoghq.com/real_user_monitoring/platform/dashboards/performance/) | [火山引擎 · 静态资源趋势：加载数与慢加载率](https://docs.volcengine.com/docs/apmplus/resources-monitor?lang=zh) | [腾讯云 · Web 客户端总览：静态资源失败与耗时](https://cloud.tencent.com/document/product/248/139600) |
| --- | --- | --- |
| [![Datadog · Resources 大盘：请求量、体积与耗时](images/analytics-protocol/datadog-resource.png)](images/analytics-protocol/datadog-resource.png) | [![火山引擎 · 静态资源趋势：加载数与慢加载率](images/scenes/volc-static-resource-trend.webp)](images/scenes/volc-static-resource-trend.webp) | [![腾讯云 · Web 客户端总览：静态资源失败与耗时](images/scenes/tencent-web-static-resource-trend.webp)](images/scenes/tencent-web-static-resource-trend.webp) |

Datadog 在 Resources 大盘内单列 XHR 和 Fetch。火山引擎的 WebPro 静态资源页展示慢加载次数、慢加载率和影响用户数。腾讯云 Web 客户端总览分别展示 API 请求和静态资源的失败、耗时趋势，静态资源页还可按页面查看平均耗时。[腾讯云静态资源说明](https://intl.cloud.tencent.com/zh/document/product/248/65728)

#### 2）资源列表与加载明细

| [火山引擎 · 静态资源列表与单资源耗时](https://docs.volcengine.com/docs/apmplus/resources-monitor?lang=zh) | [阿里云 ARMS · 慢会话的页面资源加载瀑布图](https://help.aliyun.com/zh/arms/browser-monitoring/use-cases/diagnose-slow-page-loading) | [Dynatrace Classic · 单次页面加载瀑布图](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/waterfall-analysis) |
| --- | --- | --- |
| [![火山引擎 · 静态资源列表与单资源耗时](images/scenes/volc-static-resource-list.webp)](images/scenes/volc-static-resource-list.webp) | [![阿里云 ARMS · 慢会话的页面资源加载瀑布图](images/scenes/arms-resource-loading-waterfall.webp)](images/scenes/arms-resource-loading-waterfall.webp) | [![Dynatrace Classic · 单次页面加载瀑布图](images/scenes/dynatrace-page-load-waterfall.webp)](images/scenes/dynatrace-page-load-waterfall.webp) |

火山引擎从资源列表选中一个 URL，即可查看该资源的耗时分布和各加载阶段。阿里云 ARMS 的「资源加载」覆盖 API 请求和 CDN 静态资源，可从资源名称进入单次加载记录，查看 DNS、连接和传输耗时。图中展示的是 ARMS 前端监控的慢会话视图。[ARMS Web 与 H5 资源加载](https://help.aliyun.com/zh/arms/user-experience-monitoring/view-monitoring-dashboard/)

Dynatrace Classic 把同一次页面加载拆成文档请求、XHR 请求和资源三个区。Fetch 归入 XHR 请求区，资源区可按图片、脚本等类型查看加载时序。[Dynatrace 瀑布图分区](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/waterfall-analysis)

### e. JS 异常分析

#### 统计值与异常趋势

| [蓝鲸 · JS 异常分析 / 异常总数、异常页面数、影响用户数、影响会话数](images/scenes/bk-js-kpi.webp)                                  | [Datadog · 单条 Issue 的影响用户与会话](https://docs.datadoghq.com/error_tracking/explorer/)                                 | [火山引擎 · 各页面的 JS 错误次数与影响用户数](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh)    |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| [![蓝鲸 · JS 异常分析 / 异常总数、异常页面数、影响用户数、影响会话数](images/scenes/bk-js-kpi.webp)](images/scenes/bk-js-kpi.webp) | [![Datadog · 单条 Issue 的影响用户与会话](images/scenes/datadog-error-impact.webp)](images/scenes/datadog-error-impact.webp) | [![火山引擎 · 各页面的 JS 错误次数与影响用户数](images/scenes/volc-js-pages.webp)](images/scenes/volc-js-pages.webp) |
| [蓝鲸 · JS 异常分析 / 异常趋势](images/scenes/bk-js-trend.webp)                                                  | [火山引擎 · JS 错误数、影响用户数与错误趋势](https://docs.volcengine.com/docs/apmplus/new-h5-monitoring?lang=zh)                     | [腾讯云 · JS 错误次数与错误率的当日、前日对比](https://cloud.tencent.com/document/product/248/139600)                 |
| [![蓝鲸 · JS 异常分析 / 异常趋势](images/scenes/bk-js-trend.webp)](images/scenes/bk-js-trend.webp)               | [![火山引擎 · JS 错误数、影响用户数与错误趋势](images/scenes/volc-js-trend.webp)](images/scenes/volc-js-trend.webp)                  | [![腾讯云 · JS 错误次数与错误率的当日、前日对比](images/scenes/tencent-js.webp)](images/scenes/tencent-js.webp)       |

#### 错误聚合与单条错误详情

| [蓝鲸 · JS 异常分析 / 错误聚合列表](images/scenes/bk-js-group.webp) | [Dynatrace Classic · 错误列表与趋势](https://docs.dynatrace.com/docs/observe/digital-experience/web-applications/analyze-and-use/multi-dimensional-analysis) | [火山引擎 · 按错误聚合次数、影响用户和处理状态](https://www.volcengine.com/docs/6431/102455) |
| --- | --- | --- |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表](images/scenes/bk-js-group.webp)](images/scenes/bk-js-group.webp) | [![Dynatrace Classic · 错误列表与趋势](images/analytics-protocol/dynatrace-errors.png)](images/analytics-protocol/dynatrace-errors.png) | [![火山引擎 · 按错误聚合次数、影响用户和处理状态](images/scenes/volc-js-issue-list.webp)](images/scenes/volc-js-issue-list.webp) |
| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 趋势 / 异常详情趋势](images/scenes/bk-error-only-detail.webp) | [Datadog · 单个 JS 错误的发生趋势与影响会话](https://docs.datadoghq.com/error_tracking/frontend/) |  |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 趋势 / 异常详情趋势](images/scenes/bk-error-only-detail.webp)](images/scenes/bk-error-only-detail.webp) | [![Datadog · 单个 JS 错误的发生趋势与影响会话](images/scenes/datadog-js-issue.webp)](images/scenes/datadog-js-issue.webp) |  |

#### 错误分组与来源分布

| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 浏览器](images/scenes/bk-error-group-by.webp) | [Datadog · 按浏览器筛选 JS 错误](https://docs.datadoghq.com/error_tracking/frontend/) |  |
| --- | --- | --- |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 浏览器](images/scenes/bk-error-group-by.webp)](images/scenes/bk-error-group-by.webp) | [![Datadog · 按浏览器筛选 JS 错误](images/scenes/datadog-js-issue.webp)](images/scenes/datadog-js-issue.webp) |  |
| [蓝鲸 · JS 异常分析 / 错误聚合列表 / 分布 / 异常分布](images/scenes/bk-error-only-dist.webp) | [腾讯云 · 单个问题的系统、地域和浏览器分布](https://cloud.tencent.com/document/product/248/141655) | [Datadog · 查看异常集中的国家与浏览器](https://docs.datadoghq.com/real_user_monitoring/explorer/watchdog_insights/) |
| [![蓝鲸 · JS 异常分析 / 错误聚合列表 / 分布 / 异常分布](images/scenes/bk-error-only-dist.webp)](images/scenes/bk-error-only-dist.webp) | [![腾讯云 · 单个问题的系统、地域和浏览器分布](images/scenes/tencent-issue-breakdown.webp)](images/scenes/tencent-issue-breakdown.webp) | [![Datadog · 查看异常集中的国家与浏览器](images/scenes/datadog-browser-error-breakdown.webp)](images/scenes/datadog-browser-error-breakdown.webp) |

### f. 用户分析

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

访问频次、周期流转和首日回访见[建议移除的功能](#i-建议移除的功能)。

### g. 页面分析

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

### h. 维度分析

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

### i. 建议移除的功能

| 功能路径 | 示例 | 移除原因 |
| --- | --- | --- |
| 用户分析 / 访问用户趋势 / 每日数据 / 首次访问用户 | [![用户分析 / 访问用户趋势 / 每日数据 / 首次访问用户](images/scenes/bk-user-daily.webp)](images/scenes/bk-user-daily.webp) | 1 家 · [Dynatrace](https://docs.dynatrace.com/docs/observe/digital-experience-classic/rum-classic/web-applications/analyze-and-use/user-behavior-analysis)<br>[![Dynatrace 新访客和回访客趋势](images/analytics-protocol/dynatrace-new-returning-users.png)](images/analytics-protocol/dynatrace-new-returning-users.png) |
| 用户分析 / 访问用户趋势 / 每日数据 / 多日访问用户数 | [![用户分析 / 访问用户趋势 / 每日数据 / 多日访问用户数](images/scenes/bk-user-daily.webp)](images/scenes/bk-user-daily.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 访问天数 | [![用户分析 / 用户分群与对比 / 访问天数](images/scenes/bk-group-frequency.webp)](images/scenes/bk-group-frequency.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 访问间隔 | [![用户分析 / 用户分群与对比 / 访问间隔](images/scenes/bk-group-interval.webp)](images/scenes/bk-group-interval.webp) | 未查到 |
| 用户分析 / 周期流转 | [![用户分析 / 周期流转](images/scenes/bk-cycle.webp)](images/scenes/bk-cycle.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 体验分群 | [![用户分析 / 用户分群与对比 / 体验分群](images/scenes/bk-group-experience.webp)](images/scenes/bk-group-experience.webp) | 未查到 |
| 用户分析 / 用户分群与对比 / 首日体验与回访 | [![用户分析 / 用户分群与对比 / 首日体验与回访](images/scenes/bk-group-retention.webp)](images/scenes/bk-group-retention.webp) | 未查到 |
| JS 异常分析 / 错误聚合列表 / 异常详情 / 错误信息与实例 | [![错误信息与实例](images/scenes/bk-error-sample.webp)](images/scenes/bk-error-sample.webp) | 聚合详情展示整组错误，单次异常的上下文和堆栈建议通过「查看会话中的异常」查看。 |
