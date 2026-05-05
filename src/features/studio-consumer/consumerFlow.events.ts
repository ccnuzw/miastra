import type {
  StudioFlowActionId,
  StudioFlowScene,
  StudioFlowSceneId,
  StudioFlowSourceType,
} from '@/features/prompt-templates/studioFlowSemantic'
import type { ConsumerGuidedFlowSnapshot } from './consumerGuidedFlow'

export const studioConsumerIntentEvent = 'studio-consumer:intent'
export const studioConsumerIntentFeedbackEvent = 'studio-consumer:intent-feedback'

export type StudioConsumerIntent = {
  type: 'prompt'
  text?: string
  mode?: 'replace' | 'append' | 'followup'
  sceneId?: StudioFlowSceneId
  scene?: StudioFlowScene
  guidedFlow?: ConsumerGuidedFlowSnapshot | null
  sourceType?: StudioFlowSourceType
  actionId?: StudioFlowActionId
  submit?: boolean
  focus?: boolean
  openUpload?: boolean
  attachPreview?: {
    id?: string
    src: string
    title?: string
  }
}

export type StudioConsumerIntentFeedback = {
  level: 'info' | 'warning' | 'error'
  message: string
}

export function dispatchStudioConsumerIntent(detail: StudioConsumerIntent) {
  window.dispatchEvent(new CustomEvent<StudioConsumerIntent>(studioConsumerIntentEvent, { detail }))
}

export function dispatchStudioConsumerIntentFeedback(detail: StudioConsumerIntentFeedback) {
  window.dispatchEvent(
    new CustomEvent<StudioConsumerIntentFeedback>(studioConsumerIntentFeedbackEvent, { detail }),
  )
}
