---
title: RUM Span 详情的基础信息设计
tags: [rum, span, web-sdk, product-research]
description: 按 Web SDK 0.1.6 和线上样本定义九类 Span 的首屏字段、统计口径和下钻入口。
created: 2026-12-04
updated: 2026-12-04
---

# RUM Span 详情的基础信息设计

## 0x01 公共字段

| 展示项 | 字段全名 | 取值规则 |
| ----- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 类型 | `attributes.span_type` | 使用 [Web SDK 0.1.6 字段字典](https://unpkg.com/@blueking/rum-web@0.1.6/skills/bk-rum-web/references/telemetry-reference.md)中的类型枚举。 |
| 应用 | `app_name` | 显示所属应用。 |
| 页面 | `attributes.view.url_template` | 显示页面路径模板。 |
| 会话 ID | `attributes.session.id` | 可复制完整 ID。 |
| 页面 ID | `attributes.view.id` | 可复制完整 ID。 |
| 用户 | `attributes.user.id` | 显示当前记录关联的用户。 |
| 终端（浏览器） | `resource.user_agent.name` | 第一行显示「浏览器 版本 · 操作系统」，如 `Chrome 157.0.8103.40 · macOS`。 |
| 终端（浏览器版本） | `resource.user_agent.version` | 接在浏览器名称后，用空格分隔。 |
| 终端（操作系统） | `resource.user_agent.os.name` | 接在浏览器版本后，用 ` · ` 分隔。 |
| 终端（网络连接类型） | `attributes.network.connection.type` | 第二行显示「连接类型 / 有效网络类型」，连接类型缺失时显示 `--`，如 `-- / 4g`。 |
| 终端（有效网络类型） | `attributes.network.effective_type` | 显示浏览器估算的网络类型，如 `4g`。 |
| 环境 | `resource.deployment.environment.name` | 显示部署环境。 |
| 服务版本 | `resource.service.version` | 与环境同栏，如 `1.1.8`。 |
| 开始时间 | `start_time` | 按展示时区格式化微秒时间戳。 |
| 结束时间 | `end_time` | 按展示时区格式化微秒时间戳。 |
| 耗时 | `elapsed_time` | 单位 μs，除以 1,000 换算为 ms。 |

## 0x02 Action

| 展示项      | 字段全名                                 | 取值规则                                                                   |
| -------- | ------------------------------------ | ---------------------------------------------------------------------- |
| 操作类型 | `attributes.action.type` | 显示上报值，如 `click`。 |
| 操作 ID    | `attributes.action.id`               | 统计同一业务、应用、会话和页面内的子记录，须在操作结束前后各一天内，且 `attributes.action.ids` 包含当前操作 ID。 |
| 操作元素 | `attributes.action.target.name` | 自动点击时显示目标元素名称，如「查看详情」。 |
| 操作元素标签 | `attributes.action.target.tag` | 仅自动点击展示。 |
| 操作元素选择器 | `attributes.action.target.selector` | [a] 沿用列表的 `<分段>` 样式，超出宽度的部分折叠为 `+N`。<br />[b] 悬停查看完整选择器和 DOM 层级，支持复制完整选择器。 |
| 异常点击类型   | `attributes.action.frustration.type` | 有异常点击信号时显示对应枚举。                                                        |
| 操作观察结束原因 | `attributes.action.end_reason`       | 仅自动点击且值为 `activity_end` 时，顶部耗时可解释为页面稳定耗时。                              |

| 关联信息  | `cal_type` | `field`                | 其他参数                                       |
| ----- | ---------- | ---------------------- | ------------------------------------------ |
| 资源数（`resource`） | `count` | `attributes.span_type` | `time_shifts=["0s"]`<br />`group_by=["attributes.span_type"]` |
| 异常数（`error`） | `count` | `attributes.span_type` | `time_shifts=["0s"]`<br />`group_by=["attributes.span_type"]` |
| 长任务数量（`long_task`） | `count` | `attributes.span_type` | `time_shifts=["0s"]`<br />`group_by=["attributes.span_type"]` |

资源数包括与本次操作关联的 Fetch、XHR 请求和脚本、图片等静态资源加载。

```json
{
  "bk_biz_id": 2,
  "app_name": "rum-demo",
  "mode": "span",
  "group_name": "origin",
  "cal_type": "count",
  "field": "attributes.span_type",
  "start_time": 1788365165,
  "end_time": 1788537965,
  "baseline": "0s",
  "time_shifts": ["0s"],
  "filters": [
    {"key": "attributes.action.ids", "operator": "equal", "value": ["action-001"]},
    {"key": "attributes.session.id", "operator": "equal", "value": ["session-001"]},
    {"key": "attributes.view.id", "operator": "equal", "value": ["view-001"]},
    {"key": "attributes.span_type", "operator": "equal", "value": ["resource", "error", "long_task"]}
  ],
  "group_by": ["attributes.span_type"]
}
```

| 新版详情 | 期望详情 |
| --- | --- |
| [![操作名称、标签和关联计数](images/current-action.png)](images/current-action.png) | [![操作类型 click、操作元素名称、分段选择器与关联计数](images/proposal-action.png)](images/proposal-action.png) |

## 0x03 Error

### a. 徽章

| 展示项 | 字段全名 | 取值规则 |
| --- | --- | --- |
| 异常类型 | `events.attributes.exception.type` | 在标题旁显示主异常事件的类型，如 `TypeError`。 |

### b. 异常信息

| 展示项      | 字段全名                                                                                                            | 取值规则                                                                |
| -------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 错误位置     | [a] 文件 `attributes.code.filepath`<br />[b] 行 `attributes.code.lineno`<br />[c] 列 `attributes.code.column` | 沿用列表拼接规则，用 `:` 连接已有的文件、行、列，如 `app.js:1:37104`。                      |
| 错误来源     | `attributes.error.source`                                                                                     | 使用列表枚举，如 `window.error` 显示「未捕获的 JS 异常」。                             |
| 完整 URL   | `attributes.url.full`                                                                                         | `attributes.error.source`=`resource` 时展示。 |
| CSP 有效指令 | `attributes.csp.effective_directive`                                                                          | 显示触发违规的 CSP 指令，如 `script-src`。                                      |
| CSP 违规目标 | `attributes.csp.blocked_uri`                                                                                  | 显示受限制的 URI。                                                         |
| CSP 处置方式 | `attributes.csp.disposition`                                                                                  | 区分仅报告与实际拦截。                                                         |
| 白屏原因     | `attributes.blank_screen.reason`                                                                              | 显示白屏检测原因，如 `empty_viewport`。                                        |
| 白屏空白点数   | `attributes.blank_screen.empty_sample_count`                                                                  | 作为「空白点数 / 有效采样点数」的分子。                                               |
| 白屏有效采样点数 | `attributes.blank_screen.valid_sample_count`                                                                  | 作为采样点数的分母。                                                          |
| 白屏 ID    | `attributes.blank_screen.id`                                                                                  | 用于关联恢复记录。                                                           |

### c. 影响范围

建议把来源相同、下表字段也相同的错误算在一起，统计发生了多少次、影响了多少用户和会话。异常消息和类型取自本次错误的主异常。

| 错误来源                                                         | 匹配字段                                                                                                                                           |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `window.error`                                               | [a] `attributes.code.filepath`<br />[b] `attributes.code.lineno`<br />[c] `attributes.code.column`<br />[d] `events.attributes.exception.type` |
| `resource`                                                   | `attributes.url.full`                                                                                                                          |
| `csp`                                                        | [a] `attributes.csp.effective_directive`<br />[b] `attributes.csp.disposition`<br />[c] `attributes.csp.blocked_uri`                           |
| `blank_screen`（白屏） | [a] `attributes.view.url_template`<br />[b] `attributes.blank_screen.reason`                                                                   |
| `custom`                                                     | [a] `events.attributes.exception.message`<br />[b] `events.attributes.exception.type`                                                          |
| `unhandledrejection`、`console`                               | [a] `events.attributes.exception.message`<br />[b] `events.attributes.exception.type`                                                          |

| 关联信息    | `cal_type` | `field`                 | 其他参数                                                               |
| ------- | ---------- | ----------------------- | ------------------------------------------------------------------ |
| 影响用户数   | `distinct` | `attributes.user.id`    | `time_shifts=["0s", "{end_time-start_time}s"]`                     |
| 发生次数    | `count`    | `attributes.span_type`  | `time_shifts=["0s"]`                                               |
| 影响会话数   | `distinct` | `attributes.session.id` | `time_shifts=["0s"]`                                               |
| 24 小时趋势 | `count`    | `attributes.span_type`  | `time_shifts=["0s"]`<br />`group_by=["time"]`<br />`interval=3600` |

`window.error` 影响用户数示例

```json
{
  "bk_biz_id": 2,
  "app_name": "rum-demo",
  "mode": "span",
  "group_name": "origin",
  "cal_type": "distinct",
  "field": "attributes.user.id",
  "start_time": 1788365226,
  "end_time": 1788538026,
  "baseline": "0s",
  "time_shifts": ["0s", "172800s"],
  "filters": [
    {"key": "attributes.span_type", "operator": "equal", "value": ["error"]},
    {"key": "attributes.error.source", "operator": "equal", "value": ["window.error"]},
    {"key": "attributes.code.filepath", "operator": "equal", "value": ["https://example.com/static/js/app.js"]},
    {"key": "attributes.code.lineno", "operator": "equal", "value": ["9"]},
    {"key": "attributes.code.column", "operator": "equal", "value": ["654249"]},
    {"key": "events.attributes.exception.type", "operator": "equal", "value": ["TypeError"]}
  ],
  "group_by": []
}
```

- *[1] 发生次数、影响用户数和影响会话数的查询时间范围：`[当前 Error Span 的 end_time - 1d, 当前 Error Span 的 end_time + 1d]`；Span 的 `end_time` 需先从微秒换算为秒。*
- *[2] 影响用户数与前一个同长度窗口比较；本例窗口长度为 `172800` 秒，因此比较偏移为 `172800s`。*
- *[3] 24 小时趋势按小时统计当前 Error 结束前 24 小时内同一错误的发生次数。*

| 新版详情                                                                                                     | 期望详情                                                                                                     |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [![正文中的发布版本和展开的调用栈](images/current-error.png)](images/current-error.png) | [![Error 期望详情：错误位置、完整 URL、CSP、白屏字段、影响统计与 24 小时趋势](images/proposal-error.png)](images/proposal-error.png) |

## 0x04 Resource

### a. 徽章

| 展示项      | 字段全名                                    | 取值规则                                                |
| -------- | --------------------------------------- | --------------------------------------------------- |
| 资源类型   | `attributes.resource.type`              | 区分 Fetch、XHR 与静态资源。                                 |
| 请求方法     | `attributes.http.request.method`        | 在标题旁展示已采到的方法。                                       |
| HTTP 状态码 | `attributes.http.response.status_code`  | 仅展示大于 0 的有效状态码。                                     |
| 耗时 | `elapsed_time` | 展示当前 Resource Span 的耗时，如 `39 ms`。 |

### b. 资源信息

| 展示项    | 字段全名                                    | 取值规则                                                |
| ------ | --------------------------------------- | --------------------------------------------------- |
| 完整 URL | `attributes.url.full`                   | 可复制完整脱敏 URL。                                        |
| 资源路径   | `attributes.url.template`               | 显示资源路径模板。                                           |
| 服务器地址  | `attributes.server.address`             | 静态资源缺失时可从 `attributes.url.full` 解析主机名，此时标作「URL 域名」。 |
| 资源发起方式 | `attributes.resource.initiator_type`    | 如 `fetch`。                                          |
| 资源获取方式 | `attributes.resource.delivery_type` | 显示 SDK 上报值，如 `service_worker`。 |
| 资源协议   | `attributes.resource.protocol`          | 如 `h2`。                                             |
| 传输大小   | `attributes.resource.transfer_size`     | 响应头和传输正文的总字节数，跨域时大小可能不可见，0 字节不足以判定缓存命中。             |
| 压缩后大小  | `attributes.resource.encoded_body_size` | 字节，指编码后的正文。                                         |
| 资源大小   | `attributes.resource.size`              | 字节，指解码后的正文。                                         |

| 新版详情                                                                                                                                      | 期望详情                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [![资源请求地址与基础信息](images/current-resource.png)](images/current-resource.png) | [![耗时徽章、分组请求时序与资源获取方式](images/proposal-resource.png)](images/proposal-resource.png) *[1]* |

- *[1] 「请求时序」和「页面加载时序」上下排列，中间的留白容易让人以为是两张图。建议每张瀑布图只保留一个标题：Resource 用「请求时序」，View 用「页面加载时序」，并收紧标题与图表之间的间距。*

## 0x05 View

### a. 访问概况

| 展示项  | 计算规则                                                                                                                                                                                                                                                                                               |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 停留时长 | **从页面打开算起，包含后台时间。**<br>同一应用、`attributes.session.id`、`attributes.view.id` 下，时长（ms）= 所取快照的 `start_time`（μs）÷ 1,000 − `attributes.view.started_at`（ms）。<br>[a] 已收到 `end`：取结束快照，显示最终值，如「2.83 min」。<br>[b] 未收到 `end`：取 `start_time` 最大的快照计算时长，随新快照更新。<br>[c] 缺少起点或结果为负时显示「—」，结果为零时显示「0 ms」。 |
| 停留状态 | **按本次访问的 `attributes.view.phase` 显示。**<br>[a] 已收到 `end`：显示灰色「已离开」，迟到的 `start` 或 `update` 不改变状态。<br>[b] 仅收到 `start` 或 `update`：显示绿色「活跃」，悬停显示「截至 HH:mm:ss 的上报状态」，时间取最新快照的 `start_time`。                                                                                                              |

| 新版详情                                                                         | 期望详情                                                                                                 |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [![页面访问、访问概况与 Web Vitals](images/current-view.png)](images/current-view.png) | [![完整 URL、页面加载类型、带停留状态的访问概况、Web Vitals 和页面加载时序](images/proposal-view.png)](images/proposal-view.png) |

## 0x06 Vital

| 新版详情 | 期望详情 |
| --- | --- |
| [![LCP 数值与评级条](images/current-vital.png)](images/current-vital.png) | [![最大内容绘制文字下方增加虚线](images/proposal-vital.png)](images/proposal-vital.png) |

## 0x07 Long Task

| 展示项     | 字段全名                                                      | 取值规则                                             |
| ------- | --------------------------------------------------------- | ------------------------------------------------ |
| 主线程阻塞耗时 | `attributes.long_task.blocking_duration`                  | 浏览器报告的 ms 值，实测 0 ms 时保留。                         |
| 关联操作    | `attributes.action.ids`                                   | 按 ID 跳转至对应的操作详情。 *[1]*                           |
| 脚本线索    | `events.attributes.long_task.script.source_url`           | 取 `events.name` 为 `long_task.script` 的事件，每个事件一行。 |
| 脚本触发来源  | `events.attributes.long_task.script.invoker`              | 显示脚本的触发入口。                                       |
| 源码字符位置  | `events.attributes.long_task.script.source_char_position` | 显示源码中的字符位置。                                      |
| 脚本耗时    | `events.attributes.long_task.script.duration`             | 单位 ms，按耗时降序排列。                                   |
| 容器类型    | `events.attributes.long_task.attribution.container_type`  | 取 `events.name` 为 `long_task.attribution` 的事件。   |
| 容器名称    | `events.attributes.long_task.attribution.container_name`  | 显示归因容器的名称。                                       |
| 容器来源    | `events.attributes.long_task.attribution.container_src`   | 显示归因容器的来源地址。                                     |

| 新版详情 | 期望详情 |
| --- | --- |
| [![帧耗时、阻塞时长及脚本表](images/current-longtask.png)](images/current-longtask.png) | [![主线程阻塞耗时和按字段配置命名的脚本表](images/proposal-longtask.png)](images/proposal-longtask.png) |

- *[1] 同一个 Long Task 可能关联多个操作，设计稿需补充多个操作的展示和选择样式。*

## 0x08 WebSocket

### a. 徽章

| 展示项  | 字段全名                         | 取值规则                                                                |
| ---- | ---------------------------- | ------------------------------------------------------------------- |
| 连接阶段 | `attributes.websocket.phase` | `connect`（发起连接）<br>`open`（连接成功）<br>`error`（发生错误）<br>`close`（连接关闭） |

### b. 连接信息

| 展示项 | 字段全名 | 取值规则 |
| --- | --- | --- |
| 完整 URL | `attributes.url.full` | 展示 SDK 脱敏后的连接地址，支持复制。 |
| 连接 ID | `attributes.websocket.connection.id` | 可复制。<br>点击「查看连接记录」跳转到当前应用的 Span 列表，按此连接 ID 筛选。 |

### c. 阶段详情

| 展示项    | 字段全名                                   | 展示条件        | 取值规则                                     |
| ------ | -------------------------------------- | ----------- | ---------------------------------------- |
| 出错阶段   | `attributes.websocket.error.phase`     | `error`     | `connect` 显示「建立连接时」，`runtime` 显示「连接建立后」。 |
| 关闭码    | `attributes.websocket.close.code`      | `close`     | 显示浏览器返回的关闭码，如 `1000`。                    |
| 正常关闭握手 | `attributes.websocket.close.was_clean` | `close`     | `true` 显示「是」，`false` 显示「否」。              |
| 关闭原因   | `attributes.websocket.close.reason`    | `close` | 显示上报原文，长文本可展开。                           |

| 新版详情 | 期望详情 |
| --- | --- |
| 暂无详情截图。 | [![WebSocket 关闭示例：连接阶段徽章、完整 URL、连接 ID 和关闭信息](images/proposal-websocket.png)](images/proposal-websocket.png) |

## 0x09 Custom

仅展示 Span、Attributes、Resource 三个区块。

## 0x10 Session

### a. 访问概况

| 展示项       | 取值规则                                                                                                                                                                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 停留时长      | 同一应用、同一 `attributes.session.id` 内，从 `attributes.session.phase` 为 `start` 或 `rotate` 的最早 `start_time` 起算。<br>[a] 收到 `end`：取结束记录的 `end_time`，显示最终时长，如 `12.63 min`。<br>[b] 未收到 `end`：算到本会话已上报记录中最大的 `end_time`，随新记录更新。<br>[c] 时间差由 μs 换算为 ms，缺少起点或结果为负时显示「—」。 |
| 停留状态      | 与 View 一样，标签放在停留时长卡片内，取会话时间轴的 `status`。<br>[a] `active`：绿色「活跃」。<br>[b] `ended`：灰色「已结束」。<br>[c] `expired`：灰色「已过期」。                                                                                                                                          |
| 访问页面数 | 沿用会话列表的 `view_count`，点击数字切换到当前会话的「时间轴」。 *[1]* |

- *[1] Session 时间轴也展示本次会话的停留时长和活跃状态，取值和样式与「访问概况」一致。*

| 关联信息 | `cal_type` | `field` | 其他参数 |
| --- | --- | --- | --- |
| 访问页面数 | `distinct` | `attributes.view.id` | `time_shifts=["0s"]`<br />`group_by=[]` |

统计当前业务、应用和会话时间范围内的 View，筛选条件如下。

```json
{
  "filters": [
    {"key": "attributes.session.id", "operator": "equal", "value": ["{session_id}"]},
    {"key": "attributes.span_type", "operator": "equal", "value": ["view"]}
  ]
}
```

| 新版详情 | 期望详情 |
| --- | --- |
| [![Session 基本信息与时间轴入口](images/current-session.png)](images/current-session.png) | [![访问概况示例：停留 12.63 min，已结束，访问页面数为 3](images/proposal-session.png)](images/proposal-session.png) |
