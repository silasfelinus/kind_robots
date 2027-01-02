// utils/livingPortrait/status.ts
//
// Where each drawing and clip stands, and what that means for an action.
import { actionClips, type PortraitAction } from './cast'

export const SLOT_STATES = [
  'ready',
  'review',
  'drawing',
  'waiting',
  'failed',
  'wanted',
] as const
export type SlotState = (typeof SLOT_STATES)[number]

export type SlotReport = {
  state: SlotState
  version: number | null
  candidate: number | null
  take: number
}
export type SlotReports = Record<string, SlotReport>

export const ACTION_STATE_LABELS = {
  ready: 'Ready',
  review: 'Waiting for your look',
  making: 'Being made',
  failed: 'Needs another try',
  wanted: 'Not made yet',
} as const
export type ActionState = keyof typeof ACTION_STATE_LABELS

/** One slot, from its approved picture and its newest try. */
export function slotReport(
  approved: number | null,
  newest: { status: string; artImageId: number | null; take: number } | null,
): SlotReport {
  const done = newest?.status === 'DONE' ? newest.artImageId : null
  const candidate = done && done !== approved ? done : null
  const take = newest?.take ?? 0
  const report = (state: SlotState): SlotReport => ({
    state,
    version: approved,
    candidate,
    take,
  })
  if (approved) return report('ready')
  if (!newest) return report('wanted')
  if (candidate) return report('review')
  if (newest.status === 'RUNNING') return report('drawing')
  if (newest.status === 'PENDING') return report('waiting')
  return report('failed')
}

export function slotIsReady(reports: SlotReports, key: string) {
  return reports[key]?.state === 'ready'
}

export function actionState(
  action: PortraitAction,
  reports: SlotReports,
): ActionState {
  const clips = actionClips(action)
  if (clips.every((key) => slotIsReady(reports, key))) return 'ready'
  const states = ['still:' + action.pose, ...clips].map(
    (key) => reports[key]?.state ?? 'wanted',
  )
  if (states.includes('review')) return 'review'
  if (states.includes('drawing') || states.includes('waiting')) return 'making'
  if (states.includes('failed')) return 'failed'
  return 'wanted'
}
