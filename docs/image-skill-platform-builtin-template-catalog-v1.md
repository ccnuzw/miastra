# 图像 Skill 平台 V1 · 第一批 24 个内置模板清单与字段定义表

## 文档说明

- 目标：把第一批内置模板建设方案继续压到可开发层，明确首批 24 个平台模板的清单、入口模式、核心字段和结果动作。
- 依赖文档：
  - [image-skill-platform-builtin-template-plan-v1.md](./image-skill-platform-builtin-template-plan-v1.md)
  - [image-skill-platform-template-registry-v1.md](./image-skill-platform-template-registry-v1.md)
  - [image-skill-platform-template-separation-v1.md](./image-skill-platform-template-separation-v1.md)
- 更新时间：2026-05-06

## 1. 结论先行

第一批平台内置模板建议固定为：

- 6 个一级分类
- 24 个内置模板
- 每个模板必须同时具备：
  - 推荐入口模式
  - 结构字段
  - 轻量追问重点
  - 推荐结果动作
  - 推荐版本策略

一句话收口：

第一批模板不是“24 段 prompt”，而是“24 个可运行的场景单元”。

## 2. 字段定义规则

为了避免每个模板都自造一套字段，第一批模板建议只使用下面 4 组字段分组：

- `subject`
- `context`
- `style`
- `output`

字段输入类型保持统一：

- `text`
- `textarea`
- `single-select`
- `multi-select`

每个模板字段清单中：

- `必填` 表示普通版最少也应问到
- `建议引导` 表示适合做轻量追问
- `专业增强` 表示专业版可进一步展开

## 3. 一级分类与模板清单总览

| 分类 | 数量 | 模板 ID 前缀 |
|---|---:|---|
| 商品与电商 | 4 | `product-*` |
| 海报与传播 | 4 | `poster-*` |
| 人像与头像 | 4 | `portrait-*` |
| 图片编辑工作流 | 4 | `edit-*` |
| 空间与场景 | 4 | `scene-*` |
| 插画与概念 | 4 | `illustration-*` |

## 4. 商品与电商

## 4.1 `product-white-background`

- 名称：商品白底图
- 分类：商品与电商
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：生成可直接用于电商上架的白底主图
- 结果动作重点：
  - `continue-edit`
  - `retry-version`
- 版本策略：同商品重跑、多平台尺寸派生

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `product-subject` | subject | 商品主体、名称、材质、颜色 | textarea | 必填 |
| `product-angle` | context | 想要的展示角度 | single-select | 建议引导 |
| `cleanliness-level` | style | 边缘和白底干净程度 | single-select | 建议引导 |
| `delivery-size` | output | 输出比例或尺寸 | single-select | 专业增强 |

## 4.2 `product-background-swap`

- 名称：商品换背景
- 分类：商品与电商
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：保留商品主体，更换背景环境
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同主体多背景分叉

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `product-subject` | subject | 要保留的商品主体 | textarea | 必填 |
| `target-background` | context | 新背景环境 | textarea | 必填 |
| `background-style` | style | 干净影棚 / 生活方式 / 品牌氛围 | single-select | 建议引导 |
| `aspect-ratio` | output | 输出比例 | single-select | 专业增强 |

## 4.3 `product-selling-point`

- 名称：商品卖点展示图
- 分类：商品与电商
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：突出商品功能卖点，适合详情页
- 结果动作重点：
  - `guided-refine`
  - `retry-version`
- 版本策略：同商品多卖点版本

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `product-subject` | subject | 商品主体 | textarea | 必填 |
| `selling-point` | context | 最想强调的卖点 | textarea | 必填 |
| `presentation-style` | style | 科技感 / 极简 / 功能说明感 | single-select | 建议引导 |
| `layout-size` | output | 横版 / 竖版 / 方图 | single-select | 专业增强 |

## 4.4 `product-social-seeding`

- 名称：商品种草图
- 分类：商品与电商
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：生成适合社媒传播的商品氛围图
- 结果动作重点：
  - `continue-edit`
  - `branch-version`
- 版本策略：同商品多风格种草图

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `product-subject` | subject | 商品主体 | textarea | 必填 |
| `usage-scene` | context | 使用场景 / 生活方式 | textarea | 必填 |
| `social-tone` | style | 真实感 / 高级感 / 年轻感 | single-select | 建议引导 |
| `cover-size` | output | 封面比例 | single-select | 专业增强 |

