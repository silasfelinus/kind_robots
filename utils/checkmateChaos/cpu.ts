import { colorOf, inCheck, onBoard } from '../chessweeper/chessEngine'
import { cardById } from './cards'
import {
  applyUnchecked,
  legalMoves,
  moveKey,
  type Game,
  type Move,
  type Position,
} from './chess'
import type { Color } from './effectSlots'
import {
  cardPlayCandidates,
  legalVariantTurns,
  turnsAfterCard,
  variantOutcome,
  type CardInstance,
} from './legalTurns'
import { variantCheck } from './variantMoves'
import {
  resolveVariantTurn,
  type VariantState,
  type VariantTurn,
} from './variantTurns'
import type { ConstructedCommand, constructedView } from './constructedMatch'
import type { SharedCommand, sharedView } from './sharedMatch'

export type CpuDifficulty = 'easy' | 'normal' | 'hard'

export const CPU_LIMITS = {
  easy: {
    ordinary: 24,
    plans: 48,
    perPlan: 2,
    perCard: 12,
    beam: 0,
    replies: 0,
  },
  normal: {
    ordinary: 64,
    plans: 128,
    perPlan: 4,
    perCard: 32,
    beam: 4,
    replies: 12,
  },
  hard: {
    ordinary: 128,
    plans: 256,
    perPlan: 8,
    perCard: 64,
    beam: 8,
    replies: 24,
  },
} as const

type Limits = Record<keyof typeof CPU_LIMITS.normal, number>

const values: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
}

function positionScore(position: Position, seat: Color): number {
  let score = 0
  for (let square = 0; square < 128; square++) {
    if (!onBoard(square)) continue
    const piece = position.b[square]
    const color = colorOf(piece)
    if (!color || !piece) continue
    const kind = piece.toLowerCase()
    const file = square & 7
    const row = square >> 4
    const center = 7 - Math.abs(file - 3.5) - Math.abs(row - 3.5)
    const advance = color === 1 ? 6 - row : row - 1
    const positionBonus =
      kind === 'p'
        ? advance * 8 + center * 3
        : kind === 'k'
          ? -center * 3
          : center * 5
    score += seat * color * ((values[kind] ?? 0) + positionBonus)
  }
  return score
}

// Rough worth of one stacked power, so the computer spends removal on them.
const POWER_WORTH = 60

function variantScore(board: VariantState, seat: Color): number {
  let score = positionScore(board.position, seat)
  for (const slot of board.slots) {
    const card = cardById(slot.cardId)
    if (!card) score += slot.owner * seat * POWER_WORTH
    if (!card || card.timing === 'instant') continue
    const strength =
      card.effect.kind === 'spawn-after-move'
        ? 130
        : card.points * (card.timing === 'continuous' ? 32 : 12)
    score += slot.owner * seat * strength
  }
  if (variantCheck(board.position, -seat as Color, board)) score += 45
  if (variantCheck(board.position, seat, board)) score -= 45
  return score
}

function take<T>(items: Iterable<T>, count: number): T[] {
  const selected: T[] = []
  if (count <= 0) return selected
  for (const item of items) {
    selected.push(item)
    if (selected.length >= count) break
  }
  return selected
}

// Every visible instance gets its own target-plan budget. A large first
// card cannot consume all of the search budget before another is considered.
function sampledTurns(
  board: VariantState,
  cards: readonly CardInstance[],
  limits: Limits,
  powerReach = 3,
): VariantTurn[] {
  // Stacked powers add moves after the ordinary ones; look at those as well.
  const ordinary = limits.ordinary * (board.stacking ? powerReach : 1)
  const result = take(turnsAfterCard(board), ordinary)
  for (const instance of cards) {
    let count = 0
    for (const play of take(
      cardPlayCandidates(board, instance),
      limits.plans,
    )) {
      const turns = take(
        turnsAfterCard(board, play),
        Math.min(limits.perPlan, limits.perCard - count),
      )
      result.push(...turns)
      count += turns.length
      if (count >= limits.perCard) break
    }
  }
  return result
}

type CpuObservation = {
  board: VariantState
  cards: readonly CardInstance[]
  mode: 'constructed' | 'shared'
  finished?: boolean
  cardlessOpponent?: boolean
}

type RankedTurn = {
  turn: VariantTurn
  board: VariantState
  score: number
}

