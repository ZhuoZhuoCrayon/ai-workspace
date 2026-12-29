---
name: git-workflow
description: >
  提交、拆分提交、起草 commit message、整理待提交范围或暂存区或交付 PR、MR 时使用。
  区分工作区和目标项目的提交规范，交付后按 code-review 评审并处理到可合并。
---

# Git 提交规范

## 0x01 场景判断

默认按工作区规范提交。用户明确指定其他项目时遵循目标项目规范，不能仅凭知识库路径中的项目名切换流程。

除非用户明确指定，所有仓库均沿用生效的 Git 身份和签名配置。不要根据历史提交的作者信息改写 `user.name` 或 `user.email`。

GitHub 仓库使用 GPG 签名时，提交前用 `git var GIT_COMMITTER_IDENT` 核对提交者邮箱，确保它已在 GitHub 验证并绑定到签名密钥。若不匹配，先检查多个 worktree 默认共享的仓库配置。

## 0x02 非工作区项目提交

读取目标项目的 `AGENTS.md`、贡献指南和提交历史，再确定分组与 commit message。项目规范优先。已配置专用交付流程时，按对应技能准备提交检查，建单、提交、推送和创建评审只执行用户授权的阶段。

## 0x03 工作区知识库提交

Commit message 遵循 Conventional Commits：`<type>(<scope>): <subject>`。

Scope 使用工作区约定：`knowledge`、`skill`、`project`、`issue`、`rules`。

- 当用户说“提交工作区变更”时，同时检查工作区根目录和 `private/`。根目录的改动按本段提交；`private/` 有改动时按 `0x04` 提交。两边都有改动就各提一次。
- 本机和开发机都会推送同一条主干。提交前用 rebase 把当前分支接到远端，再创建新提交。
- 工作区不干净且 rebase 会改到这些文件时，先暂存改动，完成后再恢复。
- 这次同步不新增 merge commit。

```bash
git fetch origin
git rebase origin/main
```

提交前查看 `git status`、`git diff HEAD` 和 `git log`。混有其他会话的改动且范围不明时先确认，已指定范围时只暂存相应文件。

按改动目的拆分提交，每个 commit 只含一个主题。小改动可并入同主题提交，规则、脚本、知识文档和配置按各自目的分组。

## 0x04 私有仓库提交

`private/` 是独立的私有仓库，地址只记录在 `private/repos.json`。工作区 `.gitignore` 排除了它，根目录的 `git status` 看不到这里的文件。

用户说“提交工作区变更”，或明确要求提交 `private/` 时，在 `private/` 内执行：

```bash
git status
git diff HEAD
git log
```

提交前按 `0x03` 同步主干。私有仓主干是 `master`。

```bash
git fetch origin
git rebase origin/master
```

`make private-pull` 只做快进。不能快进时用上面的 rebase。

按 `0x03` 的 Conventional Commits 和分组规则提交。

```bash
git add <paths>
git commit -m "<type>(<scope>): <subject>"
```

提交后用 `make private-push` 推送，另一台机器用 `make private-pull` 拉取。

不要把 `private/` 的文件放进工作区暂存区。`private/` 没有自己的 `AGENTS.md`，不另读项目规范。

## 0x05 交付后的评审

仅在用户要求交付 PR 或 MR 时执行。项目流程创建或复用评审并回读成功后，按 [code-review](../code-review/SKILL.md) 审查、展示草稿并发布评审建议。

能修复的问题在原分支按原流程提交，复查最新提交并核对以下条件。P2 随评审发布，不阻塞合入。

| 条件 | 要求 |
| --- | --- |
| 阻塞问题 | 没有未修复的 P0、P1 或其他阻塞问题 |
| 标题 | 已按项目交付流程修正并回读，关联检查通过 |
| 冲突 | 与目标分支无冲突 |
| 检查 | [a] 必需检查没有失败<br />[b] 排队或运行中的检查保留原状态 |
| 线程 | 本轮已确认修复的线程已 resolve |
| 草稿 | PR 或 MR 处于可评审状态 |

满足以上条件后按项目交付流程和已有授权提交通过评审，GitHub 正文默认 `LGTM`。平台拒绝作者自审时停止重试，说明剩余阻塞。仅在用户明确要求合并时继续合并。

## 0x06 输出约定

- 实际提交后说明 commit hash 与 message。
- 仅起草方案时输出分组方案与 commit message 草案。