## 5. 海报与传播

## 5.1 `poster-event`

- 名称：活动海报
- 分类：海报与传播
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：快速生成活动宣传海报
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同活动多渠道版

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `headline` | subject | 活动主标题 | textarea | 必填 |
| `event-info` | context | 时间、地点、利益点 | textarea | 必填 |
| `visual-tone` | style | 高级感 / 热闹感 / 年轻感 | single-select | 建议引导 |
| `poster-size` | output | 竖版 / 横版 / 方图 | single-select | 专业增强 |

## 5.2 `poster-brand-key-visual`

- 名称：品牌主视觉海报
- 分类：海报与传播
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：更强调品牌调性与视觉控制
- 结果动作重点：
  - `retry-version`
  - `branch-version`
- 版本策略：同品牌多视觉分叉

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `brand-theme` | subject | 品牌主题 / 主张 | textarea | 必填 |
| `campaign-goal` | context | 传播目标 | textarea | 必填 |
| `brand-style` | style | 视觉调性 | textarea | 建议引导 |
| `kv-format` | output | KV 比例 / 展示规格 | single-select | 专业增强 |

## 5.3 `poster-social-cover`

- 名称：社媒封面图
- 分类：海报与传播
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：适合内容平台封面
- 结果动作重点：
  - `continue-edit`
  - `retry-version`
- 版本策略：同主题多封面候选

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `cover-theme` | subject | 内容主题 | textarea | 必填 |
| `content-focus` | context | 想突出的人物 / 商品 / 标题 | textarea | 必填 |
| `cover-tone` | style | 抓眼 / 高级 / 轻松 | single-select | 建议引导 |
| `platform-ratio` | output | 平台比例 | single-select | 专业增强 |

## 5.4 `poster-banner`

- 名称：横版 Banner / KV
- 分类：海报与传播
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：适合活动页头图、宣传横幅
- 结果动作重点：
  - `retry-version`
  - `guided-refine`
- 版本策略：同 campaign 多尺寸派生

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `campaign-subject` | subject | 横幅主题 | textarea | 必填 |
| `banner-message` | context | 关键信息和 CTA | textarea | 必填 |
| `composition-focus` | style | 主视觉 / 文案留白 / 品牌露出 | single-select | 建议引导 |
| `banner-ratio` | output | 横版规格 | single-select | 专业增强 |

## 6. 人像与头像

## 6.1 `portrait-avatar-enhance`

- 名称：头像美化
- 分类：人像与头像
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：生成更适合头像使用的人像图
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同人物多风格候选

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `person-subject` | subject | 人物主体 | textarea | 必填 |
| `avatar-purpose` | context | 社媒头像 / 职业头像 / 个人展示 | single-select | 建议引导 |
| `portrait-style` | style | 自然 / 精致 / 高级 | single-select | 建议引导 |
| `avatar-ratio` | output | 头像比例 | single-select | 专业增强 |

## 6.2 `portrait-professional`

- 名称：职业形象照
- 分类：人像与头像
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：生成更职业、更稳定的人像
- 结果动作重点：
  - `retry-version`
  - `branch-version`
- 版本策略：同人物多职业风格派生

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `person-subject` | subject | 人物主体 | textarea | 必填 |
| `job-context` | context | 行业 / 职业身份 | textarea | 必填 |
| `professional-tone` | style | 干练 / 亲和 / 权威 | single-select | 建议引导 |
| `portrait-format` | output | 半身 / 近景 / 方图 | single-select | 专业增强 |

## 6.3 `portrait-stylized`

- 名称：人像风格化
- 分类：人像与头像
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：把人像做成更有风格感的结果
- 结果动作重点：
  - `branch-version`
  - `retry-version`
- 版本策略：同人物多风格分叉

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `person-subject` | subject | 人物主体 | textarea | 必填 |
| `style-goal` | context | 想变成什么风格 | textarea | 必填 |
| `stylization-level` | style | 轻度 / 中度 / 强风格 | single-select | 建议引导 |
| `output-crop` | output | 构图裁切 | single-select | 专业增强 |

## 6.4 `portrait-cover`

