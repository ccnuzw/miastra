# 图像 Skill 平台 V1 · 功能对齐审计与模板能力缺口清单

## 文档说明

- 目标：对齐最初 PRD、当前代码实现，以及外部参考体系，明确哪些能力已经落地，哪些还停留在骨架层，尤其聚焦 `Skill` 与内置模板能力。
- 对齐对象：
  - 本地产品与阶段文档
  - 当前 `dev` 分支实现
  - [gpt-image2.mmh1.top](https://gpt-image2.mmh1.top/)
  - [ConardLi/garden-skills](https://github.com/ConardLi/garden-skills/)
- 更新时间：2026-05-06

## 1. 结论先行

当前项目已经完成了：

- 双模式工作台
- 普通版与专业版主链
- generation contract / runtime 主干
- 模板结构骨架
- 轻量追问骨架
- 版本回流与 replay 主链

但还没有完成的是最关键的一层：

- 平台级 `Skill` 资产库
- 大规模内置结构模板库
- 模板详情方法页
- 平台内置模板与用户自建模板的彻底分层

一句话判断：

当前系统已经是“会跑的 Skill 工作台”，但还不是“自带厚模板资产的 Skill 平台”。

## 2. 外部参考基准

### 2.1 `gpt-image2.mmh1.top / garden-skills` 的核心能力

参考体系的核心不是单个页面，而是以下 5 层：

1. 三种运行模式
   - Garden 本地直出
   - Host-Native 宿主原生出图
   - Advisor 纯提示词顾问
2. 结构化模板库
3. 精确提问 / 缺字段追问
4. Prompt 归档与结果归档
5. 模板分类本身就是产品能力

### 2.2 外部模板资产规模

根据 `garden-skills` 当前公开目录，`references/` 的体量约为：

- 17 个模板分类目录
- 1 份方法论文档 `prompt-writing.md`
- 93 个 Markdown 模板文件

当前已公开的分类目录包括：

- academic-figures
- assets-and-props
- avatars-and-profile
- branding-and-packaging
- editing-workflows
- grids-and-collages
- infographics
- maps
- portraits-and-characters
- poster-and-campaigns
- product-visuals
- scenes-and-illustrations
- slides-and-visual-docs
- storyboards-and-sequences
- technical-diagrams
- typography-and-text-layout
- ui-mockups

这说明外部参考的真正护城河是：

- 分类厚度
- 模板数量
- 模板方法论
- 模板可复用性

## 3. 当前实现与目标对齐结果

## 3.1 已较完整落地

### A. 工作台与双模式

已经具备：

- 普通版 / 专业版双模式工作台
- 工作台主链打通
- 结果动作回流
- 作品页 / 任务页回流

这一层基本符合早期 PRD 的主工作台目标。

### B. Contract / Runtime 主干

已经具备：

- generation contract
- runtime 决策主干
- replay 主干
- 专业版连续决策主链

这说明“运行主干”已经不是空设计，而是真代码。

### C. 模板结构骨架

已存在模板结构系统：

- [promptTemplate.schema.ts](../src/features/prompt-templates/promptTemplate.schema.ts)
- [promptTemplate.types.ts](../src/features/prompt-templates/promptTemplate.types.ts)
- [promptTemplate.runtime.ts](../src/features/prompt-templates/promptTemplate.runtime.ts)
- [promptTemplate.studioEntry.ts](../src/features/prompt-templates/promptTemplate.studioEntry.ts)

已存在的结构化场景 `scenario` 只有 6 个：

- `poster-campaign`
- `product-shot`
- `portrait-look`
- `space-scene`
- `illustration-concept`
- `generic-starter`

这说明模板系统已经不是纯自由 prompt，而是进入了“结构模板”阶段。

### D. 轻量追问骨架

在 [consumerHomePresets.ts](../src/features/studio-home/consumerHomePresets.ts) 中，当前已具备：

- 6 个任务入口 preset
- 7 个场景入口 preset
- 6 个 guided flow preset

这说明普通用户的轻量追问骨架已经存在。

## 3.2 已落地但仍属于骨架层

### A. Skill 语义层

在 [studioFlowSemantic.ts](../src/features/prompt-templates/studioFlowSemantic.ts) 中，当前已有 7 个场景语义：

- `poster-campaign`
- `product-shot`
- `portrait-avatar`
- `generic-create`
- `image-edit`
- `space-scene`
- `illustration-concept`

这说明已经有 Skill 语义，但还没有演进成真正的平台级 Skill 目录。

### B. 模板运行时决策

当前模板已经支持：

- 推荐 `consumer / pro`
- 入口纠偏
- guided flow 默认路径
- result action priority
- studio launch path

但这更像“模板引擎骨架”，还不是“厚模板资产库”。

### C. 模板页定位升级

[TemplatesPage.tsx](../src/pages/app/TemplatesPage.tsx) 已经不再把模板页写成普通文本收藏夹，而是在文案和结构上向“Skill 入口集合”靠近。

但数据层还没有跟上。

## 3.3 明显没有实现到位

### A. 平台内置模板资产库

当前模板数据来源仍然主要是：

- [usePromptTemplates.ts](../src/features/prompt-templates/usePromptTemplates.ts)
- [server/src/prompt-templates/routes.ts](../server/src/prompt-templates/routes.ts)

这套接口本质上是：

- 用户模板列表
- 用户模板保存
- 用户模板删除
- 用户模板最近使用

缺少：

- 平台内置模板注册表
- 平台模板版本
- 平台模板只读资产
- 平台模板复制为个人模板的明确机制
- 平台内置模板分类管理

### B. 平台内置模板种子

当前本地数据文件 [auth.json](../server/data/auth.json) 中：

- `promptTemplates` 仍为空

这意味着平台没有真正把第一批内置模板装进系统。

### C. 模板数量与覆盖面

当前真实结构化场景只有 6 个，而外部参考目录体量是：

- 17 个分类目录
- 93 个模板文件

这个差距不是体验差距，而是核心资产差距。

### D. 模板详情方法页

外部参考的强点之一是：

- 每个模板都能解释“适合什么、缺什么、怎么问、怎么约束、怎么复用”

当前本地实现更多是：

- 能进入模板
- 能推工作台
- 能带默认上下文

但还没有把模板做成完整的方法页。

### E. 三模式完整表达

最初 PRD 里有 Web 化三模式思路：

- 平台托管生成
- 用户自带 Provider
- Prompt 顾问模式

当前已看到：

- Provider 配置
- 兼容网关调用
- 多处“降级可继续”提示

但还没有看到一套清晰、显式、完整的“Advisor / Prompt 顾问模式”产品层表达。

## 4. 差距矩阵

| 能力 | 目标状态 | 当前状态 | 判断 |
|---|---|---|---|
| 双模式工作台 | 完整上线能力 | 已实现 | 已到位 |
| generation contract / runtime | 统一主干 | 已实现 | 已到位 |
| replay / 版本回流 | 可持续使用 | 已实现 | 已到位 |
| 结构模板 schema | 模板方法骨架 | 已实现 | 已到位 |
| 轻量追问骨架 | 消费级引导 | 已实现 | 已到位 |
| Skill 语义层 | 平台级场景语义 | 初步实现 | 半完成 |
| 模板 runtime | 模板到工作台主链 | 初步实现 | 半完成 |
| 平台内置模板资产库 | 核心能力层 | 缺失 | 未完成 |
| 厚模板分类覆盖 | 20+ 高价值内置模板 | 缺失 | 未完成 |
| 模板详情方法页 | 场景说明 + 结构说明 + 推荐路径 | 缺失 | 未完成 |
| Prompt 顾问模式 | 完整对外模式 | 只有局部降级语义 | 未完成 |

## 5. 关键判断

当前项目已经完成的是：

- 引擎
- 工作台
- 回流
- 结构骨架

当前项目还没完成的是：

- 核心模板资产
- Skill 厚度
- 场景库厚度

所以如果按最初目标来判断：

不是“功能没做”，而是“最值钱的内容资产层还没补上”。

## 6. 最高优先级缺口

当前最值得优先补的不是更多页面，也不是更多交互，而是以下 4 件事：

1. 平台内置模板注册表
2. 平台模板与用户模板分层
3. 第一批高频模板资产入库
4. 模板详情方法页与入口页升级

## 7. 建议的收口结论

如果接下来只允许开一条新主线，这条主线应该定义为：

**内置 Skill / 模板资产化**

这条主线的目标不是继续做“工作台功能”，而是：

- 把模板真正变成平台内置核心能力
- 把 Skill 体系从骨架变成资产库
- 把参考站最值钱的那部分方法论真正吃进来

## 8. 下一步承接

基于本审计，下一份文档应直接进入：

- 第一批内置模板建设方案
- 平台模板注册表设计
- 平台模板与用户模板分层方案

