# OTel 语义约定文档写法

1. 字段表固定五列，依次为「字段、状态、类型、描述、备注」。字段写协议原名，描述只写中文字段名。
2. 状态列使用下表对应的徽章。
3. 备注用一句自然语言补充字段的用法或生效条件，没有补充信息时填「—」。枚举或长说明在字段名后标 `[1]`、`[2]`，按编号在表下展开。
4. 枚举用「值、描述」表，按需加「备注」列。字段用法、适用条件或废弃范围用「**[x] `字段名`**：一段说明」。

| 稳定 | 开发中 | 已废弃 | 后端派生（蓝鲸） |
| --- | --- | --- | --- |
| ![stable](https://img.shields.io/badge/-stable-lightgreen) | ![development](https://img.shields.io/badge/-development-blue) | ![deprecated](https://img.shields.io/badge/-deprecated-red) | ![backend](https://img.shields.io/badge/-backend-orange) |

**类型列**用 `string`、`boolean`、`int`、`double` 表示标量，数组在元素类型后加 `[]`，复杂值写 `any` 并在表下说明结构，枚举写 `enum`。[OTel 属性类型定义](https://github.com/open-telemetry/weaver/blob/main/schemas/semconv-syntax.v2.md#attribute-types)

**RUM 事件字段示例**

| 字段 | 状态 | 类型 | 描述 | 备注 |
| --- | --- | --- | --- | --- |
| `attributes.span_type` *[1]* | ![stable](https://img.shields.io/badge/-stable-lightgreen) | `enum` | 事件类型 | 用于区分会话、页面访问和错误等事件。 |
| `attributes.action.ids` *[2]* | ![development](https://img.shields.io/badge/-development-blue) | `string[]` | 关联操作 ID 列表 | 例如 `["action-a", "action-b"]`。 |
| `attributes.user.id` | ![stable](https://img.shields.io/badge/-stable-lightgreen) | `string` | 用户 ID | — |

**[1] `attributes.span_type`**

| 值 | 描述 |
| --- | --- |
| `session` | 会话创建、轮换或结束 |
| `view` | 页面首次加载或路由视图生命周期 |
| `resource` | 静态资源、Fetch 或 XHR 请求 |
| `error` | 浏览器错误、白屏或 CSP 违规 |
| `vital` | Web 性能指标 |
| `long_task` | 长任务或长动画帧 |
| `action` | 用户操作或主动上报的操作 |
| `websocket` | WebSocket 生命周期事件 |
| `custom` | 主动上报的自定义事件 |

**[2] `attributes.action.ids`**：Resource、Error 和 Long Task 事件用此字段记录同一会话、同一视图内匹配到的所有操作 ID。无匹配时省略该字段。
