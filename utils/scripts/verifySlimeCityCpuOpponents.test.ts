// CPU OPPONENTS (Silas, 2026-12-07 PT: "We should be able to choose the deck
// we fight against ... some optional vs decks to fight against. Non playable,
// but should pull from the pool of available cards, with some sort of smart
// sorting percentage range of 2play/1play, fighters versus gear."). Every
// catalog deck is legal and inside its archetype's bands, a reward match
// against one replays on the server exactly, and an unfinished match against
// one survives a reload.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  allianceStarter,
  soloProblems,
  soloStarter,
} from '../slimeCity/alliance'
import {
  applyClashCommand,
  chooseClashCpu,
  CLASH_DECK_SIZE,
  clashDeck,
  replayClash,
} from '../slimeCity/clash'
import {
  clashRewardSetupProblem,
  clashRewardStart,
  replayClashTranscript,
  type ClashRewardSetup,
} from '../slimeCity/clashRewards'
import {
  CPU_ARCHETYPES,
  cpuDeckShape,
  cpuFoeOptions,
  cpuOpponent,
  cpuOpponents,
  streetDeck,
} from '../slimeCity/cpuOpponents'
import { rarityOf } from '../slimeCity/progression'
import { CARDS, TEAMS } from '../slimeCity/prototypes'
import { validVsBout, type VsBoutSave } from '../slimeCity/vsBoutSave'

const card = (id: string) => CARDS.find((entry) => entry.id === id)!

// The catalog: each crew's starter and four street decks, all legal.
{
  const catalog = cpuOpponents()
  assert.equal(catalog.length, TEAMS.length * (1 + CPU_ARCHETYPES.length))
  assert.equal(new Set(catalog.map((foe) => foe.id)).size, catalog.length)
  for (const team of TEAMS) {
    const starter = cpuOpponent('starter:' + team.id)!
    assert.deepEqual(starter.cards, clashDeck(team.id), team.id + ' starter')
  }
  for (const foe of catalog) {
    assert.deepEqual(soloProblems(foe.team, foe.cards), [], foe.id + ' legal')
    assert.equal(foe.ally, null)
    if (foe.kind !== 'street') continue
    const archetype = CPU_ARCHETYPES.find((a) => a.id === foe.archetype)!
    const shape = cpuDeckShape(foe.cards)
    assert.equal(shape.size, CLASH_DECK_SIZE)
    const within = (share: number, [low, high]: readonly [number, number]) =>
      share >= low - 1e-9 && share <= high + 1e-9
    assert.ok(
      within(shape.fighters / shape.size, archetype.fighters),
      foe.id + ' fighters ' + shape.fighters,
    )
    assert.ok(
      within(shape.twoPlay / shape.size, archetype.twoPlay),
      foe.id + ' two-play ' + shape.twoPlay,
    )
    const hired = foe.cards.filter((id) => card(id).team === 'mercenary')
    assert.ok(hired.length <= archetype.mercenaries, foe.id + ' mercenaries')
    const mythics = foe.cards.filter((id) => rarityOf(card(id)) === 'mythic')
    assert.ok(mythics.length <= 1, foe.id + ' mythics')
    assert.deepEqual(
      streetDeck(foe.team, archetype),
      foe.cards,
      foe.id + ' is a pure function (the server rebuilds it)',
    )
  }
  // The archetypes read differently: swarm is cheapest, heavies heaviest,
  // schemers bring the most spells, traps and gear.
  const mean = (arch: string, key: 'fighters' | 'twoPlay') => {
    const decks = catalog.filter((foe) => foe.archetype === arch)
    return (
      decks.reduce((sum, foe) => sum + cpuDeckShape(foe.cards)[key], 0) /
      decks.length
    )
  }
  assert.ok(mean('swarm', 'twoPlay') < mean('brawlers', 'twoPlay'))
  assert.ok(mean('heavies', 'twoPlay') > mean('brawlers', 'twoPlay'))
  assert.ok(mean('schemers', 'fighters') < mean('brawlers', 'fighters'))
  assert.equal(cpuOpponent('street:nobody:swarm'), null)
  assert.equal(cpuOpponent(42), null)
}

// Reward setups may name a catalog deck, never a story bout's rival or a
// saved deck (those are practice only).
{
  const team = TEAMS[0]!.id
  const cards = soloStarter(team)
  const foe = 'street:' + TEAMS[1]!.id + ':heavies'
  assert.equal(
    clashRewardSetupProblem(team, { format: 'solo', cards, foe }),
    '',
  )
  assert.equal(
    clashRewardSetupProblem(team, { format: 'solo', cards, foe: 'library:x' }),
    'Unknown CPU deck.',
  )
  assert.equal(
    clashRewardSetupProblem(team, {
      format: 'solo',
      cards,
      foe,
      bout: { kind: 'campaign', bosses: { player: 20, enemy: 20 } },
    }),
    'A story bout names its own rival.',
  )
}

