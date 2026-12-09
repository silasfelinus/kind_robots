import { replayChess, type ChessReplay } from './chess'
import { STARTER_DECKS } from './cards'
import {
  replayConstructed,
  type ConstructedConfig,
  type ConstructedCommand,
  type ConstructedMatch,
} from './constructedMatch'
import {
  replayShared,
  type SharedConfig,
  type SharedCommand,
  type SharedMatch,
} from './sharedMatch'

export type LocalJournal =
  | { version: 1; mode: 'classic' | '960'; replay: ChessReplay }
  | {
      version: 1
      mode: 'constructed'
      config: ConstructedConfig
      commands: ConstructedCommand[]
    }
  | {
      version: 1
      mode: 'shared'
      config: SharedConfig
      commands: SharedCommand[]
    }

export type LocalCheckpoint = {
  journal: LocalJournal
  handoff: boolean
  rotate: boolean
  resigned?: 1 | -1
}

export function localMatchKey(
  account: number | null | undefined,
  kind: 'chess' | 'cards',
) {
  return (
    'kr-checkmate-local-v1:' +
    (account && account !== 10 ? account : 'guest') +
    ':' +
    kind
  )
}

export function guestJournalAllowed(journal: LocalJournal) {
  if (journal.mode !== 'constructed') return true
  return ([1, -1] as const).every((side) =>
    STARTER_DECKS.some(
      (deck) =>
        JSON.stringify(deck.cards) ===
        JSON.stringify(journal.config.decks[side]),
    ),
  )
}
export function replayLocal(journal: LocalJournal) {
  if (journal.version !== 1) throw Error('Unsupported local version')
  switch (journal.mode) {
    case 'classic':
    case '960':
      return replayChess(journal.replay)
    case 'constructed':
      return replayConstructed(journal.config, journal.commands)
    case 'shared':
      return replayShared(journal.config, journal.commands)
    default:
      throw Error('Unsupported local mode')
  }
}
export function resignLocal<T extends ConstructedMatch | SharedMatch>(
  game: T,
  side: 1 | -1,
): T {
  if (game.result || game.board.position.t !== side)
    throw Error('Invalid local resignation')
  return {
    ...game,
    result: { kind: 'resignation', winner: side === 1 ? -1 : 1 },
  }
}
export function encodeLocal(checkpoint: LocalCheckpoint) {
  const text = JSON.stringify(checkpoint)
  if (text.length > 256 * 1024) throw Error('Local save too large')
  return text
}
export function decodeLocal(text: string) {
  if (text.length > 256 * 1024) throw Error('Local save too large')
  const saved = JSON.parse(text) as LocalCheckpoint
  if (
    !saved ||
    typeof saved.handoff !== 'boolean' ||
    typeof saved.rotate !== 'boolean' ||
    !saved.journal
  )
    throw Error('Invalid local checkpoint')
  const journal = saved.journal
  const commands =
    'replay' in journal ? journal.replay?.commands : journal.commands
  if (!Array.isArray(commands) || commands.length > 600)
    throw Error('Invalid local journal')
  let game = replayLocal(journal)
  if (saved.resigned !== undefined) {
    if (
      !('board' in game) ||
      ![1, -1].includes(saved.resigned) ||
      saved.handoff
    )
      throw Error('Invalid local resignation')
    game = resignLocal(game, saved.resigned)
  }
  return { ...saved, game }
}