- 名称：社媒封面人像
- 分类：人像与头像
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：做人像主导的内容封面
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同人物多封面方向

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `person-subject` | subject | 人物主体 | textarea | 必填 |
| `cover-topic` | context | 内容主题 | textarea | 必填 |
| `cover-style` | style | 明亮 / 高级 / 年轻 | single-select | 建议引导 |
| `cover-format` | output | 平台比例 | single-select | 专业增强 |

## 7. 图片编辑工作流

## 7.1 `edit-keep-subject-swap-bg`

- 名称：保留主体换背景
- 分类：图片编辑工作流
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：图生图核心改图场景
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同主体多背景版本

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `original-subject` | subject | 要保留的主体 | textarea | 必填 |
| `new-background` | context | 替换后的背景 | textarea | 必填 |
| `preserve-level` | style | 主体保留程度 | single-select | 建议引导 |
| `output-ratio` | output | 输出比例 | single-select | 专业增强 |

## 7.2 `edit-remove-clutter`

- 名称：去杂物 / 去文字
- 分类：图片编辑工作流
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：移除画面中的干扰内容
- 结果动作重点：
  - `continue-edit`
  - `retry-version`
- 版本策略：同图多清理版本

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `remove-target` | subject | 要去掉的内容 | textarea | 必填 |
| `preserve-area` | context | 必须保留的区域 | textarea | 建议引导 |
| `cleanup-style` | style | 自然填补 / 干净极简 | single-select | 建议引导 |
| `crop-ratio` | output | 输出比例 | single-select | 专业增强 |

## 7.3 `edit-local-replace`

- 名称：局部替换
- 分类：图片编辑工作流
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：替换局部物体、细节或材质
- 结果动作重点：
  - `guided-refine`
  - `branch-version`
- 版本策略：同基线多局部方案

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `replace-target` | subject | 要替换的局部内容 | textarea | 必填 |
| `replace-result` | context | 替换成什么 | textarea | 必填 |
| `local-style` | style | 写实融入 / 风格表达 | single-select | 建议引导 |
| `local-range` | output | 替换范围提示 | single-select | 专业增强 |

## 7.4 `edit-repair-complete`

- 名称：局部补全 / 修复
- 分类：图片编辑工作流
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：补齐缺损区域或修复画面细节
- 结果动作重点：
  - `continue-edit`
  - `retry-version`
- 版本策略：同修复目标多补全版本

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `repair-target` | subject | 要补全或修复的区域 | textarea | 必填 |
| `repair-goal` | context | 想补成什么状态 | textarea | 必填 |
| `repair-style` | style | 自然修复 / 精修增强 | single-select | 建议引导 |
| `output-ratio` | output | 输出比例 | single-select | 专业增强 |

## 8. 空间与场景

## 8.1 `scene-living-room`

- 名称：客厅 / 室内场景图
- 分类：空间与场景
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：快速生成基础空间效果图
- 结果动作重点：
  - `continue-edit`
  - `guided-refine`
- 版本策略：同空间多氛围派生

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `space-type` | subject | 空间类型 | textarea | 必填 |
| `space-purpose` | context | 用途 / 风格定位 | textarea | 必填 |
| `space-mood` | style | 光线 / 氛围 / 材质感 | single-select | 建议引导 |
| `view-format` | output | 视角与比例 | single-select | 专业增强 |

## 8.2 `scene-retail-display`

- 名称：门店 / 展台展示图
- 分类：空间与场景
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：更适合商业空间或展示空间
- 结果动作重点：
  - `retry-version`
  - `branch-version`
- 版本策略：同空间多陈列方案

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `space-brand` | subject | 品牌或展示对象 | textarea | 必填 |
| `display-goal` | context | 展示目的 | textarea | 必填 |
| `display-style` | style | 商业感 / 科技感 / 高级感 | single-select | 建议引导 |
| `space-ratio` | output | 画面比例 | single-select | 专业增强 |

## 8.3 `scene-mood-refresh`

- 名称：空间氛围改造图
- 分类：空间与场景
- 推荐模式：`consumer`
- 推荐意图：`task`
- 场景目标：从现有空间方向继续改氛围
- 结果动作重点：
  - `continue-edit`
  - `branch-version`
