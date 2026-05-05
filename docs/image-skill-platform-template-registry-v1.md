# 图像 Skill 平台 V1 · 平台模板注册表设计

## 文档说明

- 目标：定义平台内置模板注册表的职责、数据结构、读写边界与工作台接入方式。
- 背景：当前系统已经有结构模板骨架与用户模板库，但缺少“平台内置模板资产层”。
- 范围：本设计只讨论平台模板注册表，不展开用户模板编辑器细节。
- 更新时间：2026-05-06

## 1. 结论先行

平台模板不能继续复用“用户模板表”语义。

必须新增一层独立的“平台模板注册表”，负责：

- 平台内置模板定义
- 分类与场景归属
- 结构字段与默认值
- 推荐入口模式
- guided flow 默认配置
- 结果动作与版本策略
- 模板版本
- 模板发布状态

一句话收口：

用户模板是“个人资产”，平台模板注册表是“产品能力资产”。

## 2. 为什么必须单独建注册表

当前模板系统已经有：

- 模板 schema
- 模板 runtime
- studio launch
- 用户模板 CRUD

但还缺：

- 官方模板与个人模板的身份差异
- 平台模板版本升级能力
- 平台模板发布 / 下线能力
- 平台模板详情页数据来源
- 模板分类聚合能力

如果继续把官方模板塞进用户模板表，会导致：

1. 官方模板与个人模板混淆
2. 无法稳定做模板升级
3. 无法表达“官方推荐 / 只读 / 可复制”
4. 无法做平台模板分类首页

## 3. 注册表的定位

平台模板注册表应被定义为：

**平台内置模板的唯一事实来源**

它不是：

- 普通 Prompt 收藏夹
- 临时种子数据文件
- 只给前端看的静态常量

它应该是：

- 工作台模板入口源
- 模板详情页源
- guided flow 默认配置源
- 平台模板分类页源
- 用户复制模板的来源源头

## 4. 设计原则

### 4.1 平台模板只读，用户模板可写

平台模板默认由平台维护，不允许用户直接改写原件。  
用户只能“复制为我的模板”后再改。

### 4.2 模板内容和模板运行信息要同时注册

注册表里不只是 `title + content`，还必须包含：

- 结构字段
- 默认 guided flow
- 推荐模式
- 结果动作
- 版本策略

### 4.3 注册表是能力注册，不是页面临时映射

不能把“这个模板适合普通版”写死在页面里。  
应该由注册表统一提供，再由页面消费。

### 4.4 支持版本升级

平台模板后续一定会继续补字段、补案例、补追问。  
所以注册表必须支持模板版本。

## 5. 核心对象

建议至少拆成 4 个对象：

### 5.1 `platform_template_families`

平台模板一级分类。

建议字段：

- `id`
- `label`
- `description`
- `sortOrder`
- `enabled`

建议初始值：

- `product`
- `marketing`
- `portrait`
- `editing`
- `scene`
- `illustration`

### 5.2 `platform_templates`

平台模板基础信息。

建议字段：

- `id`
- `familyId`
- `scenarioId`
- `title`
- `slug`
- `summary`
- `description`
- `recommendedMode`
- `recommendedIntent`
- `status`
- `visibility`
- `allowDuplicate`
- `sortOrder`
- `createdAt`
- `updatedAt`

说明：

- `status`：`draft / active / archived`
- `visibility`：`public / hidden`

### 5.3 `platform_template_versions`

平台模板版本实体。

建议字段：

- `id`
- `templateId`
- `version`
- `isLatest`
- `defaultPromptText`
- `structure`
- `guidedFlow`
- `resultBridge`
- `runtimeMeta`
- `createdAt`

说明：

- 真正的结构内容放在 version 上，而不是放在模板主表上
- 模板主表只承担稳定标识和展示入口

### 5.4 `platform_template_examples`

模板详情页展示案例。

建议字段：

- `id`
- `templateId`
- `versionId`
- `imageUrl`
- `title`
- `summary`
- `promptExcerpt`
- `sortOrder`

这层先可以很轻，但不能完全没有。

## 6. 与现有类型系统的映射关系

当前前端已有这些能力：

- `PromptTemplateStructureMeta`
- `PromptTemplateFieldDefinition`
- `PromptTemplateScenarioGuidedFlowConfig`
- `PromptTemplateListItem`

建议不要推倒重来，而是做两层映射：

### A. 注册表原始结构

服务端存储平台模板注册数据。

### B. 工作台消费结构

前端把注册表数据映射成现有 `PromptTemplateListItem` / runtime 消费对象。

这样可以复用现有：

- `promptTemplate.schema.ts`
- `promptTemplate.runtime.ts`
- `promptTemplate.studioEntry.ts`

## 7. 推荐的数据结构

建议 version 内的结构对象至少长这样：

