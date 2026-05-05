import { describe, expect, it } from 'vitest'
import type { ConsumerGuidedFlowSnapshot } from '@/features/studio-consumer/consumerGuidedFlow'
import type { GalleryImage } from './works.types'
import { getStudioFlowScene } from '@/features/prompt-templates/studioFlowSemantic'
import {
  buildTaskReplayWork,
  getTaskVersionSourceSummary,
  getWorkReplayHint,
  getWorkReplayReferenceSummary,
  getWorkReplayStatusText,
  getWorkVersionSourceSummary,
} from './workReplay'

describe('workReplay version summaries', () => {
  it('builds layered work version summaries for multi-round branches', () => {
    const workSummary = getWorkVersionSourceSummary({
      mode: 'image2image',
      variation: '保留主体，压暗背景',
      promptText: '保留人物主体，背景更干净，偏杂志风',
      promptSnippet: '保留人物主体，背景更干净',
      size: '1536x1024',
      quality: 'high',
      providerModel: 'gpt-image-1',
      generationSnapshot: {
        id: 'snapshot-1',
        createdAt: Date.now(),
        mode: 'image2image',
        prompt: '请求 Prompt',
        requestPrompt: '保留人物主体，背景更干净，偏杂志风',
        workspacePrompt: '人物主体保留，背景更干净',
        size: '1536x1024',
        quality: 'high',
        model: 'gpt-image-1',
        providerId: 'openai',
        apiUrl: '',
        requestUrl: '',
        stream: true,
        guidedFlow: {
          version: 1,
          guideId: 'portrait-refine',
          sceneId: 'image-edit',
          scene: getStudioFlowScene('image-edit'),
          guideTitle: '人像细化',
          guideDescription: '补充主体与背景要求',
          basePrompt: '人像',
          promptText: '人像精修',
          summary: '主体更稳定，背景更克制',
          questionOrder: ['subject', 'background'],
          totalQuestionCount: 2,
          completedQuestionCount: 2,
          steps: [],
          updatedAt: Date.now(),
        },
        references: {
          count: 2,
          note: '任务快照已保存全部参考图。父节点：父节点来自上一版作品。',
          sources: [
            { source: 'work' as const, name: '上一版', src: 'https://example.com/work.png' },
            { source: 'upload' as const, name: '补充背景', src: 'https://example.com/upload.png' },
          ],
        },
      },
    })

    expect(workSummary.originLabel).toBe('来自上一版 + 上传图继续改')
    expect(workSummary.sourceKind).toBe('mixed-chain')
    expect(workSummary.sourceKindLabel).toBe('混合参考派生')
    expect(workSummary.sourceDecisionLabel).toContain('历史作品和上传参考图')
    expect(workSummary.sceneLabel).toBe('图片继续修改')
    expect(workSummary.structureLabel).toContain('人像细化')
    expect(workSummary.nodePathLabel).toContain('节点链：')
    expect(workSummary.deltaHeadline).toContain('这一版主要变化')
    expect(workSummary.parentDeltaLabel).toContain('和父节点比')
    expect(workSummary.sourceDeltaLabel).toContain('和来源版比')
    expect(workSummary.quickDeltaLabels.length).toBeGreaterThan(0)
    expect(workSummary.recommendedActionId).toBe('branch-version')
    expect(workSummary.recommendedActionLabel).toBe('从这一版分叉')
    expect(workSummary.recommendedActionSummary).toContain('从这一版分叉')
    expect(workSummary.decisionSummary).toContain('更适合从这一版分叉')
    expect(workSummary.recommendedDirectLinkIds).toEqual(['guided', 'prompt', 'parameters'])
    expect(workSummary.recommendedDirectLinksLabel).toContain('先看：')
    expect(workSummary.actionDecisions.some((item) => item.recommended)).toBe(true)
    expect(workSummary.directLinks.some((item) => item.id === 'template')).toBe(true)
    expect(workSummary.directLinks.some((item) => item.id === 'parameters')).toBe(true)
    expect(workSummary.directLinks.some((item) => item.id === 'prompt')).toBe(true)
    expect(workSummary.deltaItems.some((item) => item.id === 'guided')).toBe(true)
    expect(workSummary.deltaItems.some((item) => item.id === 'parameters')).toBe(true)
    expect(workSummary.currentLabel).toContain('当前版追问')
    expect(workSummary.parentLabel).toContain('父节点：')
    expect(workSummary.ancestorLabel).toContain('更早来源：')
    expect(workSummary.guidedFlowLabel).toContain('追问：')
    expect(workSummary.guidedFlowLabel).toContain('主体更稳定')
    expect(workSummary.parameterLabel).toContain('参数：图生图')
    expect(workSummary.referenceLabel).toContain('参考：恢复 1/2')
    expect(workSummary.promptLabel).toContain('请求：')
  })

  it('builds task summaries that keep retry lineage readable', () => {
    const replayWork: Pick<
      GalleryImage,
      | 'mode'
      | 'drawIndex'
      | 'variation'
      | 'promptText'
      | 'promptSnippet'
      | 'size'
      | 'quality'
      | 'providerModel'
      | 'generationSnapshot'
    > = {
      mode: 'draw-image2image' as const,
      drawIndex: 1,
      variation: '保留人物，强化霓虹',
      promptText: '人物不变，霓虹更明显',
      promptSnippet: '人物不变，霓虹更明显',
      size: '1024x1536',
      quality: 'medium',
      providerModel: 'gpt-image-1',
      generationSnapshot: {
        id: 'snapshot-2',
        createdAt: Date.now(),
        mode: 'draw-image2image' as const,
        prompt: '请求 Prompt',
        requestPrompt: '人物不变，霓虹更明显',
        workspacePrompt: '人物不变，霓虹更明显',
        size: '1024x1536',
        quality: 'medium',
        model: 'gpt-image-1',
        providerId: 'openai',
        apiUrl: '',
        requestUrl: '',
        stream: false,
        references: {
          count: 1,
          note: '任务快照已保存全部参考图。父节点：任务 abcdef12 的同一版结果。',
          sources: [
            {
              source: 'work' as const,
              name: '上一轮结果',
              src: 'https://example.com/work-2.png',
            },
          ],
        },
      },
    }

    const taskSummary = getTaskVersionSourceSummary(
      {
        id: 'task-2',
        parentTaskId: 'abcdef123456',
        retryAttempt: 2,
        rootTaskId: 'root-task-1',
        drawIndex: 1,
        variation: '保留人物，强化霓虹',
        payload: {
          mode: 'draw-image2image',
          title: '夜景海报',
          meta: '电影感',
          promptText: '人物不变，霓虹更明显',
          workspacePrompt: '人物不变，霓虹更明显',
          requestPrompt: '人物不变，霓虹更明显',
          size: '1024x1536',
          quality: 'medium',
          model: 'gpt-image-1',
          providerId: 'openai',
          stream: false,
          referenceImages: [{ source: 'work' as const, name: '上一轮结果', src: 'https://example.com/work-2.png' }],
          draw: {
            count: 4,
            strategy: 'smart',
            concurrency: 2,
            delayMs: 0,
            retries: 2,
            timeoutSec: 120,
            safeMode: true,
            variationStrength: 'medium',
            dimensions: ['style'],
            batchId: 'batch-1',
            drawIndex: 1,
            variation: '保留人物，强化霓虹',
          },
        },
      },
      replayWork,
    )

    expect(taskSummary.originLabel).toBe('来自上一轮结果的同版重试')
    expect(taskSummary.sourceKind).toBe('task-retry')
    expect(taskSummary.sourceKindLabel).toBe('同版重试')
    expect(taskSummary.sourceDecisionLabel).toContain('同一版本的重试链')
    expect(taskSummary.sceneLabel).toBe('图片继续修改')
    expect(taskSummary.structureLabel).toContain('未挂接追问')
    expect(taskSummary.nodePathLabel).toContain('同版重试')
    expect(taskSummary.deltaHeadline).toContain('同版尝试')
    expect(taskSummary.parentDeltaLabel).toContain('保留同一版目标')
    expect(taskSummary.sourceDeltaLabel).toContain('同一来源快照')
    expect(taskSummary.quickDeltaLabels).toContain('重试链重试')
    expect(taskSummary.recommendedActionId).toBe('retry-version')
    expect(taskSummary.recommendedActionLabel).toBe('按这次参数重跑')
    expect(taskSummary.recommendedActionSummary).toContain('保留当前目标重试')
    expect(taskSummary.decisionSummary).toContain('更适合重试这一版')
    expect(taskSummary.recommendedDirectLinkIds).toEqual(['parameters', 'references', 'prompt'])
    expect(taskSummary.recommendedDirectLinksLabel).toContain('参数')
    expect(taskSummary.directLinks.some((item) => item.id === 'references')).toBe(true)
    expect(taskSummary.deltaItems[0]?.id).toBe('retry')
    expect(taskSummary.currentLabel).toContain('第 3 次同版尝试')
    expect(taskSummary.parentLabel).toContain('父节点：任务 abcdef12')
    expect(taskSummary.ancestorLabel).toContain('根任务')
    expect(taskSummary.parameterLabel).toContain('参数：图生图')
    expect(taskSummary.referenceLabel).toContain('参考：恢复 1/1')
  })

  it('extends replay reference summary with current and ancestor context', () => {
    const summary = getWorkReplayReferenceSummary({
      mode: 'text2image',
      promptText: '白底产品图',
      promptSnippet: '白底产品图',
      size: '1024x1024',
      quality: 'auto',
      providerModel: 'gpt-image-1',
      generationSnapshot: {
        id: 'snapshot-3',
        createdAt: Date.now(),
        mode: 'text2image',
        prompt: '白底产品图',
        requestPrompt: '白底产品图',
        workspacePrompt: '白底产品图',
        size: '1024x1024',
        quality: 'auto',
        model: 'gpt-image-1',
        providerId: 'openai',
        apiUrl: '',
        requestUrl: '',
        stream: false,
      },
    })

    expect(summary.currentSummary).toContain('当前版描述')
    expect(summary.guidedSummary).toContain('当前没有挂接正式追问结果')
    expect(summary.parameterSummary).toContain('参数：文生图')
    expect(summary.ancestorSummary).toContain('更早来源：当前仍在这个主题的首版主线上继续推进')
    expect(getWorkReplayStatusText(summary)).toContain('可直接回流')
    expect(getWorkReplayHint('work', false, summary)).toContain('直接恢复到工作台')
  })

  it('marks replayed guided flow as returning to the same skill loop', () => {
    const replayGuidedFlow: ConsumerGuidedFlowSnapshot = {
      version: 1,
      guideId: 'template:tpl-product',
      sceneId: 'product-shot',
      scene: getStudioFlowScene('product-shot'),
      guideTitle: '商品模板 · 模板追问',
      guideDescription: '商品追问',
      basePrompt: '商品图',
      promptText: '商品图',
      summary: '用途场景：电商主图 / 背景方向：白底',
      questionOrder: ['usageScenario', 'backgroundStyle'],
      totalQuestionCount: 2,
      completedQuestionCount: 2,
      steps: [],
      sourceType: 'template',
      templateId: 'tpl-product',
      templateTitle: '商品模板',
      followUpMode: 'template-guided',
      followUpLabel: '模板追问 2/2 步',
      actionPriority: ['continue-edit', 'guided-refine', 'retry-version'],
      defaultActionId: 'continue-edit',
      updatedAt: Date.now(),
    }

    const replayWork = {
      promptText: '做一张更干净的商品主图',
      promptSnippet: '做一张更干净的商品主图',
      mode: 'image2image' as const,
      providerModel: 'gpt-image-1',
      size: '1024x1024',
      quality: 'high',
      generationSnapshot: {
        id: 'snapshot-replay',
        createdAt: Date.now(),
        mode: 'image2image' as const,
        prompt: '请求 Prompt',
        requestPrompt: '做一张更干净的商品主图',
        workspacePrompt: '做一张更干净的商品主图',
        size: '1024x1024',
        quality: 'high',
        model: 'gpt-image-1',
        providerId: 'openai',
        apiUrl: '',
        requestUrl: '',
        stream: false,
        guidedFlow: replayGuidedFlow,
      },
    } satisfies Pick<
      GalleryImage,
      | 'mode'
      | 'drawIndex'
      | 'variation'
      | 'promptText'
      | 'promptSnippet'
      | 'size'
      | 'quality'
      | 'providerModel'
      | 'generationSnapshot'
    >

    const task = {
      id: 'task-replay-1',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      payload: {
        mode: 'image2image' as const,
        title: '商品主图',
        meta: '电商',
        promptText: '做一张更干净的商品主图',
        workspacePrompt: '做一张更干净的商品主图',
        requestPrompt: '做一张更干净的商品主图',
        size: '1024x1024',
        quality: 'high',
        model: 'gpt-image-1',
        providerId: 'openai',
        stream: false,
        referenceImages: [],
      },
    }

    const built = getTaskVersionSourceSummary(task as never, replayWork)

    expect(built.guidedFlowLabel).toContain('追问：当前版本已回到 Skill')
    expect(built.structureLabel).toContain('版本回流')
    expect(built.directLinks.find((item) => item.id === 'guided')?.summary).toContain('追问')
  })

  it('builds replay work snapshots from task contract fields consistently', () => {
    const replayed = buildTaskReplayWork({
      id: 'task-replay-contract',
      userId: 'user-1',
      status: 'failed',
      retryAttempt: 0,
      rootTaskId: 'task-replay-contract',
      retryable: true,
      createdAt: new Date(10).toISOString(),
      updatedAt: new Date(20).toISOString(),
      payload: {
        mode: 'draw-image2image',
        title: '夜景商品图',
        meta: '抽卡',
        promptText: '保留主体，背景更克制',
        workspacePrompt: '保留主体',
        requestPrompt: '保留主体，背景更克制',
        snapshotId: 'snapshot-contract',
        size: '1536x1024',
        quality: 'low',
        model: 'gpt-image-1',
        providerId: 'openai',
        stream: true,
        referenceImages: [
          {
            source: 'work',
            name: '上一版',
            src: 'https://example.com/work.png',
          },
        ],
        draw: {
          count: 4,
          strategy: 'smart',
          concurrency: 2,
          delayMs: 0,
          retries: 2,
          timeoutSec: 90,
          safeMode: true,
          variationStrength: 'medium',
          dimensions: ['style'],
          batchId: 'batch-contract',
          drawIndex: 1,
          variation: '保留主体',
        },
      },
    })

    expect(replayed.mode).toBe('draw-image2image')
    expect(replayed.quality).toBe('low')
    expect(replayed.generationSnapshot?.requestPrompt).toBe('保留主体，背景更克制')
    expect(replayed.generationSnapshot?.workspacePrompt).toBe('保留主体')
    expect(replayed.generationSnapshot?.stream).toBe(true)
    expect(replayed.generationSnapshot?.draw?.variation).toBe('保留主体')
    expect(replayed.generationSnapshot?.contract?.references?.count).toBe(1)
  })

  it('replays task work with contract fields overriding stale top-level snapshot values', () => {
    const replayed = buildTaskReplayWork(
      {
        id: 'task-replay-canonical',
        userId: 'user-1',
        status: 'succeeded',
        retryAttempt: 0,
        rootTaskId: 'task-replay-canonical',
        retryable: true,
        createdAt: new Date(30).toISOString(),
        updatedAt: new Date(40).toISOString(),
        payload: {
          mode: 'image2image',
          title: '商品修图',
          meta: '修图',
          promptText: '按合同请求继续',
          workspacePrompt: '按合同工作区继续',
          requestPrompt: '按合同请求继续',
          snapshotId: 'snapshot-canonical',
          size: '1536x1024',
          quality: 'high',
          model: 'gpt-image-1',
          providerId: 'openai',
          stream: true,
          referenceImages: [],
        },
        result: {
          generationSnapshot: {
            id: 'snapshot-canonical',
            createdAt: 30,
            mode: 'text2image',
            prompt: '旧顶层请求',
            requestPrompt: '旧顶层请求',
            workspacePrompt: '旧顶层工作区',
            size: '1024x1024',
            quality: 'low',
            model: 'legacy-model',
            providerId: 'legacy-provider',
            apiUrl: '/legacy',
            requestUrl: '/legacy/request',
            stream: false,
            contract: {
              version: 1 as const,
              scene: getStudioFlowScene('image-edit'),
              prompt: {
                request: '合同请求',
                workspace: '合同工作区',
              },
              parameters: {
                mode: 'image2image',
                size: '1536x1024',
                quality: 'high',
                model: 'gpt-image-1',
                providerId: 'openai',
                stream: true,
              },
              guidedFlow: null,
            },
          },
        },
      } as never,
    )

    expect(replayed.mode).toBe('image2image')
    expect(replayed.providerModel).toBe('gpt-image-1')
    expect(replayed.size).toBe('1536x1024')
    expect(replayed.quality).toBe('high')
    expect(replayed.promptText).toBe('合同请求')
    expect(replayed.generationSnapshot?.requestPrompt).toBe('合同请求')
    expect(replayed.generationSnapshot?.providerId).toBe('openai')
  })

  it('does not treat upload blob references as restorable replay inputs', () => {
    const summary = getWorkReplayReferenceSummary({
      mode: 'image2image',
      promptText: '继续改这一版',
      promptSnippet: '继续改这一版',
      size: '1024x1024',
      quality: 'high',
      providerModel: 'gpt-image-1',
      generationSnapshot: {
        id: 'snapshot-upload-blob',
        createdAt: Date.now(),
        mode: 'image2image',
        prompt: '继续改这一版',
        requestPrompt: '继续改这一版',
        workspacePrompt: '继续改这一版',
        size: '1024x1024',
        quality: 'high',
        model: 'gpt-image-1',
        providerId: 'openai',
        apiUrl: '',
        requestUrl: '',
        stream: false,
        references: {
          count: 1,
          note: '任务快照记录了上传图。',
          sources: [
            {
              source: 'upload',
              name: '本地上传图',
              src: 'blob:https://example.com/local-upload',
            },
          ],
        },
      },
    })

    expect(summary.restorableReferenceCount).toBe(0)
    expect(summary.missingReferenceCount).toBe(1)
    expect(summary.canAutoGenerate).toBe(false)
  })
})
