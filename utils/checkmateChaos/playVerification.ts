import { CATALOG_VERSION } from './cards'
import { CAMPAIGN_VERSION, PUZZLES } from './campaigns'
import {
  advanceStory,
  applyChallengeTurn,
  challengeCpuTurn,
  endStory,
  startCardPuzzle,
  startEncounter,
  startStory,
  type ChallengeState,
  type StoryRun,
} from './challengePlay'
import { constructedView } from './constructedMatch'
import { chooseConstructedCpuTurn } from './cpu'
import {
  applySoloRunCommand,
  runDifficulty,
  RUN_VERSION,
  startSoloRun,
  type SoloRun,
  type SoloRunCommand,
} from './roguelite'
import type { VariantTurn } from './variantTurns'

// Solo play is computed in the browser, but every opponent reply comes from a
// deterministic CPU. The server replays a submitted journal from its seed and
// requires each opponent turn to equal the CPU's own choice, so a credited
// victory is one the player actually won. Nothing in a journal is trusted.

export const PLAY_JOURNAL_LIMIT = 128 * 1024
const MAX_TURNS = 160
const MAX_RUN_COMMANDS = 400

export type PlaySource = 'story' | 'puzzle' | 'run'

export type VerifiedPlay = {
  /** Permanent facts, e.g. `chapter:<id>`, `story:<world>`, `puzzle:<id>`. */
  milestones: string[]
  /** Wins inside this journal, keyed by stable win IDs (for quest credit). */
  wins: { id: string; metric: PlayMetric }[]
}

export type PlayMetric = 'chapter-won' | 'puzzle-solved' | 'run-battle-won'

function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, entry) =>
    entry && typeof entry === 'object' && !Array.isArray(entry)
      ? Object.fromEntries(
          Object.keys(entry)
            .sort()
            .filter((key) => entry[key] !== undefined)
            .map((key) => [key, entry[key]]),
        )
      : entry,
  )
}

