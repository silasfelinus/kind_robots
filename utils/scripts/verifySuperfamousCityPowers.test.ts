import assert from 'node:assert/strict'
import {
  sfCityAdvance,
  sfCityCommand,
  sfCityResolve,
  sfCityView,
  sfNewCityGame,
} from '../superfamous/cityGame'
import { SF_LIVE_POWERS } from '../superfamous/cityPowers'
import { SF_BOARD_POWERS } from '../superfamous/boardPowers'
import { sfDraftTokens } from '../superfamous/draftMatch'
import { sfPowerLine } from '../superfamous/powers'
import {
  sfApplyCityEvent,
  sfCityFromPicks,
  sfNewCitySave,
  sfParseCitySave,
  type SfCityEvent,
} from '../superfamous/citySave'
import { sfHandCandidates, sfStarterDeal } from '../superfamous/starter'

assert.equal(SF_LIVE_POWERS.length, 66)
for (const power of SF_LIVE_POWERS)
  assert.ok(sfPowerLine(power.identity)[power.level - 1])
const stealth = sfNewCityGame(33, ['alien-air', 'magic-fire'])
stealth.match.seats[0]!.form = 2
stealth.match.threats.research = { count: 5, warned: false, destroyed: true }
const invis = { type: 'power', power: 'invisibility' } as const
assert.equal(sfCityCommand(stealth, 1, invis), false)
assert.ok(sfCityCommand(stealth, 0, invis))
assert.equal(sfCityCommand(stealth, 0, invis), false)
assert.equal(stealth.match.seats[0]!.credits, 1)
assert.equal(sfCityView(stealth, null).powerOptions.length, 0)
assert.equal(
  sfCityCommand(stealth, 1, {
    type: 'seal',
    allocations: [{ id: 'research', tokens: 1, armor: 0 }],
  }),
  false,
)
assert.ok(
  sfCityCommand(stealth, 0, {
    type: 'seal',
    allocations: [{ id: 'research', tokens: 1, armor: 0 }],
  }),
)
assert.ok(sfCityCommand(stealth, 1, { type: 'seal', allocations: [] }))
assert.ok(sfCityResolve(stealth))
assert.ok(
  stealth.match.outcomes.find((lane) => lane.id === 'research')?.grants[0]
    ?.ordinary,
)
assert.equal(
  stealth.match.outcomes.find((lane) => lane.id === 'research')?.grants[0]
    ?.cleared,
  0,
)
const gear = stealth.match.rewards.find((reward) => reward.kind === 'gear')!
assert.ok(sfCityCommand(stealth, 0, { type: 'gear', rewardId: gear.id }))
stealth.match.seats[0]!.morality = -1
assert.ok(sfCityAdvance(stealth))
assert.equal(stealth.match.seats[0]!.accessOverride, false)
assert.equal(stealth.powers[0]!.face, 'villain')

const world = sfNewCityGame(88, ['magic-social', 'psychic-social'])
for (const player of world.match.seats) player.form = 3
assert.ok(sfCityCommand(world, 0, { type: 'seal', allocations: [] }))
assert.ok(sfCityCommand(world, 1, { type: 'seal', allocations: [] }))
assert.ok(sfCityResolve(world))
world.match.threats.research = { count: 5, warned: false, destroyed: true }
const reality = { type: 'power', power: 'reality', target: 'research' } as const
assert.ok(sfCityCommand(world, 0, reality))
assert.equal(world.match.threats.research.count, 0)
assert.equal(world.match.threats.research.destroyed, false)
assert.equal(sfCityCommand(world, 0, reality), false)
const crew = world.match.cast.deck.shift()!
world.match.cast.reserved.push(crew)
world.villain.overlays.patrol = {
  lane: 'patrol',
  npc: crew,
  form: 2,
  title: 'Crew',
  art: null,
  destroyed: false,
}
world.match.threats.patrol = { count: 3, warned: false, destroyed: false }
world.match.threats.training = { count: 1, warned: false, destroyed: false }
const redirect = {
  type: 'power',
  power: 'mind-control',
  source: 'patrol',
  target: 'training',
} as const
assert.ok(sfCityCommand(world, 1, redirect))
assert.equal(world.match.threats.patrol.count, 0)
assert.equal(world.match.threats.training.count, 4)
assert.equal(world.villain.overlays.training?.npc, crew)
assert.equal(world.villain.overlays.patrol, undefined)
assert.equal(sfCityCommand(world, 1, redirect), false)
assert.ok(sfCityAdvance(world))
assert.ok(world.match.cast.reserved.includes(crew))
assert.ok(!world.match.cast.deck.includes(crew))

