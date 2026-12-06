import type { SoloDelveState } from './deckbuilding/soloDelve'
import {
  DEEPHEART_COMPETITIVE_RULES as rules,
  type DelveState,
  type DelveCommand,
} from './deckbuilding/competitiveDelve'
import type { MatchRecord } from '../multiplayer/match'

type LocalMatch = MatchRecord<DelveState, DelveCommand>

export interface ModeQuestProgress {
  soloFights: number
  soloVictories: number
  cpuFinished: number
  cpuVictories: number
}

/** Count only forward transitions of the active, persisted local run.
 * Identical autosaves, replayed CPU snapshots and restarts earn nothing.
 * No online awards are inferred from a client projection.
 */
export function modeQuestProgress(
  mode: 'solo' | 'cpu',
  previous: unknown,
  next: unknown,
): ModeQuestProgress {
  const delta = {
    soloFights: 0,
    soloVictories: 0,
    cpuFinished: 0,
    cpuVictories: 0,
  }
  if (!previous || !next) return delta
  if (mode === 'solo') {
    const before = previous as SoloDelveState
    const after = next as SoloDelveState
    if (
      before.seed !== after.seed ||
      before.hero !== after.hero ||
      before.contentVersion !== after.contentVersion ||
      before.version !== after.version ||
      !Number.isSafeInteger(before.defeated) ||
      !Number.isSafeInteger(after.defeated) ||
      after.defeated < before.defeated ||
      before.phase === 'victory' ||
      before.phase === 'defeat'
    )
      return delta
    delta.soloFights = after.defeated - before.defeated
    delta.soloVictories = after.phase === 'victory' ? 1 : 0
    return delta
  }
  const before = previous as LocalMatch
  const after = next as LocalMatch
  if (
    !before.config ||
    !after.config ||
    !before.state ||
    !after.state ||
    before.config.id !== after.config.id ||
    before.config.game !== rules.game ||
    after.config.game !== rules.game ||
    before.config.rulesVersion !== after.config.rulesVersion ||
    before.config.contentVersion !== after.config.contentVersion ||
    !Number.isSafeInteger(before.revision) ||
    !Number.isSafeInteger(after.revision) ||
    after.revision <= before.revision ||
    before.state.finished ||
    !after.state.finished
  )
    return delta
  const seat = after.config.seats?.find(
    (entry) => entry.id === 'human' && entry.kind === 'human',
  )
  if (!seat) return delta
  const result = rules.terminalResult(after.state)
  if (!result) return delta
  delta.cpuFinished = 1
  delta.cpuVictories = result.winners.includes(seat.id) ? 1 : 0
  return delta
}
