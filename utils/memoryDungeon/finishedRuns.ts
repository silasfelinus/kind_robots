import { restoreMemoryCampaignProgress } from './campaignPersistence'
import {
  memoryCoreEnding,
  type MemoryCampaignProgress,
} from './reimaginerCampaign'

export const MEMORY_FINISHED_RUNS_KEY = 'memoryDungeonFinishedRunsV1'
const MAX_PAGES = 1000

export type ClassicRunOutcome = 'defeat' | 'retired' | 'deck-exhausted'
export type FinishedRun =
  | {
      id: string
      finishedAt: string | null
      mode: 'classic'
      outcome: ClassicRunOutcome
      deck: string
      floor: number
      score: number
      losses: number
    }
  | {
      id: string
      finishedAt: string | null
      mode: 'campaign'
      progress: MemoryCampaignProgress
      attempts: number | null
      hearts: number | null
      prologue: 'terms' | 'anchor' | null
    }

type ClassicSummary = Omit<
  Extract<FinishedRun, { mode: 'classic' }>,
  'id' | 'finishedAt' | 'mode'
>
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function validDate(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === 'string' && Number.isFinite(Date.parse(value)))
  )
}

export function restoreFinishedRuns(raw: unknown): FinishedRun[] {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('version' in raw) ||
    raw.version !== 1 ||
    !('pages' in raw) ||
    !Array.isArray(raw.pages)
  )
    return []
  const pages: FinishedRun[] = []
  const seen = new Set<string>()
  for (const page of raw.pages.slice(-MAX_PAGES)) {
    if (
      !page ||
      typeof page !== 'object' ||
      typeof page.id !== 'string' ||
      !/^(?:run|legacy)-[a-zA-Z0-9-]{1,80}$/.test(page.id) ||
      seen.has(page.id) ||
      !validDate(page.finishedAt)
    )
      continue
    if (page.mode === 'classic') {
      if (
        !['defeat', 'retired', 'deck-exhausted'].includes(page.outcome) ||
        !count(page.floor) ||
        page.floor < 1 ||
        !count(page.score) ||
        !count(page.losses) ||
        typeof page.deck !== 'string' ||
        page.deck.length > 120
      )
        continue
      pages.push({
        id: page.id,
        finishedAt: page.finishedAt,
        mode: 'classic',
        outcome: page.outcome,
        deck: page.deck,
        floor: page.floor,
        score: page.score,
        losses: page.losses,
      })
    } else if (page.mode === 'campaign') {
      try {
        const progress = restoreMemoryCampaignProgress(page.progress)
        if (!memoryCoreEnding(progress)) continue
        pages.push({
          id: page.id,
          finishedAt: page.finishedAt,
          mode: 'campaign',
          progress,
          attempts: count(page.attempts) ? page.attempts : null,
          hearts: count(page.hearts) ? page.hearts : null,
          prologue:
            page.prologue === 'terms' || page.prologue === 'anchor'
              ? page.prologue
              : null,
        })
      } catch {
        continue
      }
    } else continue
    seen.add(page.id)
  }
  return pages
}

export function appendFinishedRun(
  pages: FinishedRun[],
  page: FinishedRun,
): FinishedRun[] {
  if (pages.some((entry) => entry.id === page.id)) return pages
  const verified = restoreFinishedRuns({ version: 1, pages: [page] })
  return verified.length ? [...pages, verified[0]!].slice(-MAX_PAGES) : pages
}

export function makeClassicRun(
  id: string,
  finishedAt: string,
  summary: ClassicSummary,
): FinishedRun {
  return { id, finishedAt, mode: 'classic', ...summary }
}

export function importHistoricalEndings(
  pages: FinishedRun[],
  earned: readonly MemoryCampaignProgress[],
): FinishedRun[] {
  let next = pages
  for (const progress of earned) {
    const ending = memoryCoreEnding(progress)
    if (
      !ending ||
      next.some(
        (page) =>
          page.mode === 'campaign' &&
          memoryCoreEnding(page.progress)?.id === ending.id,
      )
    )
      continue
    next = appendFinishedRun(next, {
      id: 'legacy-' + ending.id,
      finishedAt: null,
      mode: 'campaign',
      progress,
      attempts: null,
      hearts: null,
      prologue: null,
    })
  }
  return next
}

export function newFinishedRunId(): string {
  return 'run-' + globalThis.crypto.randomUUID()
}