// Find a genuine dealt identity, journal the activation, then reconstruct.
let seed = 1
while (
  !sfHandCandidates(sfStarterDeal(seed, 2)[0]!).includes('magic-fire') &&
  seed < 1000
)
  seed += 1
assert.ok(seed < 1000)
const save = sfNewCitySave(seed, 2, 1)
save.picks.push('magic-fire')
const game = sfCityFromPicks(save)!
const event: SfCityEvent = {
  type: 'command',
  seat: 0,
  command: { type: 'power', power: 'salamander' },
}
assert.ok(sfApplyCityEvent(game, event))
save.events.push(event)
assert.deepEqual(sfParseCitySave(JSON.stringify(save))?.game, game)
assert.equal(
  sfParseCitySave(JSON.stringify({ ...save, events: [event, event] })),
  null,
)
const dark = sfNewCityGame(42, ['magic-social', 'magic-fire'])
dark.match.seats[0]!.form = 3
dark.powers[0]!.face = 'villain'
dark.powers[1]!.face = 'villain'
const armor = dark.match.seats[1]!.armor
assert.ok(sfCityCommand(dark, 1, { type: 'power', power: 'salamander' }))
assert.equal(dark.match.seats[1]!.armor, armor - 1)
assert.equal(dark.match.seats[1]!.credits, 3)
assert.ok(sfCityCommand(dark, 0, { type: 'seal', allocations: [] }))
assert.ok(sfCityCommand(dark, 1, { type: 'seal', allocations: [] }))
assert.ok(sfCityResolve(dark))
dark.match.threats.research = { count: 5, warned: false, destroyed: true }
assert.ok(sfCityCommand(dark, 0, { type: 'power-pass' }))
assert.equal(sfCityCommand(dark, 0, reality), false)
assert.ok(sfCityAdvance(dark))
assert.equal(dark.powers[0]!.face, 'villain') // Neutral retains its last face.
dark.match.seats[0]!.form = 3
assert.ok(sfCityCommand(dark, 0, { type: 'seal', allocations: [] }))
assert.ok(sfCityCommand(dark, 1, { type: 'seal', allocations: [] }))
assert.ok(sfCityResolve(dark))
dark.match.threats.research = { count: 5, warned: false, destroyed: true }
assert.ok(sfCityCommand(dark, 0, reality))
assert.equal(dark.match.threats.research.count, 2)
assert.equal(dark.match.seats[0]!.armor, 2)
dark.match.seats[0]!.morality = 1
assert.ok(sfCityAdvance(dark))
assert.equal(dark.powers[0]!.face, 'hero')
assert.ok(dark.powers[0]!.used.reality) // Changing face never refreshes a capstone.

console.log('Superfamous live signature powers: OK')

