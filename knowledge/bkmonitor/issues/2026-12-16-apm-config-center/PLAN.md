---
title: APM 配置中心 —— 实施方案
tags: [apm, config-center, sdk, collector, rpc]
issue: ./README.md
description: 每个应用或服务维护一份 SDK 配置，按应用发布快照，由 Collector 统一解析作用域并适配各 SDK 的拉取协议
created: 2026-12-16
updated: 2026-12-16
---

# APM 配置中心 —— 实施方案

## 0x01 调研与约束

**后台按应用发布快照，Collector 按服务解析配置。** 上报转换和 SDK 拉取共用一套继承规则。

假设只有订单服务需要在 `1` 秒和 `2` 秒之间增加 `1.5` 秒的分桶边界。仅按应用取值会改变其他服务的分桶。服务级覆盖必须保留未命中指标的应用规则。

## 0x02 架构设计

### a. 发布与查询

后台定时推送完整快照，Collector 本地查询。SDK 轮询无需回查后台，各实例的生效时间可能不同。

```mermaid
flowchart LR
    J("SDKRemoteConfig<br/>每个作用域一份 JSON") --> A("ApplicationConfig<br/>组装应用快照") -->|定时推送| B
    subgraph Collector
        B("Receiver.Reload<br/>校验并替换快照") --> R("Resolve<br/>解析服务规则")
        R -->|首期| O("OTP Receiver<br/>转换上报数据")
        R -.->|后续| P("SDK Adapter<br/>响应配置拉取")
    end
    classDef source fill:#EFF5FC,stroke:#9EBCE0,color:#205EAF
    classDef core fill:#122D42,stroke:#122D42,color:#FFFFFF
    classDef active fill:#E5F6F2,stroke:#84C7B7,color:#007465
    classDef planned fill:#F4F7FA,stroke:#899EAE,color:#122D42,stroke-dasharray:5 4
    class J,A,B source
    class R core
    class O active
    class P planned
    style Collector fill:#F8FAFC,stroke:#CEDBE3,color:#122D42
    linkStyle 0,1,2 stroke:#205EAF,stroke-width:2px
    linkStyle 3 stroke:#007465,stroke-width:2px
```

### b. 存储与扩展

后台按业务、应用和作用域保存 JSON。Galileo 与 Oteam 共用 `rpc` 域，适配器负责协议编码，Collector 按指标合并规则。

| 变化 | 修改位置 | 约束 |
| --- | --- | --- |
| 新增能力 | 配置模型 | 在对应域声明字段、校验和合并规则 |
| 修改取值 | 作用域记录 | 每个应用一份默认配置，每个服务至多一份覆盖配置 |
| 接入 SDK | 协议适配器 | 声明支持的配置项、版本限制和本地配置优先级 |

### c. 服务覆盖与继承

`Resolve` 按令牌选取快照，再按服务名匹配 `service[].id`。标量直接覆盖，分桶规则按 `(scope_name, metric_name)` 合并。下图仅改变订单服务的配置，分桶边界单位为秒。

```mermaid
flowchart LR
    A("default<br/>两项均为 [1, 2, 5] 秒") --> B{"order.server<br/>服务级分桶"}
    B -->|缺项或删除| C("default<br/>两项均继承 [1, 2, 5]")
    B -->|仅覆盖请求耗时| D("service<br/>内置耗时 [1, 2, 5]<br/>请求耗时 [1, 1.5, 2, 5]")
    B -->|"显式写入 []"| E("OTP Receiver<br/>两项均使用接收器默认桶")
    classDef base fill:#EFF5FC,stroke:#9EBCE0,color:#205EAF
    class A,C base
    style B fill:#122D42,stroke:#122D42,color:#FFFFFF
    style D fill:#E5F6F2,stroke:#84C7B7,color:#007465
    style E fill:#FFF1D6,stroke:#D7A35D,color:#93500C
    linkStyle 2 stroke:#007465,stroke-width:2px
```

### d. 协议适配

端点验证请求目标属于已认证的应用，再将服务标识映射为上报时使用的服务名。适配器按 SDK 版本生成响应，对超限或名称冲突的规则明确报错。图中虚线表示规划路径。

