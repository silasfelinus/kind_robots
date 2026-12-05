import assert from 'node:assert/strict'
import { SF_NPC_DECK } from '../superfamous/deck'
import {
  sfCityAdvance,
  sfCityCommand,
  sfCityCpuCommand,
  sfCityResolve,
  sfCityView,
  sfNewCityGame,
  type SfCityGame,
} from '../superfamous/cityGame'

function verifyCast(game: SfCityGame) {
  const cast = game.match.cast
  const ids = [
    ...cast.players,
    ...cast.reserved,
    ...cast.deck,
    ...cast.roles.flatMap((roles) =>
      Object.values(roles).map((role) => role.npc),
    ),
    ...Object.values(cast.offers).flatMap((offer) => offer.cards),
  ]
  assert.equal(ids.length, 48)
  assert.equal(new Set(ids).size, 48)
}

function run(seed: number, seats: number) {
  let game = sfNewCityGame(
    seed,
    SF_NPC_DECK.slice(0, seats).map((npc) => npc.signature),
  )
  verifyCast(game)
  while (game.match.phase !== 'done') {
    assert.equal(sfCityResolve(game), false)
    for (let seat = 0; seat < seats; seat += 1) {
      const command = sfCityCpuCommand(sfCityView(game, seat), seat)
      assert.ok(command)
      assert.ok(sfCityCommand(game, seat, command))
      assert.equal(sfCityCommand(game, seat, command), false)
      if (seat + 1 < seats)
        assert.equal(sfCityView(game, seat + 1).bids[seat], null)
    }
    assert.ok(sfCityResolve(game))
    assert.equal(sfCityResolve(game), false)
    verifyCast(game)
    for (let seat = 0; seat < seats; seat += 1) {
      for (let iteration = 0; iteration < 40; iteration += 1) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command) break
        assert.ok(sfCityCommand(game, seat, command), JSON.stringify(command))
      }
      assert.equal(sfCityCpuCommand(sfCityView(game, seat), seat), null)
      assert.ok(game.match.rewards.every((reward) => reward.seat !== seat))
    }
    assert.ok(sfCityAdvance(game))
    verifyCast(game)
    game = JSON.parse(JSON.stringify(game)) as SfCityGame
  }
  assert.ok(game.finale)
  assert.equal(game.match.round, 8)
  assert.equal(sfCityAdvance(game), false)
  assert.ok(
    game.match.seats.every((seat) => seat.armor >= 0 && seat.credits >= 0),
  )
  const view = sfCityView(game, null)
  assert.ok(!('rng' in view))
  assert.ok(!('crewPool' in view.villain))
  assert.equal(view.standings.length, seats)
  return game
}

for (const seats of [2, 3, 4])
  for (let seed = 1; seed <= 20; seed += 1)
    assert.deepEqual(run(seed, seats), run(seed, seats))

console.log('Superfamous integrated city games: OK')

const psychics = sfNewCityGame(55, [
  'psychic-birthright',
  'psychic-discipline',
  'alien-fire',
])
for (const player of psychics.match.seats) {
  player.form = 3
  player.credits = 4
}
const patrol = { id: 'patrol' as const, tokens: 2, armor: 1 }
assert.equal(
  sfCityCommand(psychics, 2, { type: 'seal', allocations: [], readTarget: 0 }),
  false,
)
assert.equal(
  sfCityCommand(psychics, 0, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 0,
  }),
  false,
)
assert.ok(
  sfCityCommand(psychics, 0, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 1,
  }),
)
assert.equal(sfCityView(psychics, 0).psychic.read, null)
assert.ok(
  sfCityCommand(psychics, 1, {
    type: 'seal',
    allocations: [patrol],
    readTarget: 0,
  }),
)
assert.equal(sfCityResolve(psychics), false)
assert.ok(sfCityCommand(psychics, 2, { type: 'seal', allocations: [patrol] }))
assert.ok(sfCityResolve(psychics))
assert.equal(psychics.match.phase, 'bid')
assert.equal(sfCityView(psychics, 2).psychic.read, null)
assert.equal(sfCityView(psychics, null).psychic.read, null)
assert.deepEqual(sfCityView(psychics, 0).psychic.read?.snapshot, [
  { id: 'patrol', tokens: 2 },
])
assert.equal(sfCityView(psychics, 0).bids[1], null)
assert.equal(sfCityResolve(psychics), false)
const restoredRead = JSON.parse(JSON.stringify(psychics)) as SfCityGame
assert.deepEqual(sfCityView(restoredRead, 0), sfCityView(psychics, 0))
assert.equal(
  sfCityCommand(psychics, 0, {
    type: 'read-adjust',
    move: { from: 'patrol', to: 'training', tokens: 2 },
  }),
  false,
)
assert.ok(
  sfCityCommand(psychics, 0, {
    type: 'read-adjust',
    move: { from: 'patrol', to: 'training', tokens: 1 },
  }),
)
assert.deepEqual(sfCityView(psychics, 1).psychic.read?.snapshot, [
  { id: 'patrol', tokens: 2 },
])
assert.equal(sfCityView(psychics, 1).bids[0], null)
assert.equal(
  sfCityCommand(psychics, 0, { type: 'read-adjust', move: null }),
  false,
)
assert.ok(sfCityCommand(psychics, 1, { type: 'read-adjust', move: null }))
assert.ok(sfCityResolve(psychics))
assert.equal(psychics.match.phase, 'reward')
assert.deepEqual(psychics.match.bids[0], [
  { id: 'patrol', tokens: 1, armor: 1 },
  { id: 'training', tokens: 1, armor: 0 },
])
assert.deepEqual(sfCityView(psychics, 0).psychic.readBy, [1])
assert.deepEqual(sfCityView(psychics, 2).psychic.readBy, [])
console.log('Superfamous psychic snapshot and simultaneous adjustments: OK')
