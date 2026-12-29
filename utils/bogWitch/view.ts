// What one witch may know. The order of the bog, the cards still to come to
// market and the seed stay behind; everything else in this game is played face
// up. The CPU witches are handed this too, so they can't know more than a
// person in their seat.
import { BOG, BOG_KINDS } from './engine'
import type { BogCard, BogCount, MatchState } from './types'

export type MatchView = Omit<
  MatchState,
  'bog' | 'grimoire' | 'seed' | 'random'
> & {
  seat: number
  bogSize: number
}

export function viewFor(state: MatchState, seat: number): MatchView {
  const {
    bog,
    grimoire: _hidden,
    seed: _seed,
    random: _random,
    ...open
  } = state
  return {
    ...open,
    seat,
    bogSize: bog.length,
    peek: state.peek?.seat === seat ? state.peek : null,
  }
}

type Open = Pick<MatchState, 'discard' | 'witches'>

/** What must still be in the bog, counted from the cards everybody has seen. */
export function leftInBog(open: Open): BogCount {
  const left: BogCount = { ...BOG }
  const seen = (card: BogCard) => {
    left[card] -= 1
  }
  open.discard.forEach(seen)
  for (const witch of open.witches) witch.drawn.forEach(seen)
  return left
}

export function curseChance(open: Open): number {
  const left = leftInBog(open)
  const total = BOG_KINDS.reduce((sum, kind) => sum + left[kind], 0)
  return total > 0 ? left.curse / total : 0
}
