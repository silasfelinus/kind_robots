import { CARDS } from './cards'
import type { BogEvent, MatchState } from './types'

export const BOG_WITCH_SAVE_KEYS = {
  match: 'kr-bog-witch-match-v1',
  setup: 'kr-bog-witch-setup-v1',
  progress: 'kr-bog-witch-progress-v1',
} as const

export interface BogProgress {
  version: 1
  games: number
  wins: number
  bestRenown: number
  collectedCards: string[]
}

export function emptyBogProgress(): BogProgress {
  return {
    version: 1,
    games: 0,
    wins: 0,
    bestRenown: 0,
    collectedCards: [],
  }
}

const count = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0

export function readBogProgress(raw: unknown): BogProgress {
  if (!raw || typeof raw !== 'object') return emptyBogProgress()
  const data = raw as Partial<BogProgress>
  if (data.version !== 1) return emptyBogProgress()
  const games = count(data.games)
  const collected = Array.isArray(data.collectedCards)
    ? data.collectedCards
    : []
  const collectedCards = CARDS.filter((card) =>
    collected.includes(card.id),
  ).map((card) => card.id)
  return {
    version: 1,
    games,
    wins: Math.min(games, count(data.wins)),
    bestRenown: count(data.bestRenown),
    collectedCards,
  }
}

/** The collection records cards claimed by the human, not CPU purchases. */
export function advanceBogProgress(
  progress: BogProgress,
  before: MatchState,
  after: MatchState,
  events: readonly BogEvent[],
): BogProgress {
  const collected = new Set(progress.collectedCards)
  for (const event of events)
    if (event.type === 'claim' && event.seat === 0) collected.add(event.card)
  const finished = before.phase !== 'over' && after.phase === 'over'
  return {
    version: 1,
    games: progress.games + Number(finished),
    wins: progress.wins + Number(finished && after.winners.includes(0)),
    bestRenown: finished
      ? Math.max(progress.bestRenown, after.witches[0]?.renown ?? 0)
      : progress.bestRenown,
    collectedCards: [...collected],
  }
}
