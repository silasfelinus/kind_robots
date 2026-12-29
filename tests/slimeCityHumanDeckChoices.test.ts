import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  humanDeckChoices,
  newMatchDeckDraft,
  resolveHumanDeck,
} from '../utils/slimeCity/humanDeckChoices'
import type { ClashRewardSetup } from '../utils/slimeCity/clashRewards'
import type { TeamId } from '../utils/slimeCity/prototypes'

const solo: ClashRewardSetup = { format: 'solo', cards: ['starter-cards'] }
const saved: ClashRewardSetup = { format: 'solo', cards: ['saved-cards'] }
const alliance: ClashRewardSetup = {
  format: 'alliance',
  deck: { general: 'riot', ally: 'catgirls', cards: ['alliance-cards'] },
}
const options = humanDeckChoices({
  teams: [
    { id: 'catgirls', name: 'Gene Riot Catgirls' },
    { id: 'riot', name: 'Anarkiss' },
    { id: 'undertow', name: 'Undertow' },
  ],
  library: [
    { id: 'solo', name: 'Solo deck', general: 'catgirls' },
    { id: 'mix', name: 'Saved crossover', general: 'riot' },
    { id: 'locked', name: 'Unavailable cards', general: 'undertow' },
    { id: 'incomplete', name: 'Incomplete deck', general: 'catgirls' },
  ],
  duelDeck: (team: TeamId, format, id) => {
    if (team === 'undertow') return null
    if (format === 'faction-classic') return solo
    return id === 'solo' ? saved : id === 'mix' ? alliance : null
  },
})

test('shows starters and legal saved decks across crews, not incomplete or locked decks', () => {
  assert.deepEqual(
    options.map((deck) => deck.id),
    ['saved:solo', 'saved:mix', 'starter:catgirls', 'starter:riot'],
  )
})

test('the explicit deck supplies its own crew and cards, not the CPU crew', () => {
  const choice = resolveHumanDeck(options, 'saved:mix', 'catgirls', 'solo')
  assert.equal(choice?.team, 'riot')
  assert.deepEqual(choice?.setup, alliance)
  assert.equal(
    resolveHumanDeck(options, 'starter:catgirls', 'riot')?.id,
    'starter:catgirls',
  )
})

test('uses a valid default if a saved deck disappears, and handles no playable decks', () => {
  assert.deepEqual(
    resolveHumanDeck(options, 'saved:deleted', 'catgirls', 'solo')?.setup,
    saved,
  )
  assert.equal(
    resolveHumanDeck(options, '', 'riot', 'solo')?.id,
    'starter:riot',
  )
  assert.equal(resolveHumanDeck([], 'saved:deleted', 'riot'), null)
})

test('New deck starts at zero cards while Edit starter copies without altering the original', () => {
  const starter = ['starter-1', 'starter-2']
  const blank = newMatchDeckDraft('riot', 'empty', () => {
    throw new Error('A blank deck must not read starter cards')
  })
  assert.deepEqual(blank, { general: 'riot', ally: null, cards: [] })
  const copy = newMatchDeckDraft('riot', 'starter', () => starter)
  copy.cards.pop()
  assert.deepEqual(starter, ['starter-1', 'starter-2'])
})