- 版本策略：同空间多风格分叉

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `space-subject` | subject | 要改造的空间主体 | textarea | 必填 |
| `refresh-goal` | context | 想改成什么方向 | textarea | 必填 |
| `mood-style` | style | 温暖 / 冷静 / 极简 / 高级 | single-select | 建议引导 |
| `output-ratio` | output | 输出比例 | single-select | 专业增强 |

## 8.4 `scene-concept-showcase`

- 名称：场景概念展示图
- 分类：空间与场景
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：更偏概念展示和提案表现
- 结果动作重点：
  - `guided-refine`
  - `retry-version`
- 版本策略：同概念多视角方案

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `concept-subject` | subject | 场景概念主体 | textarea | 必填 |
| `concept-purpose` | context | 提案目的 / 展示用途 | textarea | 必填 |
| `concept-style` | style | 展示风格 | single-select | 建议引导 |
| `presentation-ratio` | output | 提案比例 | single-select | 专业增强 |

## 9. 插画与概念

## 9.1 `illustration-concept-art`

- 名称：概念插画
- 分类：插画与概念
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：生成方向明确的概念插画
- 结果动作重点：
  - `branch-version`
  - `retry-version`
- 版本策略：同概念多风格派生

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `story-subject` | subject | 主要主体 | textarea | 必填 |
| `story-world` | context | 世界观或场景关系 | textarea | 必填 |
| `art-style` | style | 插画风格 | textarea | 建议引导 |
| `art-format` | output | 输出比例 | single-select | 专业增强 |

## 9.2 `illustration-world-scene`

- 名称：世界观场景图
- 分类：插画与概念
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：做概念世界观与大场景表达
- 结果动作重点：
  - `guided-refine`
  - `branch-version`
- 版本策略：同世界观多镜头分叉

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `world-subject` | subject | 世界观主体 | textarea | 必填 |
| `world-lore` | context | 世界规则 / 关键设定 | textarea | 必填 |
| `visual-style` | style | 史诗 / 梦幻 / 科幻 / 留白 | single-select | 建议引导 |
| `scene-ratio` | output | 大场景比例 | single-select | 专业增强 |

## 9.3 `illustration-character-concept`

- 名称：角色概念图
- 分类：插画与概念
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：做角色设定与概念变体
- 结果动作重点：
  - `branch-version`
  - `retry-version`
- 版本策略：同角色多服装 / 多气质版本

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `character-core` | subject | 角色核心设定 | textarea | 必填 |
| `character-context` | context | 身份、故事、用途 | textarea | 必填 |
| `character-style` | style | 画风与气质 | textarea | 建议引导 |
| `character-sheet-format` | output | 立绘 / 半身 / 设定板 | single-select | 专业增强 |

## 9.4 `illustration-style-experiment`

- 名称：风格实验图
- 分类：插画与概念
- 推荐模式：`pro`
- 推荐意图：`panel`
- 场景目标：围绕同一主题做风格探索
- 结果动作重点：
  - `branch-version`
  - `retry-version`
- 版本策略：同主题多风格实验

字段定义：

| 字段 ID | 分组 | 说明 | 输入 | 要求 |
|---|---|---|---|---|
| `experiment-subject` | subject | 要实验的主体 | textarea | 必填 |
| `experiment-goal` | context | 想比较什么方向 | textarea | 必填 |
| `style-variants` | style | 风格组合方向 | multi-select | 建议引导 |
| `output-format` | output | 输出比例 | single-select | 专业增强 |

## 10. 开发建议

这 24 个模板不建议一次全上。

建议先按以下顺序落地：

### P0

- 商品白底图
- 商品换背景
- 活动海报
- 社媒封面图
- 保留主体换背景
- 去杂物 / 去文字

### P1

- 商品卖点展示图
- 商品种草图
- 品牌主视觉海报
- 横版 Banner / KV
- 头像美化
- 职业形象照

### P2

- 其余 12 个模板

## 11. 最小交付标准

第一批模板清单真正落地后，至少应该达到：

- 模板列表中可看到官方模板分类
- 官方模板能进入工作台
- 普通版能直接消费高频模板
- 专业版能消费更复杂模板
- 每个模板都能接 guided flow 和结果动作

## 12. 下一步承接

这份模板清单之后，最自然的下一步不是再写概念文档，而是进入开发实施层：

1. 平台模板注册表代码结构设计
2. 第一批 6 个 P0 模板的代码化实现方案
3. 模板页官方模板区改造方案