assert.equal(SF_BOARD_POWERS.length, 18)
for (const power of SF_BOARD_POWERS) {
  for (const face of ['hero', 'villain'] as const) {
    const game = sfNewCityGame(82, [power.identity, 'alien-fire'])
    const match = game.match
    const player = match.seats[0]!
    player.form = 3
    player.credits = 5
    player.armor = 5
    game.powers[0]!.face = face
    const effect = power[face]
    const action = { type: 'power', power: power.id } as const
    assert.equal(sfCityCommand(game, 0, action), false)
    assert.ok(sfCityCommand(game, 0, { type: 'seal', allocations: [] }))
    assert.ok(sfCityCommand(game, 1, { type: 'seal', allocations: [] }))
    assert.ok(sfCityResolve(game))
    match.threats.patrol = { count: 4, warned: false, destroyed: false }
    match.threats.research = { count: 5, warned: false, destroyed: true }
    game.villain.pressure = 4
    if (effect.kind === 'recover') {
      match.bids[0] = [{ id: 'patrol', tokens: 1, armor: 1 }]
      match.outcomes = match.outcomes.map((lane) =>
        lane.id === 'patrol'
          ? { ...lane, contested: true, winners: [1] }
          : lane,
      )
    }
    if (effect.kind === 'extra-token') {
      match.nextRoundBonus = 1
      assert.ok(
        !sfCityView(game, 0).powerOptions.some(
          (entry) => entry.command.power === power.id,
        ),
      )
      match.nextRoundBonus = 0
    }
    const choices = sfCityView(game, 0).powerOptions.filter(
      (entry) => entry.command.power === power.id,
    )
    const option =
      choices.find(
        (entry) =>
          entry.command.target ===
          (effect.kind === 'restore'
            ? 'research'
            : effect.kind === 'clear' || effect.kind === 'raise'
              ? 'patrol'
              : undefined),
      ) ?? choices[0]!
    assert.ok(option, power.id + ':' + face)
    assert.equal(sfCityView(game, null).powerOptions.length, 0)
    assert.equal(sfCityCommand(game, 1, option.command), false)
    const resource = player[effect.cost]
    player[effect.cost] = 0
    assert.equal(sfCityCommand(game, 0, option.command), false)
    player[effect.cost] = resource
    const outcomes = JSON.stringify(match.outcomes)
    const enemyArmor = match.seats[1]!.armor
    const beforeRenown = player.renown
    const armorBefore = player.armor
    assert.ok(sfCityCommand(game, 0, option.command), power.id + ':' + face)
    assert.equal(player.renown, beforeRenown + effect.renown)
    assert.equal(JSON.stringify(match.outcomes), outcomes)
    assert.equal(sfCityCommand(game, 0, option.command), false)
    switch (effect.kind) {
      case 'extra-token':
        assert.equal(match.nextRoundBonus, 1)
        assert.equal(sfCityView(game, null).nextRoundBonus, 1)
        assert.equal(sfDraftTokens(match), 3)
        assert.ok(sfCityAdvance(game))
        assert.equal(sfDraftTokens(match), 4)
        assert.equal(match.nextRoundBonus, 0)
        break
      case 'pressure-down':
        assert.equal(game.villain.pressure, 4 - effect.amount)
        break
      case 'pressure-up':
        assert.equal(game.villain.pressure, 4 + effect.amount)
        break
      case 'clear':
        assert.equal(match.threats.patrol.count, 4 - effect.amount)
        break
      case 'clear-all':
        assert.equal(match.threats.patrol.count, 3)
        assert.equal(match.threats.research.destroyed, true)
        break
      case 'raise':
        assert.equal(match.threats.patrol.count, 5)
        assert.equal(match.threats.patrol.warned, true)
        break
      case 'restore':
        assert.deepEqual(match.threats.research, {
          count: effect.amount,
          warned: false,
          destroyed: false,
        })
        break
      case 'armor-all':
        assert.equal(match.seats[1]!.armor, enemyArmor + effect.amount)
        break
      case 'recover':
        assert.equal(player.armor, armorBefore + effect.amount)
        break
      case 'training':
        assert.equal(
          Object.values(match.upgrades[0]!).reduce((sum, n) => sum + n, 0),
          1,
        )
        break
    }
  }
}
console.log('Superfamous board-changing capstones: OK')