function rankTurns(observation: CpuObservation, limits: Limits): RankedTurn[] {
  const { board, cards } = observation
  const actor = board.position.t as Color
  let candidates = sampledTurns(board, cards, limits)
  // Exact legality remains authoritative if the sampling budget found no
  // rescue. Only this exceptional fallback can exceed the heuristic budget.
  if (!candidates.length) {
    const first = legalVariantTurns(board, cards).next()
    if (first.done) return []
    candidates = [first.value]
  }
  return candidates
    .map((turn) => {
      const next = resolveVariantTurn(board, turn).state
      // Campaign battles have no hidden opposing cards. Only there can
      // an exact no-card terminal check establish a winning move.
      const mate =
        observation.cardlessOpponent &&
        variantCheck(next.position, next.position.t as Color, next) &&
        variantOutcome(next, [])?.kind === 'checkmate'
      return {
        turn,
        board: next,
        score: mate
          ? 1000000
          : variantScore(next, actor) - (turn.card ? 15 : 0),
      }
    })
    .sort((a, b) => b.score - a.score)
}

export function chooseVariantCpuTurn(
  observation: CpuObservation,
  difficulty: CpuDifficulty = 'normal',
): VariantTurn | null {
  if (observation.finished) return null
  const limits = CPU_LIMITS[difficulty]
  const actor = observation.board.position.t as Color
  const ranked = rankTurns(observation, limits)
  if (!ranked.length) return null
  if (ranked[0]!.score === 1000000) return ranked[0]!.turn
  if (difficulty === 'easy') {
    const best = ranked[0]!.score
    const options = ranked.filter((item) => item.score >= best - 50).slice(0, 4)
    return options[observation.board.ply % options.length]!.turn
  }

  // Constructed opponent cards and future shared replacements are unknown.
  // Search replies with known public information only; never infer a
  // terminal result merely because this reduced reply sample is empty.
  let best: RankedTurn | undefined
  for (const candidate of ranked.slice(0, limits.beam)) {
    const known =
      observation.mode === 'shared'
        ? observation.cards.filter(
            (card) => card.instanceId !== candidate.turn.card?.instanceId,
          )
        : []
    const perCard = known.length
      ? Math.floor(limits.replies / (known.length * 2))
      : 0
    const replyLimits = {
      ...limits,
      ordinary: limits.replies - perCard * known.length,
      perCard,
      perPlan: Math.min(limits.perPlan, perCard),
      plans: Math.min(limits.plans, 64),
    }
    const replies = sampledTurns(candidate.board, known, replyLimits, 2)
    // Prefer the strongest visible reply rather than claiming hidden draws.
    const worst = replies.length
      ? Math.min(
          ...replies.map((reply) =>
            variantScore(
              resolveVariantTurn(candidate.board, reply).state,
              actor,
            ),
          ),
        )
      : candidate.score
    const score = Math.round(candidate.score * 0.35 + worst * 0.65)
    if (!best || score > best.score) best = { ...candidate, score }
  }
  return best?.turn ?? ranked[0]!.turn
}

export function chooseChallengeCpuTurn(
  board: VariantState,
  difficulty: CpuDifficulty = 'normal',
): VariantTurn | null {
  return chooseVariantCpuTurn(
    { board, cards: [], mode: 'constructed', cardlessOpponent: true },
    difficulty,
  )
}

// Campaign advice has complete public information. Rank every underlying move
// before considering a bounded set of replies; pawn placements must not crowd
// all later moves out of the ordinary CPU's prefix sample.
function adviceScore(board: VariantState, seat: Color): number {
  const position = board.position
  let material = 0
  let nonPawn = 0
  for (const piece of position.b) {
    const kind = piece.toLowerCase()
    const value = values[kind] ?? 0
    material += seat * (colorOf(piece) || 0) * value
    if (kind !== 'p') nonPawn += value
  }
  const own = position.b.indexOf(seat === 1 ? 'K' : 'k')
  const enemy = position.b.indexOf(seat === 1 ? 'k' : 'K')
  const distance = Math.max(
    Math.abs((own & 7) - (enemy & 7)),
    Math.abs((own >> 4) - (enemy >> 4)),
  )
  const edge = (square: number) =>
    Math.min(square & 7, 7 - (square & 7), square >> 4, 7 - (square >> 4))
  const conversion =
    nonPawn <= 1800 && Math.abs(material) >= 400
      ? Math.sign(material) *
        (100 - distance * 12 - edge(material > 0 ? enemy : own) * 24)
      : 0
  return variantScore(board, seat) + conversion
}

function adviceCandidates(board: VariantState, actor: Color): RankedTurn[] {
  const bestByMove = new Map<string, RankedTurn>()
  for (const turn of turnsAfterCard(board)) {
    const next = resolveVariantTurn(board, turn).state
    const outcome = variantOutcome(next, [])
    const candidate = {
      turn,
      board: next,
      score:
        outcome?.kind === 'checkmate'
          ? 1000000
          : outcome?.kind === 'draw'
            ? 0
            : adviceScore(next, actor),
    }
    const key = moveKey(turn.move)
    const previous = bestByMove.get(key)
    const previousDraw =
      previous && variantOutcome(previous.board, [])?.kind === 'draw'
    const draw = outcome?.kind === 'draw'
    if (
      !previous ||
      (previousDraw && !draw) ||
      (Boolean(previousDraw) === draw && candidate.score > previous.score)
    )
      bestByMove.set(key, candidate)
  }
  return [...bestByMove.values()].sort((a, b) => b.score - a.score)
}