```mermaid
flowchart LR
    G("Galileo SDK") -.->|OCP| A("POST /ocp/api/v1/get_config<br/>指标名编码与冲突检查")
    T("Oteam SDK") -.->|协议待确认| B("Oteam Adapter<br/>客户端与服务端字段映射")
    S("SkyWalking Agent") -->|gRPC| C("FetchConfigurations<br/>语言映射与序列号处理")
    A -.-> R("Resolve<br/>应用与服务")
    B -.-> R
    C -.->|迁移后| R
    C -->|当前| W("skywalking_agent<br/>按应用令牌查询")
    classDef active fill:#E5F6F2,stroke:#84C7B7,color:#007465
    classDef planned fill:#F4F7FA,stroke:#899EAE,color:#122D42,stroke-dasharray:5 4
    class G,T,A,B planned
    class S,C,W active
    style R fill:#122D42,stroke:#122D42,color:#FFFFFF
    linkStyle 2,6 stroke:#007465,stroke-width:2px
```

### e. 发布的一致性边界

**快照原子替换只保证单次请求内一致。** 分桶规则校验失败时，Collector 保留该应用上次有效的远程配置并告警。切换成功后，仍需处理 SDK 按旧边界聚合的数据，已合并的粗桶无法拆细。

```mermaid
%%{init: {"theme":"base","sequence":{"mirrorActors":false,"actorMargin":65},"themeVariables":{"actorBkg":"#EFF5FC","actorBorder":"#9EBCE0","actorTextColor":"#122D42","actorLineColor":"#9EBCE0","signalColor":"#496278","signalTextColor":"#122D42","noteBkgColor":"#FFF1D6","noteBorderColor":"#D7A35D","noteTextColor":"#93500C"}}}%%
sequenceDiagram
    participant A as ApplicationConfig
    participant C as Collector
    participant S as SDK
    A->>C: 推送新快照
    C->>C: 校验通过，替换快照
    rect rgb(255, 248, 234)
        Note over C,S: Collector 已更新，SDK 仍使用旧配置
        S->>C: 按旧边界上报
        S->>C: 拉取配置
        C-->>S: 返回该服务的生效配置
        S->>S: 应用新配置
    end
    S->>C: 按新边界上报
```

## 0x03 开发方案

### a. 首期推送 RPC 分桶

在 Django Admin 中选择「SDK 远程配置」`sdk_remote_config`。应用级的 `config_key` 填应用名，服务级填上报的服务名。下例是订单服务的完整 `value`。

```json
{
  "rpc": {
    "histogram_buckets": [
      {"scope_name": "接口调用", "metric_name": "请求耗时", "buckets": [1, 1.5, 2, 5]}
    ]
  }
}
```

每条规则用 `(scope_name, metric_name)` 唯一标识。两项必填，分组使用 SDK 原始名称，OTP 内置 RPC 使用 `default`。基础指标名省略 `_bucket` 后缀。同名指标在不同分组中独立匹配。

配置只使用 `scope_name`。OTP 写入的直方图仍同时带有 `scope_name` 和 `monitor_name` 两个同值标签，已有查询可继续使用。

每个作用域最多 `50` 条规则，每条包含 `1～50` 个严格递增的有限正数。边界沿用 SDK 单位，Collector 补齐 `+Inf`。应用和服务的配置分别映射到下列协议字段。

```yaml
default:
  sdk_remote_config:
    rpc:
      histogram_buckets:
        - {scope_name: default, metric_name: rpc_server_handled_seconds, buckets: [1, 2, 5]}
        - {scope_name: 接口调用, metric_name: 请求耗时, buckets: [1, 2, 5]}
service:
  - id: order.server
    sdk_remote_config:
      rpc:
        histogram_buckets:
          - {scope_name: 接口调用, metric_name: 请求耗时, buckets: [1, 1.5, 2, 5]}
```

### b. 接入顺序

**先升级 Collector、OTP 接收器和应用模板，再启用分桶规则。** 后台可提前部署，按服务核对 SDK 分组、基础指标名、单位和完整边界，再下发匹配的规则。

滚动升级和回退期间，分开查询不同桶边界的实例。待边界对齐后，再用完整窗口验收 P99。