// A reward match against a chosen deck deals that deck and replays exactly.
function playOut(start: ReturnType<typeof clashRewardStart>) {
  let live = start
  for (let n = 0; !live.victor && n < 600; n++)
    live = applyClashCommand(live, chooseClashCpu(live, live.active))
  return live
}
{
  const team = TEAMS[2]!.id
  const foe = cpuOpponent('street:' + TEAMS[4]!.id + ':swarm')!
  const setup: ClashRewardSetup = {
    format: 'solo',
    cards: soloStarter(team),
    foe: foe.id,
  }
  // The foe argument is ignored once the setup names a deck.
  const start = clashRewardStart(team, foe.team, 51207, setup)
  assert.equal(start.teams.enemy, foe.team)
  assert.deepEqual(
    [...start.decks.enemy, ...start.hands.enemy].sort(),
    [...foe.cards].sort(),
    'the CPU fields the chosen deck',
  )
  const done = playOut(start)
  assert.ok(done.victor, 'match finishes')
  const replay = replayClashTranscript(start, done.commands)
  assert.ok('state' in replay, 'server replay accepts the transcript')
  assert.equal(replay.state.victor, done.victor)
}
{
  // A two-crew deck against a starter keeps both seats' second crews.
  const general = TEAMS[0]!.id
  const deck = allianceStarter(general, TEAMS[3]!.id)
  const foe = cpuOpponent('starter:' + TEAMS[5]!.id)!
  const start = clashRewardStart(general, foe.team, 777, {
    format: 'alliance',
    deck,
    foe: foe.id,
  })
  assert.deepEqual(start.allies, { player: deck.ally, enemy: null })
  assert.equal(start.format, 'alliance')
  const done = playOut(start)
  assert.ok('state' in replayClashTranscript(start, done.commands))
}

// An unfinished match against a chosen deck survives a reload.
{
  const player = TEAMS[1]!.id
  const foe = cpuOpponent('street:' + TEAMS[0]!.id + ':schemers')!
  const cards = soloStarter(player)
  const options = cpuFoeOptions({ cards, ally: null }, foe)
  let live = clashRewardStart(player, foe.team, 4242, {
    format: 'solo',
    cards,
    foe: foe.id,
  })
  for (let n = 0; !live.victor && n < 20; n++)
    live = applyClashCommand(live, chooseClashCpu(live, live.active))
  const bout: VsBoutSave = {
    version: 1,
    account: 'guest',
    savedAt: 1_800_000_000_000,
    launch: {
      kind: 'practice',
      format: 'solo',
      player,
      enemy: foe.team,
      seed: 4242,
      cards,
      powerVersion: 2,
      foe: {
        id: foe.id,
        name: foe.name,
        team: foe.team,
        ally: foe.ally,
        cards: [...foe.cards],
      },
    },
    commands: [...live.commands],
  }
  assert.ok(validVsBout(bout), 'a save with a chosen deck is valid')
  const resumed = replayClash(player, foe.team, 4242, bout.commands, {
    ...cpuFoeOptions({ cards, ally: null }, bout.launch.foe!),
    powerVersion: 2,
  })
  assert.deepEqual(resumed.hands, live.hands)
  assert.deepEqual(resumed.units, live.units)
  assert.deepEqual(options.decks?.enemy, foe.cards)
  const wrongCrew = structuredClone(bout)
  wrongCrew.launch.foe!.team = player
  assert.equal(validVsBout(wrongCrew), false, 'foe crew must be the rival')
  const noCards = structuredClone(bout)
  noCards.launch.foe!.cards = []
  assert.equal(validVsBout(noCards), false)
}

// Contracts: the store sends the deck id, saved decks stay practice, and the
// VS screen offers the picker.
{
  const store = readFileSync('stores/slimeCity.ts', 'utf8')
  assert.match(store, /\.\.\.\(foe \? \{ foe: foe\.id \} : \{\}\)/)
  assert.match(
    store,
    /if \(foe && !cpuOpponent\(foe\.id\)\) return practice\(\)/,
  )
  assert.match(store, /writeCpuFoePreference\(id\)/)
  const vs = readFileSync('components/slime-city-vs.vue', 'utf8')
  assert.match(vs, /data-testid="slime-cpu-foe-select"/)
  assert.match(vs, /Street decks · CPU only/)
  assert.match(vs, /Your decks · practice/)
  assert.match(vs, /lab\.hydrateCpuFoe\(\)/)
  const server = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
  assert.match(server, /cpuOpponent\(stored\.foe\)\?\.team !== setup\.foeId/)
}

console.log('slime city cpu opponents ok')
