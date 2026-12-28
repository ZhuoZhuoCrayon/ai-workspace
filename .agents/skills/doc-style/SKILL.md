---
name: doc-style
description: >
  结构化编写、重构、润色和验收 Markdown / MDC 文档。
  只要用户要创建、编辑、润色、改写、评审或整理任何 `.md` / `.mdc` 文件，
  或需要整理规则文档、普通说明文档、PR review 评论、GitHub 评论、零散草稿，就应使用这个 skill。
---

# Doc Style

**用最少但充分的信息，帮助目标读者看懂重点、作出判断或完成行动；正文、图表和注脚都按这个目标取舍。**

## 0x01 写作与交付

1. 明确读者需要回答的问题或完成的动作，据此取舍材料。调查经过只在读者需要复现或理解原因时保留。
2. 开头同段给出结论和关键理由。涉及验证时，写清实际检查的对象和观察到的结果，把仍需验证的判断放在结论旁。
3. 交付前逐节试删正文、图表和注脚。操作说明保留可照用的最小示例。判断取决于条件时，用同一例子改变一个关键条件，让读者看出结果为何随之改变。
4. 从读者视角通读成稿，核对事实、职责和来源，删去复述。逐节核对注脚布局：说明在前，表格、图或代码块居中，注脚紧接其后并收在节末。检查本节编号是否从 `[1]` 开始、标记与注脚是否对应。

## 0x02 参考

写作前阅读五份通用规范：[标题](references/common/title.md)、[段落与载体](references/common/paragraph.md)、[文本](references/common/text.md)、[数字](references/common/number.md)、[标点](references/common/marks.md)。

编写或审查遥测协议文档时，按 [OTel 语义约定文档写法](references/otel-semantic-conventions.md) 组织字段表、注脚和枚举。

润色时按文体选读[改写示例](references/humanizer.md)。
