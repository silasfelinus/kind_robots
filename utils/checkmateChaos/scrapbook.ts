import { CAMPAIGNS, PUZZLES } from './campaigns'
import { CARD_PUZZLES, ENDING_PLATES } from './campaignExtras'
import {
  storyEnding,
  type StoryRun,
  type ChallengeState,
} from './challengePlay'
import type { SoloRun } from './roguelite'

export const SCRAPBOOK_KEY = 'kr-checkmate-scrapbook-v1'
export function scrapbookDeviceKey(account: number | null | undefined) {
  return SCRAPBOOK_KEY + ':' + (account && account !== 10 ? account : 'guest')
}
export type RunMemento = {
  world: string
  seed: number
  route: 'safe' | 'bold' | null
  outcome: 'victory' | 'defeat'
  round: number
}
export type Scrapbook = {
  version: 1
  chapters: string[]
  puzzles: string[]
  endings: string[]
  runs: RunMemento[]
}
const chapterIds = new Set(
  CAMPAIGNS.flatMap((world) => world.chapters.map((chapter) => chapter.id)),
)
const puzzleIds = new Set(
  [...PUZZLES, ...CARD_PUZZLES].map((puzzle) => puzzle.id),
)
const endingIds = new Set(
  ENDING_PLATES.map((plate) => plate.world + ':' + plate.outcome),
)
const worlds = new Set(CAMPAIGNS.map((world) => world.id))
const MAX_RUNS = 60
const unique = (items: unknown, allowed: Set<string>) =>
  Array.isArray(items)
    ? [
        ...new Set(
          items.filter(
            (item): item is string =>
              typeof item === 'string' && allowed.has(item),
          ),
        ),
      ].sort()
    : []
function validRun(raw: unknown): raw is RunMemento {
  if (!raw || typeof raw !== 'object') return false
  const item = raw as RunMemento
  return (
    worlds.has(item.world) &&
    Number.isSafeInteger(item.seed) &&
    (item.route === null || item.route === 'safe' || item.route === 'bold') &&
    (item.outcome === 'victory' || item.outcome === 'defeat') &&
    Number.isInteger(item.round) &&
    item.round >= 0 &&
    item.round <= 2 &&
    (item.outcome !== 'victory' || (item.round === 2 && item.route !== null))
  )
}
const runKey = (run: RunMemento) =>
  [run.world, run.seed, run.route, run.outcome, run.round].join(':')
export function readScrapbook(raw: unknown): Scrapbook {
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      value = null
    }
  }
  const item =
    value && typeof value === 'object' ? (value as Partial<Scrapbook>) : {}
  const runs =
    item.version === 1 && Array.isArray(item.runs)
      ? [
          ...new Map(
            item.runs.filter(validRun).map((run) => [
              runKey(run),
              {
                world: run.world,
                seed: run.seed,
                route: run.route,
                outcome: run.outcome,
                round: run.round,
              },
            ]),
          ).values(),
        ].slice(-MAX_RUNS)
      : []
  return {
    version: 1,
    chapters: unique(item.version === 1 ? item.chapters : [], chapterIds),
    puzzles: unique(item.version === 1 ? item.puzzles : [], puzzleIds),
    endings: unique(item.version === 1 ? item.endings : [], endingIds),
    runs,
  }
}
// Cosmetic history only: never an input to currency, card ownership or achievement claims.
export function collectScrapbook(
  previous: Scrapbook,
  story: StoryRun | null,
  puzzle: ChallengeState | null,
  run: SoloRun | null,
): Scrapbook {
  const chapters = [...previous.chapters]
  const puzzles = [...previous.puzzles]
  const endings = [...previous.endings]
  const runs = [...previous.runs]
  if (story) {
    chapters.push(...story.completed)
    if (
      story.encounter.result?.outcome === 'success' &&
      story.encounter.challenge.kind === 'story'
    )
      chapters.push(story.encounter.challenge.encounter.id)
    const ending = storyEnding(story)
    if (ending) endings.push(story.world + ':' + ending.outcome)
  }
  if (puzzle?.result?.outcome === 'success')
    puzzles.push(
      puzzle.challenge.kind === 'story'
        ? puzzle.challenge.encounter.id
        : puzzle.challenge.puzzle.id,
    )
  if (run && (run.stage === 'victory' || run.stage === 'defeat'))
    runs.push({
      world: run.config.worldId,
      seed: run.config.seed,
      route: run.route,
      outcome: run.stage,
      round: run.round,
    })
  return readScrapbook({ version: 1, chapters, puzzles, endings, runs })
}
