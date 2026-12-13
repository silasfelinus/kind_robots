import { dailyDreamKey } from './dailyDreamRequest'

export const DREAM_WORKSHOP_REACTIONS = [
  'LOVED',
  'CLAPPED',
  'BOOED',
  'HATED',
  'NEUTRAL',
  'FLAGGED',
] as const
export type DreamWorkshopReaction = (typeof DREAM_WORKSHOP_REACTIONS)[number]
export type DreamWorkshopVote = -1 | 0 | 1
export type DreamWorkshopFeedback = {
  up: number
  down: number
  reactions: Record<DreamWorkshopReaction, number>
  mine: { vote: DreamWorkshopVote; reaction: DreamWorkshopReaction | null }
  comments: {
    id: number
    author: string
    body: string
    createdAt: string
    mine: boolean
  }[]
  nextBefore: number | null
}
export type DreamWorkshopAction =
  | { action: 'vote'; vote: DreamWorkshopVote }
  | { action: 'reaction'; reaction: DreamWorkshopReaction | null }
  | { action: 'comment'; commentKey: string; body: string }

export function parseDreamWorkshopAction(value: unknown): DreamWorkshopAction {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid workshop feedback.')
  const raw = value as Record<string, unknown>
  const exact = (fields: string[]) =>
    Object.keys(raw).every((key) => fields.includes(key))
  if (
    raw.action === 'vote' &&
    exact(['action', 'vote']) &&
    (raw.vote === -1 || raw.vote === 0 || raw.vote === 1)
  )
    return { action: 'vote', vote: raw.vote }
  if (raw.action === 'reaction' && exact(['action', 'reaction'])) {
    const reaction = DREAM_WORKSHOP_REACTIONS.find(
      (item) => item === raw.reaction,
    )
    if (raw.reaction === null || reaction)
      return { action: 'reaction', reaction: reaction ?? null }
  }
  if (
    raw.action === 'comment' &&
    exact(['action', 'commentKey', 'body']) &&
    typeof raw.body === 'string' &&
    raw.body.trim() &&
    [...raw.body.trim()].length <= 1000
  ) {
    return {
      action: 'comment',
      commentKey: dailyDreamKey(raw.commentKey),
      body: raw.body.trim(),
    }
  }
  throw new Error('Invalid workshop feedback.')
}

export function workshopFeedbackCounts(
  rows: readonly { vote: number; reaction: string | null; count: number }[],
) {
  const reactions = Object.fromEntries(
    DREAM_WORKSHOP_REACTIONS.map((reaction) => [reaction, 0]),
  ) as Record<DreamWorkshopReaction, number>
  let up = 0,
    down = 0
  for (const row of rows) {
    if (!Number.isSafeInteger(row.count) || row.count < 0) continue
    if (row.vote === 1) up += row.count
    if (row.vote === -1) down += row.count
    const reaction = DREAM_WORKSHOP_REACTIONS.find(
      (item) => item === row.reaction,
    )
    if (reaction) reactions[reaction] += row.count
  }
  return { up, down, reactions }
}
