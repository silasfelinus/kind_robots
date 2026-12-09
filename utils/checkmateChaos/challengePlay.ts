import {
  CAMPAIGNS,
  CAMPAIGN_VERSION,
  campaignRoute,
  type Encounter,
} from './campaigns'
import {
  CARD_PUZZLES,
  endingPlate,
  type CardPuzzle,
  type EndingOutcome,
} from './campaignExtras'
import { parseFen, toFen } from './chess'
import type { Color } from './effectSlots'
import {
  legalVariantTurns,
  variantOutcome,
  type CardInstance,
} from './legalTurns'
import {
  createVariantState,
  prepareCard,
  resolveVariantTurn,
  type VariantState,
  type VariantTurn,
} from './variantTurns'
import { chooseChallengeAdviceTurn, chooseChallengeCpuTurn } from './cpu'

type Challenge =
  | { kind: 'story'; encounter: Encounter }
  | { kind: 'card-puzzle'; puzzle: CardPuzzle }

export type ChallengeResult = {
  outcome: 'success' | 'failure'
  reason: 'objective' | 'checkmate' | 'draw' | 'limit' | 'missed-objective'
}

export type ChallengeState = {
  challenge: Challenge
  player: Color
  board: VariantState
  cards: readonly CardInstance[]
  history: readonly VariantTurn[]
  result: ChallengeResult | null
}

export function startEncounter(id: string): ChallengeState {
  const encounter = CAMPAIGNS.flatMap((world) => world.chapters).find(
    (item) => item.id === id,
  )
  if (!encounter) throw new Error('Unknown encounter')
  const position = parseFen(encounter.fen)
  return {
    challenge: { kind: 'story', encounter },
    player: position.t as Color,
    board: createVariantState(position, encounter.scenario ?? null),
    cards: [],
    history: [],
    result: null,
  }
}

export function startCardPuzzle(id: string): ChallengeState {
  const puzzle = CARD_PUZZLES.find((item) => item.id === id)
  if (!puzzle) throw new Error('Unknown card puzzle')
  const position = parseFen(puzzle.fen)
  return {
    challenge: { kind: 'card-puzzle', puzzle },
    player: position.t as Color,
    board: createVariantState(position),
    cards: [{ instanceId: 'puzzle:' + id, cardId: puzzle.cardId }],
    history: [],
    result: null,
  }
}

export function* challengeTurns(state: ChallengeState): Generator<VariantTurn> {
  if (state.result) return
  yield* legalVariantTurns(
    state.board,
    state.board.position.t === state.player ? state.cards : [],
  )
}

function capturedSquare(
  state: ChallengeState,
  turn: VariantTurn,
): number | null {
  const position = prepareCard(state.board, turn.card).state.position
  if (turn.move.castle) return null
  const target = turn.move.enPassant
    ? turn.move.to + position.t * 16
    : turn.move.to
  const piece = position.b[target]
  if (!piece || piece === '.') return null
  const owner = piece === piece.toUpperCase() ? 1 : -1
  return owner === -position.t ? target : null
}

function succeeded(
  state: ChallengeState,
  turn: VariantTurn,
  next: VariantState,
): boolean {
  if (state.board.position.t !== state.player) return false
  const challenge = state.challenge
  if (challenge.kind === 'card-puzzle') {
    return (
      turn.card?.cardId === challenge.puzzle.cardId &&
      capturedSquare(state, turn) === challenge.puzzle.captureSquare
    )
  }
  const goal = challenge.encounter.objective
  if (goal.kind === 'capture')
    return capturedSquare(state, turn) === goal.square
  if (goal.kind === 'promote') return Boolean(turn.move.promotion)
  const outcome = variantOutcome(next, [], challenge.encounter.maxPlies)
  return outcome?.kind === 'checkmate' && outcome.winner === state.player
}

export function applyChallengeTurn(
  state: ChallengeState,
  turn: VariantTurn,
): ChallengeState {
  if (state.result) throw new Error('Challenge finished')
  if (
    turn.card &&
    (state.board.position.t !== state.player ||
      !state.cards.some(
        (card) =>
          card.instanceId === turn.card?.instanceId &&
          card.cardId === turn.card.cardId,
      ))
  )
    throw new Error('Card unavailable')
  const next = resolveVariantTurn(state.board, turn).state
  const cards = state.cards.filter(
    (card) => card.instanceId !== turn.card?.instanceId,
  )
  const max =
    state.challenge.kind === 'story' ? state.challenge.encounter.maxPlies : 1
  const terminal = variantOutcome(
    next,
    next.position.t === state.player ? cards : [],
    max,
  )
  let result: ChallengeResult | null = null
  if (succeeded(state, turn, next))
    result = { outcome: 'success', reason: 'objective' }
  else if (
    state.challenge.kind === 'card-puzzle' ||
    state.challenge.encounter.objective.kind !== 'checkmate'
  ) {
    result = { outcome: 'failure', reason: 'missed-objective' }
  } else if (terminal?.kind === 'checkmate') {
    result = {
      outcome: terminal.winner === state.player ? 'success' : 'failure',
      reason: 'checkmate',
    }
  } else if (terminal?.kind === 'draw') {
    result = {
      outcome: 'failure',
      reason: terminal.reason === 'ply-limit' ? 'limit' : 'draw',
    }
  }
  return {
    ...state,
    board: next,
    cards,
    history: [...state.history, structuredClone(turn)],
    result,
  }
}

