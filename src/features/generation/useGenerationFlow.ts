import type { Dispatch, FormEvent, MutableRefObject, SetStateAction } from 'react'
import { drawStrategyOptions, variationStrengthText } from '@/features/draw-card/drawCard.constants'
import type {
  DrawBatch,
  DrawStrategy,
  DrawTask,
  VariationStrength,
} from '@/features/draw-card/drawCard.types'
import {
  clampDrawConcurrency,
  clampDrawCount,
  pickVariationPrompts,
} from '@/features/draw-card/drawCard.utils'
import {
  type CreateGenerationTaskInput,
  createGenerationTask,
  type UpdateGenerationTaskInput,
  updateGenerationTask,
} from '@/features/generation/generation.api'
import {
  buildGenerationContractSnapshot,
  buildGenerationReferenceSnapshot,
  canRestoreGenerationReferenceSource,
} from '@/features/generation/generation.contract'
import { singleGenerationTimeoutSec } from '@/features/generation/generation.constants'
import { requestGenerationImage } from '@/features/generation/generation.request'
import type {
  GenerationContractSnapshot,
  GenerationError,
  GenerationMode,
  GenerationRequestOptions,
  GenerationSnapshot,
  GenerationStage,
  GenerationStatus,
} from '@/features/generation/generation.types'
import type { StudioFlowScene } from '@/features/prompt-templates/studioFlowSemantic'
import type { ConsumerGuidedFlowSnapshot } from '@/features/studio-consumer/consumerGuidedFlow'
import {
  validateGenerationExecutionConfig,
  validateGenerationInputState,
} from '@/features/generation/generation.validation'
import type { ProviderConfig } from '@/features/provider/provider.types'
import type { ReferenceImage } from '@/features/references/reference.types'
import { upsertStoredWork } from '@/features/works/works.storage'
import type { GalleryImage } from '@/features/works/works.types'
import { getErrorDisplay } from '@/shared/errors/app-error'
import { sleep } from '@/shared/utils/sleep'

type UseGenerationFlowOptions = {
  config: ProviderConfig
  providerLoading: boolean
  requestUrl: string
  editRequestUrl: string
  prompt: string
  studioMode: 'create' | 'draw'
  size: string
  quality: string
  stream: boolean
  referenceImages: ReferenceImage[]
  hasReferenceImage: boolean
  drawCount: number
  drawStrategy: DrawStrategy
  drawConcurrency: number
  drawSafeMode: boolean
  drawTimeoutSec: number
  drawDelayMs: number
  drawRetries: number
  variationStrength: VariationStrength
  enabledVariationDimensions: string[]
  scene?: StudioFlowScene | null
  consumerGuidedFlow?: ConsumerGuidedFlowSnapshot | null
  buildPrompt: (extraPrompt?: string) => string
  setSettingsOpen: (open: boolean) => void
  setGallery: Dispatch<SetStateAction<GalleryImage[]>>
  setDrawTasks: Dispatch<SetStateAction<DrawTask[]>>
  setDrawBatches: Dispatch<SetStateAction<DrawBatch[]>>
  setActiveBatchId: Dispatch<SetStateAction<string>>
  setStatus: Dispatch<SetStateAction<GenerationStatus>>
  setStatusText: Dispatch<SetStateAction<string>>
  setResponseText: Dispatch<SetStateAction<string>>
  setLiveImageSrc: Dispatch<SetStateAction<string>>
  setPreviewImage: Dispatch<SetStateAction<GalleryImage | null>>
  setStage: Dispatch<SetStateAction<GenerationStage>>
  setElapsedMs: Dispatch<SetStateAction<number>>
  setDebounceMs: Dispatch<SetStateAction<number>>
  setDrawQueuePaused: Dispatch<SetStateAction<boolean>>
  abortRef: MutableRefObject<AbortController | null>
  cancelRequestedRef: MutableRefObject<boolean>
  drawQueuePausedRef: MutableRefObject<boolean>
  taskControllersRef: MutableRefObject<Map<string, AbortController>>
  drawTaskSnapshotsRef: MutableRefObject<Map<string, DrawTask>>
  pauseResolversRef: MutableRefObject<Array<() => void>>
  debounceTimerRef: MutableRefObject<number | null>
  startedAtRef: MutableRefObject<number>
  status: GenerationStatus
}

function isActiveDrawStatus(status: DrawTask['status']) {
  return (
    status === 'pending' || status === 'running' || status === 'receiving' || status === 'retrying'
  )
}

function isFinalDrawStatus(status: DrawTask['status']) {
  return (
    status === 'success' ||
    status === 'failed' ||
    status === 'cancelled' ||
    status === 'timeout' ||
    status === 'interrupted'
  )
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

function isGenerationError(value: unknown): value is GenerationError {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'code' in value &&
      'message' in value &&
      'retryable' in value,
  )
}

