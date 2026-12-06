import assert from 'node:assert/strict'
import { sfCityCpuCommand, sfCityView } from '../superfamous/cityGame'
import { sfHandCandidates, sfStarterDeal } from '../superfamous/starter'
import {
  sfApplyCityEvent,
  sfCityFromPicks,
  sfNewCitySave,
  sfParseCitySave,
  type SfCityEvent,
} from '../superfamous/citySave'
import { gameSaveBySlug } from '../gameSaves/registry'

assert.ok(
  gameSaveBySlug('superfamous')?.keys.includes('kr-superfamous-city-v2'),
)
for (const seats of [2, 3, 4]) {
  const save = sfNewCitySave(432, seats, 2)
  const hands = sfStarterDeal(save.seed, seats)
  save.picks.push(sfHandCandidates(hands[0]!)[0]!)
  assert.equal(sfParseCitySave(JSON.stringify(save))?.game, null)
  save.picks.push(sfHandCandidates(hands[1]!)[0]!)
  const game = sfCityFromPicks(save)!
  const apply = (event: SfCityEvent) => {
    assert.ok(sfApplyCityEvent(game, event))
    save.events.push(event)
    const restored = sfParseCitySave(JSON.stringify(save))
    assert.ok(restored)
    assert.deepEqual(restored.game, game)
  }
  while (game.match.phase !== 'done') {
    for (let seat = 0; seat < seats; seat += 1) {
      const command = sfCityCpuCommand(sfCityView(game, seat), seat)!
      apply({ type: 'command', seat, command })
    }
    apply({ type: 'resolve' })
    if (sfCityView(game, null).psychic.reading) {
      for (let seat = 0; seat < seats; seat += 1) {
        const response = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (response) apply({ type: 'command', seat, command: response })
      }
      apply({ type: 'resolve' })
    }
    for (let seat = 0; seat < seats; seat += 1)
      for (let i = 0; i < 40; i += 1) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command) break
        apply({ type: 'command', seat, command })
      }
    apply({ type: 'advance' })
  }
  assert.ok(game.finale)
  assert.equal(sfParseCitySave(JSON.stringify({ ...save, version: 99 })), null)
  assert.equal(
    sfParseCitySave(
      JSON.stringify({
        ...save,
        events: [...save.events, { type: 'advance' }],
      }),
    ),
    null,
  )
  assert.equal(
    sfParseCitySave(
      JSON.stringify({
        ...save,
        events: [
          {
            type: 'command',
            seat: 0,
            command: {
              type: 'seal',
              allocations: [{ id: 'training', tokens: 99, armor: 0 }],
            },
          },
        ],
      }),
    ),
    null,
  )
}
assert.equal(
  sfParseCitySave(
    JSON.stringify({ ...sfNewCitySave(7, 2, 1), picks: ['bogus'] }),
  ),
  null,
)
assert.equal(sfParseCitySave('{broken'), null)
assert.equal(sfParseCitySave(JSON.stringify({ version: 1, seats: 100 })), null)
console.log('Superfamous city save replay: OK')