// A puzzle hint is a verified winning complete turn, not a hard-coded move
// comparison. All other legal solutions are accepted too.
export function challengeHint(state: ChallengeState): VariantTurn | null {
  if (
    state.result ||
    state.board.position.t !== state.player ||
    (state.challenge.kind === 'story' &&
      state.challenge.encounter.objective.kind === 'checkmate')
  )
    return null
  for (const turn of challengeTurns(state)) {
    if (applyChallengeTurn(state, turn).result?.outcome === 'success')
      return turn
  }
  return null
}

// Battle suggestions are bounded heuristic advice, not a forced-win proof.
export function challengeAdvice(state: ChallengeState): VariantTurn | null {
  if (state.result || state.board.position.t !== state.player) return null
  if (
    state.challenge.kind === 'story' &&
    state.challenge.encounter.objective.kind === 'checkmate'
  ) {
    return chooseChallengeAdviceTurn(state.board, state.history)
  }
  return challengeHint(state)
}

export function challengeCpuTurn(state: ChallengeState): VariantTurn | null {
  if (state.result || state.board.position.t === state.player) return null
  const difficulty =
    state.challenge.kind === 'story' ? state.challenge.encounter.difficulty : 1
  return chooseChallengeCpuTurn(
    state.board,
    difficulty <= 1 ? 'easy' : difficulty === 2 ? 'normal' : 'hard',
  )
}

export function replayChallenge(
  kind: Challenge['kind'],
  id: string,
  turns: readonly VariantTurn[],
): ChallengeState {
  return turns.reduce(
    applyChallengeTurn,
    kind === 'story' ? startEncounter(id) : startCardPuzzle(id),
  )
}

export type StoryRun = {
  version: typeof CAMPAIGN_VERSION
  world: string
  pact: string
  chapter: number
  completed: readonly string[]
  completedTurns: readonly (readonly VariantTurn[])[]
  encounter: ChallengeState
  ending: EndingOutcome | null
}

export function startStory(worldId: string, pact: string): StoryRun {
  const world = CAMPAIGNS.find((item) => item.id === worldId)
  if (!world) throw new Error('Unknown world')
  const route = campaignRoute(world, pact)
  return {
    version: CAMPAIGN_VERSION,
    world: worldId,
    pact,
    chapter: 0,
    completed: [],
    completedTurns: [],
    encounter: startEncounter(route[0]!.id),
    ending: null,
  }
}

export function playStoryTurn(run: StoryRun, turn: VariantTurn): StoryRun {
  if (run.ending) throw new Error('Story finished')
  return { ...run, encounter: applyChallengeTurn(run.encounter, turn) }
}

export function advanceStory(run: StoryRun): StoryRun {
  if (run.ending || run.encounter.result?.outcome !== 'success')
    throw new Error('Win encounter first')
  const world = CAMPAIGNS.find((item) => item.id === run.world)!
  const route = campaignRoute(world, run.pact)
  const completed = [...run.completed, route[run.chapter]!.id]
  const next = route[run.chapter + 1]
  const completedTurns = [...run.completedTurns, run.encounter.history]
  if (!next) return { ...run, completed, completedTurns, ending: 'victory' }
  return {
    ...run,
    completed,
    completedTurns,
    chapter: run.chapter + 1,
    encounter: startEncounter(next.id),
  }
}

export function retryStory(run: StoryRun): StoryRun {
  if (run.ending || run.encounter.result?.outcome !== 'failure')
    throw new Error('No failed encounter to retry')
  if (run.encounter.challenge.kind !== 'story') throw new Error('Invalid story')
  return {
    ...run,
    encounter: startEncounter(run.encounter.challenge.encounter.id),
  }
}

export function endStory(run: StoryRun): StoryRun {
  if (run.ending || run.encounter.result?.outcome !== 'failure')
    throw new Error('No failed encounter to end')
  return { ...run, ending: run.completed.length ? 'objective' : 'defeat' }
}

export function storyEnding(run: StoryRun) {
  const outcome =
    run.ending ?? (run.encounter.result?.outcome === 'failure' ? 'retry' : null)
  if (!outcome) return null
  const world = CAMPAIGNS.find((item) => item.id === run.world)!
  return {
    outcome,
    text: world.endings[outcome],
    art: endingPlate(run.world, outcome).path,
  }
}

export function challengeFen(state: ChallengeState): string {
  return toFen(state.board.position)
}