export function chooseChallengeAdviceTurn(
  board: VariantState,
  history: readonly VariantTurn[],
): VariantTurn | null {
  const actor = board.position.t as Color
  const candidates = adviceCandidates(board, actor)
  if (!candidates.length) return null
  if (candidates[0]!.score === 1000000) return candidates[0]!.turn
  // A drawn campaign battle is a failed objective. Avoid immediate draws
  // whenever a non-terminal legal move is available.
  const ongoing = candidates.filter(
    (candidate) => !variantOutcome(candidate.board, []),
  )
  const ranked = ongoing.length ? ongoing : candidates
  const recent = history.filter((_, index) => index % 2 === 0).slice(-6)
  let best = ranked[0]!
  let bestScore = -Infinity
  const beam = board.scenario === 'pawn-after-move' ? 3 : 6
  for (const candidate of ranked.slice(0, beam)) {
    const replies = adviceCandidates(candidate.board, -actor as Color)
    const worst = !replies.length
      ? 0
      : replies[0]!.score === 1000000
        ? -1000000
        : -replies[0]!.score
    const repeated = recent.filter(
      ({ move }) =>
        moveKey(move) === moveKey(candidate.turn.move) ||
        (move.from === candidate.turn.move.to &&
          move.to === candidate.turn.move.from),
    ).length
    const score = candidate.score * 0.25 + worst * 0.75 - repeated * 20
    if (score > bestScore) {
      best = candidate
      bestScore = score
    }
  }
  return best.turn
}

export function chooseConstructedCpuTurn(
  view: ReturnType<typeof constructedView>,
  difficulty: CpuDifficulty = 'normal',
): ConstructedCommand | null {
  const turn = chooseVariantCpuTurn(
    {
      board: view.board,
      cards: view.hand,
      mode: 'constructed',
      finished: Boolean(view.result),
    },
    difficulty,
  )
  if (!turn || turn.card || difficulty === 'easy') return turn

  // Cycle one currently unusable card rather than inspecting future draws.
  const unused = view.hand.find(
    (instance) =>
      !take(
        cardPlayCandidates(view.board, instance),
        CPU_LIMITS[difficulty].plans,
      ).some((play) => !turnsAfterCard(view.board, play).next().done),
  )
  return unused ? { ...turn, discardIds: [unused.instanceId] } : turn
}

export function chooseSharedCpuTurn(
  view: ReturnType<typeof sharedView>,
  difficulty: CpuDifficulty = 'normal',
): SharedCommand | null {
  const turn = chooseVariantCpuTurn(
    {
      board: view.board,
      cards: view.row.filter((card): card is CardInstance => card !== null),
      mode: 'shared',
      finished: Boolean(view.result),
    },
    difficulty,
  )
  return turn ? { ...turn, expectedPly: view.revision } : null
}

// Orthodox and Chess960 use the same orthodox legality engine, not a
// Stockfish invocation on an incompatible card-modified position.
export function chooseChessCpuMove(
  game: Pick<Game, 'position' | 'result'>,
  difficulty: CpuDifficulty = 'normal',
): Move | null {
  if (game.result) return null
  const actor = game.position.t as Color
  const ranked = legalMoves(game.position)
    .map((move) => {
      const next = applyUnchecked(game.position, move)
      const replies = legalMoves(next)
      const terminal = !replies.length
      const score = terminal
        ? inCheck(next)
          ? 1000000
          : 0
        : positionScore(next, actor) + (inCheck(next) ? 40 : 0)
      return { move, next, replies, score, terminal }
    })
    .sort((a, b) => b.score - a.score)
  if (!ranked.length) return null
  if (ranked[0]!.score === 1000000 || difficulty === 'easy') {
    return ranked[0]!.move
  }
  const limits = CPU_LIMITS[difficulty]
  let best = ranked[0]!
  let bestScore = -Infinity
  for (const candidate of ranked.slice(0, limits.beam)) {
    const replyScores = candidate.replies.map((reply) => {
      const after = applyUnchecked(candidate.next, reply)
      if (!legalMoves(after).length && inCheck(after)) return -1000000
      return positionScore(after, actor)
    })
    const score = candidate.terminal
      ? candidate.score
      : Math.min(...replyScores)
    if (score > bestScore) {
      bestScore = score
      best = candidate
    }
  }
  return best.move
}
