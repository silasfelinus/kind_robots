import { vtEndTurn, vtLegalPlays, vtLevel, vtOther, vtPlay } from './battle'
import type { VtBattle, VtSide } from './types'

function boardValue(state: VtBattle, side: VtSide): number {
  return state.sides[side].lanes.reduce(
    (sum, found) =>
      sum + (found ? found.attack * 1.5 + found.hp + found.guard * 0.5 : 0),
    0,
  )
}

export function vtScore(state: VtBattle, side: VtSide): number {
  const foe = vtOther(side)
  if (state.winner === side) return 10_000
  if (state.winner === foe) return -10_000
  const own = state.sides[side]
  const their = state.sides[foe]
  return (
    (own.life - their.life) * 2 +
    boardValue(state, side) -
    boardValue(state, foe) +
    Object.values(own.levels).reduce((sum, level) => sum + level, 0) * 0.25
  )
}

export function vtCpuPlay(
  state: VtBattle,
  side: VtSide,
): { handIndex: number; lane: number } | null {
  const plays = vtLegalPlays(state, side)
  let best: { handIndex: number; lane: number } | null = null
  let bestScore = -Infinity
  for (const play of plays) {
    const after = vtPlay(state, side, play.handIndex, play.lane)
    const id = state.sides[side].hand[play.handIndex]!
    const evolving = vtLevel(state, side, id) < 3 ? 0.5 : 0
    const value = vtScore(vtEndTurn(after), side) + evolving
    if (value > bestScore) {
      bestScore = value
      best = play
    }
  }
  return best
}

/** Plays the CPU side's whole turn and ends it. */
export function vtCpuTurn(input: VtBattle): VtBattle {
  let state = input
  const side = state.turn
  while (!state.winner && state.turn === side && state.playsLeft > 0) {
    const play = vtCpuPlay(state, side)
    if (!play) break
    state = vtPlay(state, side, play.handIndex, play.lane)
  }
  return state.winner ? state : vtEndTurn(state)
}
