---
title: APM 配置中心
tags: [apm, config-center, sdk, collector, rpc]
description: 统一维护应用和服务配置，供 Collector 本地处理与不同 SDK 拉取时复用
created: 2026-12-16
updated: 2026-12-16
---

# APM 配置中心

## 0x01 背景

### a. Why

同一应用可能接入多种 SDK。若按各自的协议维护配置，调整一条服务规则就要同步修改多份数据，Collector 处理上报时还可能采用不同的规则。

### b. 目标

- 每个应用或服务维护一份 SDK 配置。服务可以覆盖指定指标、清空继承或撤销覆盖。
- Collector 本地处理与 SDK 拉取共用同一套生效规则，接入新协议时复用已有配置。

## 0x02 实现路线

### a. 建议的方案

后台按作用域校验 SDK 配置，向 Collector 发布应用快照。Collector 统一解析作用域，各 SDK 通过独立端点获取协议支持的配置。

### b. 约束

首期用 Django Admin 维护 RPC 分桶，先打通主动推送和本地消费。新增拉取端点与管理页面留到后续，现有 SkyWalking 探针继续按原协议工作。

## 0x03 参考

- [配置中心实施方案](./PLAN.md)
- [应用级配置与服务覆盖](../2026-03-04-apm-app-level-config/README.md)
- [返回码规则清空后下游仍保留旧配置](../2026-04-10-apm-code-redefine-clear-not-effective/README.md)
