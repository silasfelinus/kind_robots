import assert from 'node:assert/strict'
import {
  createVtBattle,
  vtCanPlay,
  vtEndTurn,
  vtLevel,
  vtPlay,
  VT_HAND_SIZE,
  VT_ROUND_LIMIT,
} from '../villainTactics/battle'
import {
  vtStageText,
  vtStarterDeck,
  VT_DECK_SIZE,
} from '../villainTactics/cards'
import { vtCpuTurn } from '../villainTactics/cpu'
import {
  vtMatchupProblems,
  vtPresetMatchup,
  vtRandomMatchup,
} from '../villainTactics/matchups'
import { vtPortrait, VT_SIGNATURES } from '../villainTactics/roster'
import type { VtBattle } from '../villainTactics/types'

assert.equal(VT_SIGNATURES.length, 48, 'all 48 Prom identities are fighters')

for (const lead of VT_SIGNATURES) {
  for (const allegiance of ['hero', 'villain'] as const) {
    for (const choice of [0, 1] as const) {
      const matchup = vtPresetMatchup(lead, allegiance, choice)
      assert.deepEqual(
        vtMatchupProblems(matchup),
        [],
        `${lead} ${allegiance} preset ${choice} is legal`,
      )
      for (const team of [matchup.player, matchup.rival]) {
        const { cards, deck } = vtStarterDeck(team)
        assert.equal(deck.length, VT_DECK_SIZE, `${team.lead} deck size`)
        const byId = new Map(cards.map((found) => [found.id, found]))
        const basics = deck.filter((id) => byId.get(id)?.tier === 'basic')
        const specials = deck.filter((id) => byId.get(id)?.tier !== 'basic')
        assert.equal(basics.length, 10, `${team.lead} has ten basic cards`)
        assert.equal(specials.length, 10, `${team.lead} has ten specials`)
        assert.equal(
          deck.filter((id) => byId.get(id)?.tier === 'bond').length,
          1,
          `${team.lead} carries exactly one bond card`,
        )
        for (const found of cards)
          for (const level of [1, 2, 3] as const)
            assert.ok(
              found.kind === 'fighter' || vtStageText(found, level),
              `${found.id} L${level} has rules text`,
            )
      }
    }
  }
  assert.ok(vtPortrait(lead, 'hero'), `${lead} has hero art`)
  assert.ok(vtPortrait(lead, 'villain'), `${lead} has villain art`)
  assert.ok(vtPortrait(lead, 'partner'), `${lead} has partner art`)
}

const unbonded = vtStarterDeck({
  ...vtPresetMatchup('accident-fire', 'hero').player,
  bond: false,
})
assert.equal(
  unbonded.deck.length,
  VT_DECK_SIZE,
  'an unearned bond still fills twenty',
)
assert.ok(
  !unbonded.cards.some((found) => found.tier === 'bond'),
  'no bond card before it is earned',
)

const preset = vtPresetMatchup('accident-fire', 'hero', 0)
const opening = createVtBattle(preset.player, preset.rival, 42, {
  first: 'player',
})
assert.equal(
  opening.playsLeft,
  1,
  'the first player gets one play on round one',
)
assert.equal(opening.sides.player.hand.length, VT_HAND_SIZE)
const again = createVtBattle(preset.player, preset.rival, 42, {
  first: 'player',
})
assert.deepEqual(opening, again, 'battles are seeded and deterministic')

const haymakerIndex = opening.sides.player.hand.indexOf('basic-haymaker')
let state: VtBattle = opening
if (haymakerIndex >= 0) {
  const before = state.sides.rival.life
  state = vtPlay(state, 'player', haymakerIndex, 2)
  assert.equal(
    state.sides.rival.life,
    before - 2,
    'a move into an empty lane hits the leader',
  )
  assert.equal(
    vtLevel(state, 'player', 'basic-haymaker'),
    2,
    'every copy evolves on play',
  )
  assert.equal(
    opening.sides.rival.life,
    before,
    'commands never mutate their input',
  )
}

const fighterState = createVtBattle(preset.player, preset.rival, 7, {
  first: 'player',
  deckOverride: { player: Array(20).fill('basic-cadet') },
})
const placed = vtPlay(fighterState, 'player', 0, 1)
assert.equal(placed.sides.player.lanes[1]?.attack, 2)
assert.equal(
  vtCanPlay(placed, 'player', 0, 1).ok,
  false,
  'no play remains on turn one',
)
const struck = vtEndTurn(placed)
assert.equal(struck.turn, 'rival')
assert.equal(struck.strikes.length, 1, 'the fighter strikes across its lane')
assert.equal(
  struck.sides.player.hand.length,
  0,
  'the unplayed hand is discarded',
)

const levelled = createVtBattle(preset.player, preset.rival, 7, {
  first: 'player',
  deckOverride: { player: Array(20).fill('basic-cadet') },
  startLevels: { player: { 'basic-cadet': 3 } },
})
assert.equal(
  vtPlay(levelled, 'player', 0, 0).sides.player.lanes[0]?.guard,
  2,
  'gadget-style starting levels apply in real combat',
)

let finished = 0
let longest = 0
for (let seed = 1; seed <= 60; seed++) {
  const matchup =
    seed % 2
      ? vtRandomMatchup(seed)
      : vtPresetMatchup(
          VT_SIGNATURES[seed % 48]!,
          seed % 4 ? 'hero' : 'villain',
          (seed % 2) as 0 | 1,
        )
  assert.deepEqual(vtMatchupProblems(matchup), [], `seed ${seed} matchup`)
  let game = createVtBattle(matchup.player, matchup.rival, seed)
  let turns = 0
  while (!game.winner && turns < 200) {
    game = vtCpuTurn(game)
    turns++
  }
  assert.ok(game.winner, `seed ${seed} reaches a result`)
  assert.ok(game.round <= VT_ROUND_LIMIT + 1, `seed ${seed} respects the bell`)
  longest = Math.max(longest, game.round)
  finished++
}
assert.equal(finished, 60)
console.log(
  `Villain Tactics battle checks passed (${finished} CPU mirror games, longest ${longest} rounds).`,
)