/** Short stable FNV-1a digest: distinguishes one played game from another. */
export function playDigest(value: unknown): string {
  const text = canonical(value)
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

function sameTurn(submitted: unknown, expected: unknown): boolean {
  return canonical(submitted) === canonical(expected)
}

function turnList(value: unknown): VariantTurn[] {
  if (!Array.isArray(value) || value.length > MAX_TURNS)
    throw new Error('Invalid challenge journal')
  return value as VariantTurn[]
}

// Apply one journal turn; an opponent turn must be exactly the CPU's choice.
function strictTurn(state: ChallengeState, turn: VariantTurn): ChallengeState {
  if (state.result) throw new Error('Challenge already finished')
  if (state.board.position.t !== state.player) {
    const expected = challengeCpuTurn(state)
    if (!expected || !sameTurn(turn, expected))
      throw new Error('Opponent turn does not match the CPU')
  }
  return applyChallengeTurn(state, turn)
}

function chapterWinId(encounterId: string, turns: readonly VariantTurn[]) {
  return 'chapter:' + encounterId + ':' + playDigest(turns)
}

// A chapter win this account already had verified needs only a legal replay,
// so each request pays for at most the newly won chapter's CPU search.
function storyTurns(
  run: StoryRun,
  turns: VariantTurn[],
  known: (winId: string) => boolean,
): StoryRun {
  const challenge = run.encounter.challenge
  const trusted =
    challenge.kind === 'story' &&
    known(chapterWinId(challenge.encounter.id, turns))
  let encounter = run.encounter
  for (const turn of turns)
    encounter = trusted
      ? applyChallengeTurn(encounter, turn)
      : strictTurn(encounter, turn)
  return { ...run, encounter }
}

function parse(text: unknown): Record<string, unknown> {
  if (typeof text !== 'string' || text.length > PLAY_JOURNAL_LIMIT)
    throw new Error('Invalid play journal size')
  const raw = JSON.parse(text)
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Invalid play journal')
  return raw as Record<string, unknown>
}

/** A campaign journal in the story checkpoint's own encoding. */
export function verifyStoryJournal(
  text: unknown,
  known: (winId: string) => boolean = () => false,
): VerifiedPlay {
  const raw = parse(text)
  const saved = raw.story as Record<string, unknown> | null | undefined
  if (raw.version !== CAMPAIGN_VERSION || !saved)
    throw new Error('Unsupported story journal')
  if (
    typeof saved.world !== 'string' ||
    typeof saved.pact !== 'string' ||
    !Array.isArray(saved.completed) ||
    saved.completed.length > 4
  )
    throw new Error('Invalid campaign journal')
  let story = startStory(saved.world, saved.pact)
  const milestones: string[] = []
  const wins: VerifiedPlay['wins'] = []
  const credit = (run: StoryRun) => {
    if (run.encounter.challenge.kind !== 'story') return
    const id = run.encounter.challenge.encounter.id
    milestones.push('chapter:' + id)
    wins.push({
      id: chapterWinId(id, run.encounter.history),
      metric: 'chapter-won',
    })
  }
  for (const chapter of saved.completed) {
    story = storyTurns(story, turnList(chapter), known)
    credit(story)
    story = advanceStory(story)
    if (story.ending) break
  }
  if (!story.ending) {
    story = storyTurns(story, turnList(saved.turns ?? []), known)
    // A chapter won but not yet advanced is credited as soon as it is won.
    if (story.encounter.result?.outcome === 'success') credit(story)
    if (saved.ending === 'victory') story = advanceStory(story)
    else if (saved.ending === 'defeat' || saved.ending === 'objective')
      story = endStory(story)
  }
  if ((story.ending ?? null) !== (saved.ending ?? null))
    throw new Error('Invalid campaign ending')
  if (story.ending === 'victory') {
    milestones.push('story:' + story.world)
    milestones.push('pact:' + story.world + ':' + story.pact)
  }
  return { milestones: [...new Set(milestones)], wins }
}

/** A solved puzzle: a story-objective encounter or a single-card puzzle. */
export function verifyPuzzleJournal(text: unknown): VerifiedPlay {
  const raw = parse(text)
  const saved = raw.puzzle as Record<string, unknown> | null | undefined
  if (
    raw.version !== CAMPAIGN_VERSION ||
    !saved ||
    typeof saved.id !== 'string'
  )
    throw new Error('Unsupported puzzle journal')
  let state: ChallengeState
  if (saved.kind === 'card-puzzle') state = startCardPuzzle(saved.id)
  else if (
    saved.kind === 'story' &&
    PUZZLES.some((entry) => entry.id === saved.id)
  )
    state = startEncounter(saved.id)
  else throw new Error('Unknown puzzle')
  for (const turn of turnList(saved.turns)) state = strictTurn(state, turn)
  if (state.result?.outcome !== 'success') throw new Error('Puzzle not solved')
  const id = 'puzzle:' + saved.id
  return { milestones: [id], wins: [{ id, metric: 'puzzle-solved' }] }
}

/** A solo roguelite run in the run save's own encoding. */
export function verifyRunJournal(text: unknown): VerifiedPlay {
  const raw = parse(text)
  const config = raw.config as Record<string, unknown> | undefined
  if (
    !config ||
    (config.version !== 1 && config.version !== RUN_VERSION) ||
    config.catalogVersion !== CATALOG_VERSION ||
    typeof config.worldId !== 'string' ||
    !Number.isSafeInteger(config.seed) ||
    !Array.isArray(raw.commands) ||
    raw.commands.length > MAX_RUN_COMMANDS
  )
    throw new Error('Incompatible run journal')
  let run: SoloRun = startSoloRun({
    version: config.version as SoloRun['config']['version'],
    catalogVersion: CATALOG_VERSION,
    worldId: config.worldId,
    seed: config.seed as number,
  })
  const wins: VerifiedPlay['wins'] = []
  for (const command of raw.commands as SoloRunCommand[]) {
    const match = run.match
    if (
      command?.kind === 'turn' &&
      run.stage === 'battle' &&
      match &&
      !match.result &&
      match.board.position.t === -1
    ) {
      const expected = chooseConstructedCpuTurn(
        constructedView(match, -1),
        runDifficulty(run),
      )
      if (!expected || !sameTurn(command.turn, expected))
        throw new Error('Opponent turn does not match the CPU')
    }
    const round = run.round
    run = applySoloRunCommand(run, command)
    if (
      command?.kind === 'turn' &&
      (run.stage === 'reward' || run.stage === 'victory')
    )
      wins.push({
        id: `run:${run.config.worldId}:${round}:${playDigest(run.commands)}`,
        metric: 'run-battle-won',
      })
  }
  const milestones =
    run.stage === 'victory'
      ? ['run:' + run.config.worldId, 'run-route:' + run.route]
      : []
  return { milestones, wins }
}

export function verifyPlayJournal(
  source: PlaySource,
  text: unknown,
  known: (winId: string) => boolean = () => false,
): VerifiedPlay {
  if (source === 'story') return verifyStoryJournal(text, known)
  if (source === 'puzzle') return verifyPuzzleJournal(text)
  return verifyRunJournal(text)
}