| 环节 | 实现约定 |
| --- | --- |
| 加载 | `Receiver.Reload` 构建只读索引，`Resolve(token, serviceName)` 返回生效配置 |
| 转换 | `OtpToPromRemoteWrite` 在名称转换前按分组名和基础指标名精确匹配 |
| 模板 | `get_sub_configs` 纳入仅配远程规则的服务，常规与 V3 模板保留 `[]`，未配置时保持原始输出逐字节不变 |
| 发布 | Admin 保存时通过 `SDKRemoteConfig` 校验并规范化 JSON。`ApplicationConfig` 读库和读缓存时只解码，跳过无法解析的记录并告警 |
| 后续拉取 | 先接入 Galileo OCP，快照修订号与 SDK 协议版本分开管理 |

## 0x04 验收与验证

### a. 回归门禁

| 位置 | 测试命令 |
| --- | --- |
| 监控后台 · Web 与 Worker | `pytest apm/tests/test_rpc_histogram_buckets.py apm/tests/test_collector_k8s_targets.py` |
| 常规与 V3 模板 | 在仓库根目录执行 `uv run scripts/tests/test_collector_application_template.py` |
| Collector | `go test ./receiver/... ./confengine ./pipeline` |
| 快照并发与作用域 | `go test -race ./receiver -run 'TestSnapshotReload\|TestResolveScope'` |
| OTP 接收器 | 在 `receiver/otpreceiver` 使用指向当前 Collector 的 Go workspace，执行 `go test -race ./...` |

两套模板均需渲染仅含远程配置的服务、显式空数组和同时配置采样的服务。后续拉取端点另补 `TestSDKConfigPull`，覆盖跨应用拒绝、版本协商和编码冲突。

### b. 版本兼容性

本地通过 Admin 表单写入配置，分别从数据库和缓存渲染常规、V3 模板。将同一份 YAML 交给各版本加载，向 OTP HTTP 处理器输入上界为 `1.25 s` 的非空桶。表中列出首个有计数的桶上界。

| Collector 与配套 OTP 接收器 | 旧模板 | 新模板 · 应用继承 | 新模板 · 服务覆盖 | 新模板 · 服务清空 |
| --- | ---: | ---: | ---: | ---: |
| `v0.106.4759`、`v0.107.4814`、功能前基线 `1f79b552` | 5 s | 5 s | 5 s | 5 s |
| `575f18eb` 与接收器 `6b3ae58` | 5 s | 1.5 s | 1.25 s | 5 s |

旧模板不输出 SDK 字段，旧版 Collector 忽略新字段。删除服务覆盖后恢复应用桶，撤销应用配置后回到内置桶。对照组的采样、Apdex、SkyWalking 规则和导出队列配置保持一致。

### c. bkte 热加载验证

**仅验证 Collector 的线上消费链路。** 在隔离 Pod 中加载平台 v2 令牌解析配置与测试应用配置。用 eco 的 Galileo 示例每秒上报一组 `1.25 s` 样本，SDK 固定保留 `1.5 s` 边界。

```mermaid
flowchart LR
    S("应用 Secret<br/>手动替换") -->|挂载更新后发送 SIGUSR1| C
    G("Galileo v0.33.1<br/>每 10 秒上报") -->|OTP| C("隔离 Collector<br/>热加载等待 10 秒")
    C -->|按应用数据源导出| E("GSE") --> Q("指标查询<br/>对齐桶与总数")
    classDef source fill:#EFF5FC,stroke:#9EBCE0,color:#205EAF
    class S,G source
    style C fill:#122D42,stroke:#122D42,color:#FFFFFF
    style E fill:#F4F7FA,stroke:#899EAE,color:#122D42
    style Q fill:#E5F6F2,stroke:#84C7B7,color:#007465
    linkStyle 1,2,3 stroke:#007465,stroke-width:2px
```

按服务过滤 `wait_seconds_bucket` 与 `rpc_server_handled_seconds_bucket`，用 `last_over_time(…[10s])` 排除已停止写入的旧桶。表中数值是首个累计计数大于零的桶上界，单位为秒。

| 手动变更 | 自定义耗时 | 服务端 RPC |
| --- | --- | --- |
| 无远程规则 | 5 | 5 |
| 应用分别配置两个指标 | 2 | 1.5 |
| 服务只覆盖自定义耗时 | 1.5 | 1.5 |
| 写入倒序边界，告警并保留旧值 | 1.5 | 1.5 |
| 服务显式写入 `[]` | 5 | 5 |
| 常规模板删除服务规则 | 2 | 1.5 |
| V3 模板撤销应用规则 | 5 | 5 |

### d. 接口耗时 P99 对照实验