```ts
type PlatformTemplateVersionPayload = {
  defaultPromptText: string
  structure: {
    familyId: string
    scenarioId: string
    scenarioLabel: string
    sceneDescription: string
    recommendedMode: 'consumer' | 'pro'
    recommendedIntent: 'task' | 'panel'
    entryModes: Array<'consumer' | 'pro'>
    defaults: {
      aspectLabel?: string
      resolutionTier?: '1k' | '2k'
      quality?: 'low' | 'medium' | 'high'
    }
    fields: Array<{
      id: string
      label: string
      description: string
      group: 'subject' | 'context' | 'style' | 'output'
      input: 'text' | 'textarea' | 'single-select' | 'multi-select'
      required?: boolean
      examples?: string[]
      guided?: {
        questionTitle?: string
        semanticFieldId?: string
        defaultOptionId?: string
        recommendedOptionId?: string
        options: Array<{
          id: string
          label: string
          prompt: string
        }>
      }
    }>
  }
  guidedFlow?: {
    defaultPromptText: string
    taskBindings?: Array<{
      id: string
      mode?: 'empty' | 'default' | 'recommended'
      selections?: Record<string, string>
    }>
    sceneBindings?: Array<{
      id: string
      mode?: 'empty' | 'default' | 'recommended'
      selections?: Record<string, string>
    }>
    resultActionBindings?: Array<{
      id: string
      mode?: 'empty' | 'default' | 'recommended'
      selections?: Record<string, string>
      semanticActionId?: string
    }>
  }
  resultBridge?: {
    actionIds: string[]
    defaultActionId?: string
  }
  runtimeMeta?: {
    sourceType: 'platform-template'
    versionSummary?: string
    followUpSummary?: string
  }
}
```

## 8. 注册表的读接口建议

第一版建议至少有以下接口：

### 8.1 分类列表

`GET /api/platform-template-families`

用途：

- 模板页一级分类
- 首页推荐模块

### 8.2 模板列表

`GET /api/platform-templates`

支持参数：

- `familyId`
- `mode`
- `sceneId`
- `keyword`
- `status=active`

用途：

- 模板列表页
- 模板搜索
- 首页推荐模板

### 8.3 模板详情

`GET /api/platform-templates/:id`

返回：

- 基础信息
- 最新版本结构
- guided flow
- 结果动作
- 示例数据

### 8.4 模板复制为个人模板

`POST /api/platform-templates/:id/duplicate`

用途：

- 用户复制一份官方模板到自己的模板库

### 8.5 模板进入工作台的运行消费接口

第一版可不单独出接口，直接由模板详情返回完整 payload，前端转为现有 runtime 对象。  
后续如需要，也可再补：

`GET /api/platform-templates/:id/runtime`

## 9. 与现有用户模板系统的关系

建议把当前模板能力拆成两条线：

### 9.1 平台模板线

- 面向产品能力
- 平台维护
- 默认只读
- 有结构与版本

### 9.2 用户模板线

- 面向个人资产
- 用户维护
- 可编辑
- 可以是纯 prompt，也可以来自官方模板复制

用户模板字段建议增加：

- `sourcePlatformTemplateId`
- `sourcePlatformTemplateVersion`

这样以后可以知道：

- 这个用户模板源自哪个官方模板
- 是否已经脱离官方版本

## 10. 前端消费方式建议

### A. 首页

首页只消费：

- 推荐模板列表
- 分类卡片
- 推荐入口模式

### B. 模板页

模板页消费：

- 分类聚合
- 模板摘要
- 推荐模式
- 是否带 guided flow

### C. 模板详情页

模板详情页消费：

- 字段摘要
- 追问重点
- 推荐路径
- 结果动作
- 示例结果

### D. 工作台

工作台消费：

- runtime context
- 默认 prompt
- guided flow snapshot
- result action priority

## 11. 第一版实施策略

建议分两步上线。

### 第一步：静态注册表落地

先把官方模板注册成代码内置 registry：

- 一个注册表文件
- 一个映射层
- 一个查询层

优点：

- 开发快
- 不需要先做后台 CMS
- 能快速把第一批内置模板接进页面

### 第二步：迁移到服务端存储

等第一批模板稳定后，再把 registry 数据迁移到服务端正式表。

优点：

- 不阻塞当前进度
- 不需要一次把 CMS 一起做完

## 12. 推荐的第一版注册表落地形态

第一版可以采用：

- `src/features/platform-templates/registry/*.ts`
- 或 `server/src/platform-templates/seed/*.ts`

推荐结构：

- `families.ts`
- `templates.ts`
- `templateVersions.ts`
- `templateExamples.ts`
- `registry.ts`

由一个统一查询函数输出前端当前需要的消费对象。

## 13. 风险提醒

### 风险 1：直接把官方模板塞进当前 `promptTemplates`

会让平台资产和个人资产继续混在一起，不建议。

### 风险 2：先做 CMS，再做注册表

会把当前进度拖慢。  
先做注册表，再决定是否做 CMS 更稳。

### 风险 3：只做列表，不做版本对象

后面模板升级会非常痛。

## 14. 本设计的收口结论

平台模板注册表必须被视为：

**平台内置 Skill / 模板资产的基础设施**

如果这层不先建立，后面再灌 20 个、30 个模板，最后也只会变成“更多模板文本”，而不是“平台能力资产”。

## 15. 下一步承接

基于这份注册表设计，下一步应继续补两份实施文档：

1. 平台模板与用户模板分层实施方案
2. 第一批 24 个模板清单与字段定义表