function buildTaskResult(image: GalleryImage) {
  return {
    workId: image.id,
    imageUrl: image.src,
    meta: image.meta,
    title: image.title,
    promptText: image.promptText,
    promptSnippet: image.promptSnippet,
    size: image.size,
    quality: image.quality,
    providerModel: image.providerModel,
    snapshotId: image.snapshotId,
    mode: image.mode,
    batchId: image.batchId,
    drawIndex: image.drawIndex,
    variation: image.variation,
    generationSnapshot: image.generationSnapshot as GenerationSnapshot | undefined,
  }
}

function getDrawFailureStatus(error?: GenerationError): DrawTask['status'] {
  if (error?.code === 'timeout' || error?.code === 'gateway-timeout') return 'timeout'
  return 'failed'
}

function getServerFailureStatus(error?: GenerationError): UpdateGenerationTaskInput['status'] {
  if (error?.code === 'timeout' || error?.code === 'gateway-timeout') return 'timeout'
  return 'failed'
}

function getRetryDelayMs(attempt: number) {
  return Math.min(5000, 1000 * 2 ** Math.max(0, attempt - 1))
}

export function useGenerationFlow({
  config,
  providerLoading,
  requestUrl,
  editRequestUrl,
  prompt,
  studioMode,
  size,
  quality,
  stream,
  referenceImages,
  hasReferenceImage,
  drawCount,
  drawStrategy,
  drawConcurrency,
  drawSafeMode,
  drawTimeoutSec,
  drawDelayMs,
  drawRetries,
  variationStrength,
  enabledVariationDimensions,
  scene = null,
  consumerGuidedFlow = null,
  buildPrompt,
  setSettingsOpen,
  setGallery,
  setDrawTasks,
  setDrawBatches,
  setActiveBatchId,
  setStatus,
  setStatusText,
  setResponseText,
  setLiveImageSrc,
  setPreviewImage,
  setStage,
  setElapsedMs,
  setDebounceMs,
  setDrawQueuePaused,
  abortRef,
  cancelRequestedRef,
  drawQueuePausedRef,
  taskControllersRef,
  drawTaskSnapshotsRef,
  pauseResolversRef,
  debounceTimerRef,
  startedAtRef,
  status,
}: UseGenerationFlowOptions) {
  function validateGenerationExecution() {
    if (providerLoading) {
      setStatus('idle')
      setStage('idle')
      setStatusText('正在恢复已保存的接入配置，请稍候再试')
      return false
    }

    const validation = validateGenerationExecutionConfig(config)
    if (!validation.ok) {
      setStatus('error')
      setStage('error')
      setStatusText(validation.message)
      if (validation.openSettings) setSettingsOpen(true)
      return false
    }
    return true
  }

  function validateGenerationInput() {
    if (!validateGenerationExecution()) return false

    const validation = validateGenerationInputState(config, prompt)
    if (!validation.ok) {
      setStatus('error')
      setStage('error')
      setStatusText(validation.message)
      if (validation.openSettings) setSettingsOpen(true)
      return false
    }
    return true
  }

  function buildReferenceImagesFromContract(
    contract?: GenerationContractSnapshot | null,
  ): ReferenceImage[] {
    if (!contract?.references?.sources.length) return []
    return contract.references.sources.flatMap((reference, index) => {
      if (!canRestoreGenerationReferenceSource(reference) || !reference.src) return []
      return [
        {
          id: crypto.randomUUID(),
          src: reference.src,
          name:
            reference.name ||
            `${reference.source === 'work' ? '作品区参考图' : '上传参考图'} #${index + 1}`,
          source: reference.source,
          assetId: reference.assetId,
          assetRemoteKey: reference.assetRemoteKey,
          workId: reference.workId,
          workTitle: reference.workTitle,
        },
      ]
    })
  }

  async function persistGeneratedWork(image: GalleryImage) {
    return await upsertStoredWork(image)
  }

  function syncTaskSnapshots(tasks: DrawTask[]) {
    drawTaskSnapshotsRef.current = new Map(tasks.map((task) => [task.id, task]))
  }

  function buildFlowGenerationContract(options: {
    mode: GenerationMode
    requestPrompt: string
    workspacePrompt: string
    qualityValue?: string
    streamValue?: boolean
    drawSnapshot?: GenerationRequestOptions['drawSnapshot']
  }): GenerationContractSnapshot {
    return buildGenerationContractSnapshot({
      scene: scene ?? consumerGuidedFlow?.scene ?? undefined,
      requestPrompt: options.requestPrompt,
      workspacePrompt: options.workspacePrompt,
      mode: options.mode,
      size,
      quality: options.qualityValue ?? quality,
      model: config.model,
      providerId: config.providerId,
      stream: options.streamValue ?? stream,
      references: buildGenerationReferenceSnapshot(referenceImages),
      draw: options.drawSnapshot,
      guidedFlow: consumerGuidedFlow,
    })
  }

  function buildGenerationTaskPayload(options: {
    contract: GenerationContractSnapshot
    title: string
    meta: string
    snapshotId?: string
  }): CreateGenerationTaskInput {
    const references = options.contract.references?.sources.flatMap((reference) =>
      reference.src
        ? [
            {
              source: reference.source,
              name: reference.name,
              src: reference.src,
              assetId: reference.assetId,
              assetRemoteKey: reference.assetRemoteKey,
            },
          ]
        : [],
    )
    return {
      mode: options.contract.parameters.mode,
      title: options.title,
      meta: options.meta,
      promptText: options.contract.prompt.request,
      workspacePrompt: options.contract.prompt.workspace,
      requestPrompt: options.contract.prompt.request,
      snapshotId: options.snapshotId,
      size: options.contract.parameters.size,
      quality: options.contract.parameters.quality,
      model: options.contract.parameters.model,
      providerId: options.contract.parameters.providerId,
      stream: options.contract.parameters.stream,
      referenceImages: references?.length ? references : undefined,
      draw: options.contract.draw,
    }
  }

  async function safeCreateGenerationTask(payload: CreateGenerationTaskInput) {
    try {
      return await createGenerationTask(payload)
    } catch {
      return null
    }
  }

  function syncRemoteTask(
    generationTaskId: string | undefined,
    payload: UpdateGenerationTaskInput,
  ) {
    if (!generationTaskId) return
    void updateGenerationTask(generationTaskId, payload).catch(() => undefined)
  }

  function patchTask(
    taskId: string,
    patch: Partial<DrawTask>,
    remotePatch?: UpdateGenerationTaskInput,
  ) {
    const currentTask = drawTaskSnapshotsRef.current.get(taskId)
    const nextPatch = {
      ...patch,
      updatedAt: patch.updatedAt ?? Date.now(),
    }
    setDrawTasks((items) => {
      const nextItems = items.map((item) => (item.id === taskId ? { ...item, ...nextPatch } : item))
      syncTaskSnapshots(nextItems)
      return nextItems
    })
    const generationTaskId = patch.generationTaskId ?? currentTask?.generationTaskId
    if (remotePatch) syncRemoteTask(generationTaskId, remotePatch)
  }

  function updateBatchCounts(batchId: string) {
    const tasks = [...drawTaskSnapshotsRef.current.values()].filter(
      (task) => task.batchId === batchId,
    )
    setDrawBatches((items) =>
      items.map((item) =>
        item.id === batchId
          ? {
              ...item,
              successCount: tasks.filter((task) => task.status === 'success').length,
              failedCount: tasks.filter((task) => task.status === 'failed').length,
              cancelledCount: tasks.filter((task) => task.status === 'cancelled').length,
              interruptedCount: tasks.filter((task) => task.status === 'interrupted').length,
              timeoutCount: tasks.filter((task) => task.status === 'timeout').length,
            }
          : item,
      ),
    )
  }

  function wakePausedQueue() {
    pauseResolversRef.current.splice(0).forEach((resolve) => {
      resolve()
    })
  }

  async function waitForQueueResume() {
    while (drawQueuePausedRef.current && !cancelRequestedRef.current) {
      setStage('queued')
      setStatusText('抽卡队列已暂停，运行中任务完成后不再领取新任务')
      await new Promise<void>((resolve) => {
        pauseResolversRef.current.push(resolve)
      })
    }
    if (cancelRequestedRef.current) throw new DOMException('cancelled', 'AbortError')
  }

  async function requestGeneration(
    options: GenerationRequestOptions,
    overrides?: {
      referenceImages?: ReferenceImage[]
      hasReferenceImage?: boolean
    },
  ) {
    const resolvedReferenceImages = overrides?.referenceImages ?? referenceImages
    return requestGenerationImage(
      {
        config,
        requestUrl,
        editRequestUrl,
        size,
        quality,
        stream,
        referenceImages: resolvedReferenceImages,
        hasReferenceImage:
          overrides?.hasReferenceImage ?? resolvedReferenceImages.length > 0,
        abortRef,
        setStage,
        setResponseText,
        setLiveImageSrc,
        setPreviewImage,
      },
      options,
    )
  }

  async function runGeneration() {
    if (!validateGenerationInput() || abortRef.current) return
    cancelRequestedRef.current = false
    const snapshotId = crypto.randomUUID()
    const workspacePrompt = prompt.trim()
    const requestPrompt = buildPrompt()
    const mode: GenerationMode = hasReferenceImage ? 'image2image' : 'text2image'
    const title = prompt.slice(0, 28)
    const meta = `${hasReferenceImage ? '图生图' : '文生图'} · ${config.model} · ${size} · ${quality}`
    const contract = buildFlowGenerationContract({
      mode,
      requestPrompt,
      workspacePrompt,
    })
    const payload = buildGenerationTaskPayload({
      contract,
      title,
      meta,
      snapshotId,
    })
    const createdTask = await safeCreateGenerationTask(payload)
    const startedAt = Date.now()

    startedAtRef.current = startedAt
    setStatus('loading')
    setStage('connecting')
    setElapsedMs(0)
    setStatusText('正在连接生图服务')
    setResponseText('')
    setLiveImageSrc('')
    setPreviewImage(null)

    syncRemoteTask(createdTask?.id, { status: 'running', progress: 15 })

    try {
      const nextImage = await requestGeneration({
        promptText: contract.prompt.request,
        workspacePrompt: contract.prompt.workspace,
        contract,
        guidedFlow: contract.guidedFlow,
        scene: contract.scene,
        mode: contract.parameters.mode,
        title,
        meta,
        timeoutSec: singleGenerationTimeoutSec,
        snapshotId,
        onReceiveImage: () => {
          syncRemoteTask(createdTask?.id, { status: 'running', progress: 75 })
        },
      })
      if (cancelRequestedRef.current) {
        setStatus('idle')
        setStage('cancelled')
        setStatusText('已取消当前生成任务')
        return
      }
      const savedImage = await persistGeneratedWork(nextImage)
      setGallery((items) => [savedImage, ...items])
      setPreviewImage(savedImage)
      setStatus('success')
      setStage('success')
      setStatusText(
        savedImage.src ? '生成成功，图片已加入作品区' : '请求成功，未解析到图片，已保留响应',
      )
      const result = buildTaskResult(savedImage)
      syncRemoteTask(createdTask?.id, { status: 'succeeded', progress: 100, result })
    } catch (error) {
      if (isAbortError(error) || (isGenerationError(error) && error.code === 'abort')) {
        setStatus('idle')
        setStage('cancelled')
        setStatusText('已取消当前生成任务')
        syncRemoteTask(createdTask?.id, {
          status: 'cancelled',
          errorMessage: '用户已取消当前生成任务',
        })
        return
      }
      const generationError = isGenerationError(error) ? error : undefined
      const failureStatus = getServerFailureStatus(generationError)
      const errorDisplay = getErrorDisplay(generationError ?? error)
      setStatus('error')
      setStage('error')
      setStatusText(`生成失败：${errorDisplay.title}`)
      syncRemoteTask(createdTask?.id, {
        status: failureStatus,
        errorMessage: generationError?.message ?? '未知错误',
      })
    } finally {
      startedAtRef.current = 0
      abortRef.current = null
    }
  }

  function buildDrawRequestOptions(
    task: DrawTask,
    attempt: number,
    total: number,
    concurrency: number,
    workspacePrompt: string,
    drawMode: GenerationMode,
    batchSnapshotId: string,
    abortController: AbortController,
    contractOverride?: GenerationContractSnapshot,
  ): GenerationRequestOptions {
    const drawSnapshot = {
      count: total,
      strategy: drawStrategy,
      concurrency,
      delayMs: drawDelayMs,
      retries: drawRetries,
      timeoutSec: drawTimeoutSec,
      safeMode: drawSafeMode,
      variationStrength,
      dimensions: [...enabledVariationDimensions],
      batchId: task.batchId,
      batchSnapshotId,
      drawIndex: task.index,
      variation: task.variation,
    } satisfies NonNullable<GenerationRequestOptions['drawSnapshot']>
    const contract =
      contractOverride ??
      buildFlowGenerationContract({
        mode: drawMode,
        requestPrompt: task.prompt,
        workspacePrompt,
        qualityValue: drawSafeMode ? 'low' : quality,
        streamValue: true,
        drawSnapshot,
      })
    return {
      promptText: contract.prompt.request,
      workspacePrompt: contract.prompt.workspace,
      contract,
      mode: contract.parameters.mode,
      title: task.title,
      meta: task.meta,
      variation: task.variation,
      batchId: task.batchId,
      drawIndex: task.index,
      taskId: task.id,
      snapshotId: task.snapshotId,
      timeoutSec: drawTimeoutSec,
      qualityValue: contract.parameters.quality,
      streamValue: contract.parameters.stream,
      guidedFlow: contract.guidedFlow,
      scene: contract.scene,
      previewMode: 'none',
      abortController,
      drawSnapshot,
      onReceiveImage: () => {
        const currentTask = drawTaskSnapshotsRef.current.get(task.id) ?? task
        if (currentTask.status === 'receiving') return
        patchTask(
          task.id,
          {
            status: 'receiving',
            retryCount: attempt,
            error: undefined,
            errorCode: undefined,
          },
          {
            status: 'running',
            progress: 75,
            errorMessage: undefined,
          },
        )
      },
    }
  }

  async function executeDrawTask(
    task: DrawTask,
    options: {
      total: number
      concurrency: number
      workspacePrompt: string
      drawMode: GenerationMode
      batchSnapshotId: string
      maxRetries: number
      manualRetry?: boolean
      contract?: GenerationContractSnapshot
      referenceImages?: ReferenceImage[]
      onSuccess?: (image: GalleryImage) => void
      onFailure?: (task: DrawTask) => void
    },
  ) {
    const latest = drawTaskSnapshotsRef.current.get(task.id) ?? task
    if (latest.status === 'cancelled') return 'cancelled' as const

    patchTask(
      task.id,
      {
        status: 'running',
        startedAt: Date.now(),
        error: undefined,
        errorCode: undefined,
        image: undefined,
        retryable: true,
      },
      {
        status: 'running',
        progress: 15,
        errorMessage: undefined,
      },
    )

    for (let attempt = 0; attempt <= options.maxRetries; attempt += 1) {
      await waitForQueueResume()
      const current = drawTaskSnapshotsRef.current.get(task.id) ?? task
      if (current.status === 'cancelled') return 'cancelled' as const
      if (attempt > 0) {
        patchTask(
          task.id,
          { status: 'retrying', retryCount: attempt },
          {
            status: 'running',
            progress: 20,
            errorMessage: undefined,
          },
        )
        setStatusText(`第 ${task.index} 张重试中（${attempt}/${options.maxRetries}）`)
        await sleep(getRetryDelayMs(attempt))
        await waitForQueueResume()
      }

      const controller = new AbortController()
      taskControllersRef.current.set(task.id, controller)
      try {
        const image = await requestGeneration(
          buildDrawRequestOptions(
            task,
            attempt,
            options.total,
            options.concurrency,
            options.workspacePrompt,
            options.drawMode,
            options.batchSnapshotId,
            controller,
            options.contract,
          ),
          {
            referenceImages: options.referenceImages,
            hasReferenceImage: (options.referenceImages?.length ?? 0) > 0,
          },
        )
        taskControllersRef.current.delete(task.id)
        const latestAfterRequest = drawTaskSnapshotsRef.current.get(task.id) ?? task
        if (
          controller.signal.aborted ||
          cancelRequestedRef.current ||
          (isFinalDrawStatus(latestAfterRequest.status) && latestAfterRequest.status !== 'success')
        ) {
          return latestAfterRequest.status === 'pending' ||
            latestAfterRequest.status === 'running' ||
            latestAfterRequest.status === 'receiving' ||
            latestAfterRequest.status === 'retrying'
            ? ('cancelled' as const)
            : latestAfterRequest.status
        }
        const savedImage = await persistGeneratedWork(image)
        const finishedAt = Date.now()
        patchTask(
          task.id,
          {
            status: 'success',
            image: savedImage,
            retryCount: attempt,
            finishedAt,
            error: undefined,
            errorCode: undefined,
            retryable: undefined,
          },
          {
            status: 'succeeded',
            progress: 100,
            result: buildTaskResult(savedImage),
          },
        )
        setGallery((items) => [savedImage, ...items])
        setPreviewImage(savedImage)
        options.onSuccess?.(savedImage)
        return 'success' as const
      } catch (error) {
        taskControllersRef.current.delete(task.id)
        if (controller.signal.aborted || (isGenerationError(error) && error.code === 'abort')) {
          patchTask(
            task.id,
            {
              status: 'cancelled',
              error: '用户已取消该任务',
              errorCode: 'abort',
              finishedAt: Date.now(),
              retryable: false,
            },
            {
              status: 'cancelled',
              errorMessage: '用户已取消该任务',
            },
          )
          return 'cancelled' as const
        }
        if (cancelRequestedRef.current || isAbortError(error)) throw error
        const generationError = isGenerationError(error) ? error : undefined
        const message = generationError?.message ?? '未知错误'
        if (attempt >= options.maxRetries) {
          const failedStatus = getDrawFailureStatus(generationError)
          const failedTask = {
            ...(drawTaskSnapshotsRef.current.get(task.id) ?? task),
            status: failedStatus,
            error: message,
            errorCode: generationError?.code ?? 'unknown',
            retryable: generationError?.retryable ?? true,
            retryCount: attempt,
            finishedAt: Date.now(),
          }
          patchTask(task.id, failedTask, {
            status: getServerFailureStatus(generationError),
            errorMessage: message,
          })
          options.onFailure?.(failedTask)
          return failedStatus
        }
      }
    }
    return 'failed' as const
  }

  async function runDrawGeneration() {
    if (!validateGenerationInput() || abortRef.current) return
    const total = clampDrawCount(drawCount)
    const stableQuality = drawSafeMode ? 'low' : quality
    const workspacePrompt = prompt.trim()
    const batchId = `Batch ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`
    const batchSnapshotId = crypto.randomUUID()
    const drawMode: GenerationMode = hasReferenceImage ? 'draw-image2image' : 'draw-text2image'
    const concurrency = clampDrawConcurrency(drawConcurrency)
    const draftTasks: DrawTask[] = Array.from({ length: total }, (_, taskIndex) => {
      const index = taskIndex + 1
      const variationPrompts = pickVariationPrompts(enabledVariationDimensions, index)
      const variationLabel = variationPrompts.map((item) => item.split('：')[0]).join(' / ')
      return {
        id: crypto.randomUUID(),
        index,
        title: `变体 #${index}`,
        prompt: buildPrompt(
          [
            '图片抽卡模式：基于完全相同的主提示词、负面提示词和硬参数生成一组相近图片。',
            variationStrengthText[variationStrength],
            `本张轻量变化：${variationPrompts.join('；')}。`,
            '不要改变主体设定，不要跳出原始提示词主题；只允许形成同组作品内的自然差异。',
          ].join('\n'),
        ),
        meta: `${batchId} · ${hasReferenceImage ? '参考图抽卡' : '文生图抽卡'} · ${variationLabel} · ${config.model} · ${size} · ${stableQuality}`,
        variation: variationLabel,
        batchId,
        snapshotId: crypto.randomUUID(),
        status: 'pending',
        retryCount: 0,
        updatedAt: Date.now(),
      }
    })

    const tasks: DrawTask[] = await Promise.all(
      draftTasks.map(async (task) => {
        const drawSnapshot = {
          count: total,
          strategy: drawStrategy,
          concurrency,
          delayMs: drawDelayMs,
          retries: drawRetries,
          timeoutSec: drawTimeoutSec,
          safeMode: drawSafeMode,
          variationStrength,
          dimensions: [...enabledVariationDimensions],
          batchId,
          batchSnapshotId,
          drawIndex: task.index,
          variation: task.variation,
        } satisfies NonNullable<GenerationRequestOptions['drawSnapshot']>
        const contract = buildFlowGenerationContract({
          mode: drawMode,
          requestPrompt: task.prompt,
          workspacePrompt,
          qualityValue: stableQuality,
          streamValue: true,
          drawSnapshot,
        })
        const payload = buildGenerationTaskPayload({
          contract,
          title: task.title,
          meta: task.meta,
          snapshotId: task.snapshotId,
        })
        const createdTask = await safeCreateGenerationTask(payload)
        return {
          ...task,
          generationTaskId: createdTask?.id,
          contract,
        }
      }),
    )

    const results: GalleryImage[] = []
    const failures: DrawTask[] = []
    let cursor = 0
    let completed = 0
    let running = 0

    const updateQueueStatus = () => {
      const pending = [...drawTaskSnapshotsRef.current.values()].filter(
        (task) => task.status === 'pending',
      ).length
      setStatusText(
        `抽卡中：${completed}/${total} 已处理 · ${running} 运行中 · ${pending} 排队中 · 并发 ${concurrency}${drawQueuePausedRef.current ? ' · 已暂停' : ''}`,
      )
    }

    async function worker() {
      while (!cancelRequestedRef.current) {
        await waitForQueueResume()
        const task = tasks[cursor]
        cursor += 1
        if (!task) return
        const latest = drawTaskSnapshotsRef.current.get(task.id) ?? task
        if (latest.status === 'cancelled') {
          completed += 1
          updateQueueStatus()
          continue
        }
        running += 1
        updateQueueStatus()
        try {
          const outcome = await executeDrawTask(task, {
            total,
            concurrency,
            workspacePrompt,
            drawMode,
            batchSnapshotId,
            maxRetries: drawRetries,
            onSuccess: (image) => results.push(image),
            onFailure: (failedTask) => failures.push(failedTask),
          })
          if (outcome === 'cancelled' || outcome === 'timeout') updateBatchCounts(batchId)
        } finally {
          running = Math.max(0, running - 1)
          completed += 1
          updateQueueStatus()
          if (drawDelayMs > 0 && cursor < total && !cancelRequestedRef.current) {
            await waitForQueueResume()
            await sleep(drawDelayMs)
          }
        }
      }
    }

    cancelRequestedRef.current = false
    drawQueuePausedRef.current = false
    setDrawQueuePaused(false)
    wakePausedQueue()
    taskControllersRef.current.clear()
    syncTaskSnapshots(tasks)
    startedAtRef.current = Date.now()
    setStatus('loading')
    setStage('connecting')
    setElapsedMs(0)
    setResponseText('')
    setLiveImageSrc('')
    setPreviewImage(null)
    setDrawTasks(tasks)
    setActiveBatchId(batchId)
    setDrawBatches((items) =>
      [
        {
          id: batchId,
          title: batchId,
          createdAt: Date.now(),
          strategy: drawStrategy,
          concurrency,
          count: total,
          successCount: 0,
          failedCount: 0,
          cancelledCount: 0,
          interruptedCount: 0,
          timeoutCount: 0,
          snapshotId: batchSnapshotId,
        },
        ...items,
      ].slice(0, 12),
    )
    setStatusText(
      `${hasReferenceImage ? '参考图抽卡' : '抽卡'}队列启动：${drawStrategyOptions.find((item) => item.value === drawStrategy)?.label} · 并发 ${concurrency} · 共 ${total} 张`,
    )

    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker()))
      if (cancelRequestedRef.current) throw new DOMException('cancelled', 'AbortError')
      updateBatchCounts(batchId)
      const timeoutCount = failures.filter((task) => task.status === 'timeout').length
      const failedCount = failures.filter((task) => task.status === 'failed').length
      const interruptedCount = failures.filter((task) => task.status === 'interrupted').length
      setStatus(failures.length ? 'error' : 'success')
      setStage(failures.length ? 'error' : 'success')
      setStatusText(
        failures.length
          ? `抽卡完成：成功 ${results.length} 张，失败 ${failedCount} 张，超时 ${timeoutCount} 张，中断 ${interruptedCount} 张，可手动重试异常项`
          : `抽卡完成：成功生成 ${results.length} 张相近变体`,
      )
    } catch (error) {
      if (isAbortError(error) || (isGenerationError(error) && error.code === 'abort')) {
        const finishedAt = Date.now()
        setStatus('idle')
        setStage('cancelled')
        setDrawTasks((items) => {
          const nextItems = items.map((item) =>
            isActiveDrawStatus(item.status)
              ? {
                  ...item,
                  status: 'cancelled' as const,
                  error: '队列已取消',
                  errorCode: 'abort',
                  finishedAt,
                  updatedAt: finishedAt,
                  retryable: false,
                }
              : item,
          )
          syncTaskSnapshots(nextItems)
          nextItems.forEach((task) => {
            if (task.status === 'cancelled') {
              syncRemoteTask(task.generationTaskId, {
                status: 'cancelled',
                errorMessage: '队列已取消',
              })
            }
          })
          return nextItems
        })
        updateBatchCounts(batchId)
        setStatusText(`抽卡已取消，已保留成功生成的 ${results.length} 张`)
        return
      }
      setStatus('error')
      setStage('error')
      const generationError = isGenerationError(error) ? error : undefined
      setStatusText(
        `抽卡中断：${getErrorDisplay(generationError ?? error).title}。已保留成功生成的 ${results.length} 张`,
      )
    } finally {
      startedAtRef.current = 0
      abortRef.current = null
      taskControllersRef.current.clear()
      drawQueuePausedRef.current = false
      setDrawQueuePaused(false)
      wakePausedQueue()
    }
  }

  function handlePauseQueue() {
    if (status !== 'loading') return
    drawQueuePausedRef.current = true
    setDrawQueuePaused(true)
    setStatusText('抽卡队列已暂停：运行中任务继续，新的任务和自动重试将等待继续')
  }

  function handleResumeQueue() {
    drawQueuePausedRef.current = false
    setDrawQueuePaused(false)
    wakePausedQueue()
    setStatusText('抽卡队列已继续，等待中的 worker 将恢复领取任务')
  }

  function handleCancelDrawTask(taskId: string) {
    const task = drawTaskSnapshotsRef.current.get(taskId)
    if (
      !task ||
      task.status === 'success' ||
      task.status === 'failed' ||
      task.status === 'cancelled' ||
      task.status === 'timeout' ||
      task.status === 'interrupted'
    )
      return
    patchTask(
      taskId,
      {
        status: 'cancelled',
        error: '用户已取消该任务',
        errorCode: 'abort',
        finishedAt: Date.now(),
        retryable: false,
      },
      {
        status: 'cancelled',
        errorMessage: '用户已取消该任务',
      },
    )
    const controller = taskControllersRef.current.get(taskId)
    if (controller) {
      controller.abort()
      taskControllersRef.current.delete(taskId)
    }
    updateBatchCounts(task.batchId)
    setStatusText(`已取消 ${task.title}，运行中请求会被单独中断，其他任务继续`)
  }

  async function handleRetryDrawTask(taskId: string) {
    if (status === 'loading') {
      setStatusText('队列运行中，请等待当前批次结束后再手动重试失败任务')
      return
    }
    const task = drawTaskSnapshotsRef.current.get(taskId)
    if (
      !task ||
      !['failed', 'timeout', 'interrupted'].includes(task.status) ||
      task.retryable === false
    ) {
      if (task?.retryable === false) setStatusText(`${task.title} 不可重试`)
      return
    }
    if (!validateGenerationExecution()) return
    const retryContract = task.contract
    if (!retryContract?.prompt.request.trim()) {
      setStatus('error')
      setStage('error')
      setStatusText(`${task.title} 缺少可重试的原始请求 Prompt`)
      return
    }
    const retryReferenceImages = buildReferenceImagesFromContract(retryContract)
    const expectedReferenceCount = retryContract.references?.count ?? 0
    if (
      retryContract.parameters.mode.includes('image2image') &&
      retryReferenceImages.length < expectedReferenceCount
    ) {
      setStatus('error')
      setStage('error')
      setStatusText(
        `${task.title} 还缺少 ${expectedReferenceCount - retryReferenceImages.length} 张参考图，当前不能直接同版重试。请先补齐参考图后再重试。`,
      )
      return
    }
    cancelRequestedRef.current = false
    const batch = [...drawTaskSnapshotsRef.current.values()].filter(
      (item) => item.batchId === task.batchId,
    )
    const total = retryContract.draw?.count ?? Math.max(batch.length, task.index)
    const batchSnapshotId = crypto.randomUUID()
    const concurrency = 1
    const drawMode = retryContract.parameters.mode
    const workspacePrompt = retryContract.prompt.workspace

    startedAtRef.current = Date.now()
    setStatus('loading')
    setStage('connecting')
    setElapsedMs(0)
    setStatusText(`正在手动重试 ${task.title}`)
    try {
      const outcome = await executeDrawTask(task, {
        total,
        concurrency,
        workspacePrompt,
        drawMode,
        batchSnapshotId,
        maxRetries: 0,
        manualRetry: true,
        contract: retryContract,
        referenceImages: retryReferenceImages,
      })
      updateBatchCounts(task.batchId)
      setStatus(outcome === 'success' ? 'success' : 'error')
      setStage(outcome === 'success' ? 'success' : outcome === 'cancelled' ? 'cancelled' : 'error')
      setStatusText(
        outcome === 'success'
          ? `${task.title} 重试成功，图片已加入作品区`
          : `${task.title} 重试未成功`,
      )
    } catch (error) {
      if (isAbortError(error) || (isGenerationError(error) && error.code === 'abort')) {
        setStatus('idle')
        setStage('cancelled')
        setStatusText(`${task.title} 重试已取消`)
        return
      }
      const generationError = isGenerationError(error) ? error : undefined
      setStatus('error')
      setStage('error')
      setStatusText(`${task.title} 重试失败：${getErrorDisplay(generationError ?? error).title}`)
    } finally {
      startedAtRef.current = 0
      taskControllersRef.current.delete(taskId)
      drawQueuePausedRef.current = false
      setDrawQueuePaused(false)
      wakePausedQueue()
    }
  }

  function handleCancelAllQueue() {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
      setDebounceMs(0)
    }
    cancelRequestedRef.current = true
    drawQueuePausedRef.current = false
    setDrawQueuePaused(false)
    wakePausedQueue()
    abortRef.current?.abort()
    taskControllersRef.current.forEach((controller) => {
      controller.abort()
    })
    taskControllersRef.current.clear()
    setDrawTasks((items) => {
      const finishedAt = Date.now()
      const nextItems = items.map((item) =>
        isActiveDrawStatus(item.status)
          ? {
              ...item,
              status: 'cancelled' as const,
              error: '队列已全部取消',
              errorCode: 'abort',
              finishedAt,
              updatedAt: finishedAt,
              retryable: false,
            }
          : item,
      )
      syncTaskSnapshots(nextItems)
      nextItems.forEach((task) => {
        if (task.status === 'cancelled') {
          syncRemoteTask(task.generationTaskId, {
            status: 'cancelled',
            errorMessage: '队列已全部取消',
          })
        }
      })
      return nextItems
    })
    setStatus('idle')
    setStage('cancelled')
    setStatusText('已取消全部队列任务')
  }

  function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'loading' || debounceTimerRef.current) return
    setStatus('loading')
    setStage('queued')
    setStatusText('已进入防抖队列，马上开始生成')
    setDebounceMs(650)
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null
      setDebounceMs(0)
      void (studioMode === 'draw' ? runDrawGeneration() : runGeneration())
    }, 650)
  }

  function handleCancelGeneration() {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
      setDebounceMs(0)
      setStatus('idle')
      setStage('cancelled')
      setStatusText('已取消排队中的生成任务')
      return
    }
    if (studioMode === 'draw') {
      handleCancelAllQueue()
      return
    }
    cancelRequestedRef.current = true
    abortRef.current?.abort()
  }

  return {
    handleGenerate,
    handleCancelGeneration,
    handlePauseQueue,
    handleResumeQueue,
    handleCancelDrawTask,
    handleRetryDrawTask,
    handleCancelAllQueue,
    runGeneration,
    runDrawGeneration,
  }
}
