import { squareName } from '../chessweeper/chessEngine'
import { cardById } from './cards'
import { legalVariantTurns, type CardInstance } from './legalTurns'
import type { CardPlay, VariantState, VariantTurn } from './variantTurns'

export type PreviewCardChoice = {
  play: CardPlay
  label: string
  turns: VariantTurn[]
}

function describe(play: CardPlay, state: VariantState): string {
  if (play.retireId || play.replaceId) {
    const slot = state.slots.find(
      (item) => item.instanceId === (play.retireId ?? play.replaceId),
    )
    return (
      (play.retireId ? 'Retire ' : 'Replace ') +
      (slot ? (cardById(slot.cardId)?.title ?? slot.cardId) : 'effect')
    )
  }
  if (!play.targets) return 'Activate effect'
  return [
    play.targets.squares.map(squareName).join(' → '),
    play.targets.transformTo?.toUpperCase(),
  ]
    .filter(Boolean)
    .join(' · ')
}

// This intentionally enumerates only the selected starter instance.
// The full catalog console will need lazy incremental target selection.
export function previewCardChoices(
  board: VariantState,
  instance: CardInstance,
): PreviewCardChoice[] {
  const groups = new Map<string, PreviewCardChoice>()
  for (const turn of legalVariantTurns(board, [instance])) {
    if (!turn.card) continue
    const key = JSON.stringify(turn.card)
    let group = groups.get(key)
    if (!group) {
      group = { play: turn.card, label: describe(turn.card, board), turns: [] }
      groups.set(key, group)
    }
    group.turns.push(turn)
  }
  return [...groups.values()]
}