**细桶需要从 SDK 保留到 Collector。** SDK 上报已聚合的区间计数。Collector 将每个区间的计数归入首个不小于其上界的桶。若 SDK 已将样本合并到 `5 s`，下游增加 `1.5 s` 和 `2 s` 边界也无法恢复原分布。

四个服务各上报固定耗时 `1240 ms` 的样本。按服务、接口和 `le` 汇总每分钟的桶计数，计算 `histogram_quantile(0.99, …) × 1000`。表中只列出大于 `1 s` 的有限边界。

| SDK 边界（秒） | Collector 规则 | P99 所在区间（秒） | 面板 P99 |
| --- | --- | --- | ---: |
| 1.2、1.25、1.5、2、5 | 服务清空继承，使用内置桶 | (1, 5] | 4960 ms |
| 1.2、1.25、1.5、2、5 | 继承应用的 1.5、2、5 | (1, 1.5] | 1495 ms |
| 1.2、1.25、1.5、2、5 | 服务保留全部边界 | (1.2, 1.25] | 1249.5 ms |
| 5 | 继承应用的 1.5、2、5 | (2, 5] | 4970 ms |

样本全部落在同一桶时，P99 通过桶内线性插值估算。以第一行为例，`1 + 0.99 × (5 − 1) = 4.96 s`。低流量接口应同时查看 `_count`。一分钟仅有一次请求时，`_sum` 就是这次请求的耗时。

## 0x05 实施进展

| 时间 | 结论性进展 |
| --- | --- |
| `2026-12-16 18:00` | bkte 隔离实例热加载 7 次，重启 0 次，连续 51 个窗口内两类指标的 `+Inf` 均等于各自的 `_count`。测试资源已清理 |
| `2026-12-16 19:00` | bkte 四组对照连续两个完整分钟各组每分钟 600 个样本，`+Inf` 等于 `_count`。按接口名或 Span 名分组均得出上表结果，隔离资源已清理 |
| `2026-12-16 20:00` | Web 和 Worker 各通过 69 项专项测试（含跨仓验证），Collector 和 OTP 共 19 个 Go 包通过。未配置 SDK 的 64 组模板输出与基线逐字节一致 |
| `2026-12-16 20:40` | bkte 两版 Collector 共用 `scope_name` 配置，旧版保持 10 桶，新版按分组独立生效，撤销后均恢复 10 桶。三个完整分钟的 772 个累计桶值和 72 个 RPC 计数全部符合预期 |

同名指标 `rpc_server_handled_seconds` 在新版同一服务中按分组独立匹配。内置 `default` 使用服务覆盖的 15 桶，自定义 `api_calls` 继承应用的 11 桶，均含 `+Inf`。

## 0x06 参考

- [后台按作用域索引配置](https://github.com/TencentBlueKing/bk-monitor/blob/133219d2af960fb74ba6227005e5fad984470665/bkmonitor/apm/core/application_config.py#L100-L135)
- [应用配置与服务列表组装](https://github.com/TencentBlueKing/bk-monitor/blob/133219d2af960fb74ba6227005e5fad984470665/bkmonitor/apm/core/application_config.py#L754-L770)
- [Collector 应用分桶加载](https://github.com/TencentBlueKing/bkmonitor-datalink/blob/2a9bdf26ac057abe34e3f33e620dd0214f560b56/pkg/collector/receiver/config.go#L112-L151)
- [SkyWalking 探针拉取配置](https://github.com/TencentBlueKing/bkmonitor-datalink/blob/2a9bdf26ac057abe34e3f33e620dd0214f560b56/pkg/collector/receiver/skywalking/grpc.go#L206-L251)

## 0x07 版本锚点

| 状态 | 分支 | 里程碑 | PR |
| --- | --- | --- | --- |
| 🔄 | `feat/apm-otp-histogram-buckets/#1010158081141189615` | 首期分桶配置 | [bk-monitor #13835](https://github.com/TencentBlueKing/bk-monitor/pull/13835) |
| 🔄 | `feat/collector-otp-histogram-buckets/#1010158081141189642` | 首期分桶加载 | [bkmonitor-datalink #1674](https://github.com/TencentBlueKing/bkmonitor-datalink/pull/1674) |
| 🔄 | `feat/otp-histogram-buckets` | OTP 分桶转换 | `bk-collector-contrib !6` |
| 🔄 | `<branch_name>` | Galileo OCP 拉取端点 | 待创建 |
