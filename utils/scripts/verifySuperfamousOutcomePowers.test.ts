import assert from 'node:assert/strict'
import {
  sfCityCommand,
  sfCityView,
  sfNewCityGame,
} from '../superfamous/cityGame'
import { SF_OUTCOME_POWERS } from '../superfamous/outcomePowers'
import { SF_LIVE_POWERS } from '../superfamous/cityPowers'
import { sfPowerLine } from '../superfamous/powers'
import {
  sfApplyCityEvent,
  sfCityFromPicks,
  sfNewCitySave,
  sfParseCitySave,
  type SfCityEvent,
} from '../superfamous/citySave'
import { sfHandCandidates, sfStarterDeal } from '../superfamous/starter'
import type { SfActivityId, SfActivityOutcome } from '../superfamous/locations'

assert.equal(SF_OUTCOME_POWERS.length, 70)
assert.equal(
  new Set(SF_LIVE_POWERS.map((power) => power.identity + ':' + power.level))
    .size,
  SF_LIVE_POWERS.length,
)
for (const definition of SF_OUTCOME_POWERS) {
  const printed = sfPowerLine(definition.identity)[definition.level - 1]!
  for (const face of ['hero', 'villain'] as const) {
    const game = sfNewCityGame(51, [
      definition.identity,
      definition.identity === 'alien-fire' ? 'magic-air' : 'alien-fire',
    ])
    const match = game.match
    const player = match.seats[0]!
    player.form = definition.level
    player.credits = 5
    player.armor = 5
    game.powers[0]!.face = face
    const effect = definition[face]
    const command = { type: 'power', power: definition.id } as const
    assert.equal(
      sfCityCommand(game, 0, command),
      false,
      'cannot activate before reveal',
    )
    match.phase = 'reward'
    assert.equal(
      sfCityCommand(game, 0, command),
      false,
      definition.id + ' invalid empty board',
    )
    const lane = (
      id: SfActivityId,
      winner: boolean,
      contested = true,
    ): SfActivityOutcome => ({
      id,
      capacity: 1,
      visited: true,
      contested,
      winners: winner ? [0] : [1],
      tied: [],
      grants: winner
        ? [
            {
              seat: 0,
              ordinary: true,
              renown: 0,
              cleared: 1,
              armor: 0,
              draw: null,
            },
          ]
        : [],
      threat: { count: 0, warned: false, destroyed: false },
    })
    const target =
      effect.target === 'any' ||
      effect.target === 'foil' ||
      effect.target === 'hijack'
        ? 'patrol'
        : effect.target
    const loss = effect.trigger === 'armor-loss' || effect.trigger === 'loss'
    match.bids[0] = [{ id: target, tokens: 1, armor: 1 }]
    match.outcomes = [lane(target, !loss, effect.trigger !== 'uncontested')]
    if (['two-wins', 'two-ordinary', 'mixed-wins'].includes(effect.trigger))
      match.outcomes.push(lane('training', true))
    if (effect.trigger === 'shared-villain') {
      const shared = lane('villain', true)
      shared.grants.push({
        seat: 1,
        ordinary: true,
        cleared: 0,
        renown: 0,
        armor: 0,
        draw: 'villain',
      })
      match.outcomes = [shared]
    }
    if (effect.trigger === 'villain-choice')
      game.villain.offers = [
        {
          seat: 0,
          round: 1,
          choice: effect.target === 'foil' ? 'foil' : 'hijack',
        },
      ]
    if (effect.trigger === 'role-ordinary' && effect.role) {
      assert.equal(sfCityCommand(game, 0, command), false, 'missing role')
      match.cast.roles[0]![effect.role] = {
        npc: match.cast.deck[0]!,
        points: 0,
      }
    }
    if (effect.trigger === 'rival-ordinary') {
      assert.equal(sfCityCommand(game, 0, command), false, 'no rival reward')
      const rivalLane = lane(
        target === 'training' ? 'research' : 'training',
        false,
      )
      rivalLane.grants.push({
        seat: 1,
        ordinary: true,
        renown: 0,
        cleared: 0,
        armor: 0,
        draw: null,
      })
      match.outcomes.push(rivalLane)
    }
    if (effect.trigger === 'recruited-role' && effect.role) {
      assert.equal(sfCityCommand(game, 0, command), false, 'no recruitment')
      match.cast.roles[0]![effect.role] = {
        npc: match.cast.deck[0]!,
        points: 0,
      }
      game.relationships.active[0]![effect.role] = {
        npc: match.cast.deck[0]!,
        level: 1,
      }
      assert.equal(sfCityCommand(game, 0, command), false, 'old relationship')
      Reflect.deleteProperty(game.relationships.active[0]!, effect.role)
    }
    if (effect.trigger === 'reinforced-role' && effect.role) {
      match.cast.roles[0]![effect.role] = {
        npc: match.cast.deck[0]!,
        points: 2,
      }
      assert.equal(sfCityCommand(game, 0, command), false, 'unreinforced role')
      match.cast.roles[0]![effect.role]!.points = 3
    }
    if (effect.trigger === 'split-bid') {
      assert.equal(sfCityCommand(game, 0, command), false, 'only one bid')
      match.bids[0]!.push({
        id: target === 'training' ? 'patrol' : 'training',
        tokens: 1,
        armor: 0,
      })
    }
    if (effect.trigger === 'unarmored') {
      assert.equal(sfCityCommand(game, 0, command), false, 'Armor committed')
      match.bids[0]![0]!.armor = 0
    }
    if (effect.trigger === 'gear-ordinary') {
      assert.equal(sfCityCommand(game, 0, command), false, 'no gadget')
      match.content.inventory[0]!.push('gadget-rescue-harness')
    }
    if (effect.trigger === 'repeat-ordinary') {
      assert.equal(sfCityCommand(game, 0, command), false, 'no prior win')
      match.round = 8
      game.news.push({
        round: 7,
        destroyed: [],
        results: [
          {
            seat: 0,
            lane: target,
            result: 'won',
            cleared: 0,
            ordinary: true,
          },
        ],
      })
    }
    if (effect.cost) {
      const available = player[effect.cost]
      player[effect.cost] = 0
      assert.equal(sfCityCommand(game, 0, command), false, 'unaffordable')
      player[effect.cost] = available
    }
    match.round = 8 // Outcome powers remain usable before the finale.
    const before = {
      armor: player.armor,
      credits: player.credits,
      renown: player.renown,
      contribution: game.villain.contribution[0]!,
    }
    assert.equal(sfCityView(game, null).powerOptions.length, 0)
    assert.equal(sfCityCommand(game, 1, command), false)
    const option = sfCityView(game, 0).powerOptions.find(
      (entry) => entry.command.power === definition.id,
    )
    assert.equal(option?.label, printed[face])
    assert.ok(sfCityCommand(game, 0, command), definition.id + ' ' + face)
    const after = {
      armor: player.armor,
      credits: player.credits,
      renown: player.renown,
      contribution: game.villain.contribution[0]!,
    }
    for (const key of ['armor', 'credits', 'renown', 'contribution'] as const)
      assert.equal(
        after[key],
        before[key] +
          (effect.gain === key ? effect.amount : 0) -
          (effect.cost === key ? (effect.price ?? 0) : 0),
      )
    assert.equal(sfCityCommand(game, 0, command), false)
  }
}
// Replay a genuine journal containing one of the new explicit activations.
let seed = 1
while (
  seed < 2000 &&
  !sfHandCandidates(sfStarterDeal(seed, 2)[0]!).includes('alien-fire')
)
  seed++
assert.ok(seed < 2000)
const save = sfNewCitySave(seed, 2, 1)
save.picks.push('alien-fire')
const game = sfCityFromPicks(save)!
const apply = (event: SfCityEvent) => {
  assert.ok(sfApplyCityEvent(game, event))
  save.events.push(event)
}
apply({ type: 'command', seat: 0, command: { type: 'seal', allocations: [] } })
apply({ type: 'command', seat: 1, command: { type: 'seal', allocations: [] } })
apply({ type: 'resolve' })
apply({
  type: 'command',
  seat: 0,
  command: { type: 'power', power: 'solar-core' },
})
apply({ type: 'advance' })
assert.deepEqual(sfParseCitySave(JSON.stringify(save))?.game, game)
assert.equal(
  sfParseCitySave(
    JSON.stringify({
      ...save,
      events: [
        ...save.events,
        {
          type: 'command',
          seat: 0,
          command: { type: 'power', power: 'solar-core' },
        },
      ],
    }),
  ),
  null,
)
console.log('Superfamous outcome power faces: OK')
