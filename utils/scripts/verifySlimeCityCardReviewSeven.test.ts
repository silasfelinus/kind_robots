// Character redesigns from Silas's card review #1388-#1427 (2026-12-01 PT,
// admin card review portal; slime-city/t-090 and t-092), played through the
// real Clash engine: Tess Tanglewhisker's chosen-alley tripwires, the
// wound-fed power of Vexa Gauge and the Parapet Ghost-Kitten, Wanda Wah-Wah's
// leeching heals, Roxy Front-Row's coin-flip strikes and round-end growth,
// Ida Splice and the Lab Escape Atlas trading a dead card for an upgrade,
// Tithemaw the dragon, the Organ Donor's growing regen and last donation,
// and Matron Gauze leveling up the discard pile.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  activateClash,
  applyClashCommand,
  canClashActivate,
  clashBalance,
  clashCardText,
  clashLevel,
  clashPower,
  clashTapLanes,
  createClash,
  endClashTurn,
  playClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import { clashStageTitle } from '../slimeCity/clashEvolutions'

const levels = [1, 2, 3] as const
const text = (id: string, lv: number) => clashCardText(cardById(id), lv)

function fighter(
  side: Side,
  lane: number,
  uid: number,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
  return {
    uid,
    side,
    lane,
    cardId: side === 'player' ? 'lynx' : 'scrapper',
    hp: 30,
    maxHp: 30,
    attack: 3,
    armor: 0,
    keywords: [],
    surge: 0,
    rooted: false,
    ambushUsed: false,
    attacked: false,
    fresh: false,
    gear: [],
    level: 1,
    ...extra,
  }
}
function board(units: ClashUnit[], seed = 11): ClashState {
  const s = createClash('catgirls', 'riot', seed)
  s.units = units
  s.traps = []
  s.nextUid = 100
  s.round = 3
  s.plays.player = 0
  return s
}
function cast(s: ClashState, id: string, lane: number, level: number) {
  s.teams.player = cardById(id).team as TeamId
  s.hands.player = [id, ...s.hands.player]
  s.levels.player[id] = level
  const next = playClash(s, 'player', id, lane)
  assert.notEqual(next, s, id + ' L' + level + ' plays in alley ' + lane)
  return next
}
function unitOf(id: string, lv: number, side: Side, lane: number, uid: number) {
  const card = cardById(id)
  const b = clashBalance(card, lv)
  return fighter(side, lane, uid, {
    cardId: id,
    level: lv,
    attack: b.attack,
    hp: b.hp,
    maxHp: b.hp,
    armor: b.armor,
    keywords: [...(card.keywords ?? [])],
  })
}

// ---- t-090 #1389 Tess Tanglewhisker (was Catnip Tripwire): a 2/4/6 trap
// each round in a chosen alley, instead of attacking or summoning echoes.
{
  const id = 's1-catnip-tripwire'
  assert.equal(cardById(id).name, 'Tess Tanglewhisker')
  for (const [i, lv] of levels.entries()) {
    const n = [2, 4, 6][i]!
    assert.match(text(id, lv), new RegExp('set a ' + n + '-damage'))
    assert.doesNotMatch(text(id, lv), /echo/)
    const s = board([
      unitOf(id, lv, 'player', 0, 1),
      fighter('enemy', 2, 10, { attack: 0, hp: 9, maxHp: 9 }),
    ])
    assert.deepEqual(clashTapLanes(s, 'player', 1), [0, 1, 2, 3, 4])
    const laid = activateClash(s, 'player', 1, 3)
    assert.notEqual(laid, s, 'L' + lv + ' taps into alley 4')
    const wire = laid.traps.find((t) => t.side === 'player')!
    assert.equal(wire.lane, 3, 'the tripwire sits in the chosen alley')
    assert.equal(wire.damage, n)
    assert.equal(laid.units.find((u) => u.uid === 1)!.attacked, true)
    assert.equal(canClashActivate(laid, 'player', 1), false, 'once a round')
    // A replay of the recorded command lays the same tripwire.
    const replayed = applyClashCommand(s, laid.commands.at(-1)!)
    assert.deepEqual(replayed.traps, laid.traps)
    // A rival striking into the empty alley springs it.
    const strike = structuredClone(laid)
    strike.units.find((u) => u.uid === 10)!.lane = 3
    strike.units.find((u) => u.uid === 10)!.attack = 4
    strike.active = 'enemy'
    strike.phase = 'attack'
    strike.cursor = 0
    const bossBefore = strike.boss.player
    const sprung = strikeClash(strike, 'enemy')
    assert.equal(sprung.boss.player, bossBefore, 'the boss is spared')
    const victim = sprung.units.find((u) => u.uid === 10)
    assert.equal(victim ? 9 - victim.hp : 9, n, 'L' + lv + ' deals ' + n)
    assert.equal(sprung.traps.length, 0)
    assert.ok(
      !sprung.discards.player.includes(id),
      'a laid tripwire never enters the discard',
    )
    // No alley left: an occupied choice is refused.
    const blocked = structuredClone(s)
    blocked.traps = [{ side: 'player', lane: 3, cardId: 'tripwire', level: 1 }]
    assert.equal(activateClash(blocked, 'player', 1, 3), blocked)
    assert.ok(!clashTapLanes(blocked, 'player', 1).includes(3))
  }
  // Without a chosen alley (the CPU), it picks an empty alley a rival will
  // strike into.
  const s = board([
    unitOf(id, 1, 'player', 0, 1),
    fighter('player', 1, 2),
    fighter('enemy', 4, 10),
  ])
  const auto = activateClash(s, 'player', 1)
  assert.equal(auto.traps[0]?.lane, 4)
  // Arrival: playing the card summons no echoes at level three.
  const arrival = cast(board([]), id, 2, 3)
  assert.equal(arrival.units.filter((u) => u.side === 'player').length, 1)
}

// ---- t-090 #1390 Vexa Gauge (was Surgical Piercers): stat boost, Bulldoze,
// and power equal to damage taken at every level.
{
  const id = 's1-surgical-piercers'
  assert.equal(cardById(id).name, 'Vexa Gauge')
  assert.ok(cardById(id).keywords?.includes('bulldoze'))
  const before = [
    [3, 4],
    [4, 7],
    [6, 13],
  ]
  for (const [i, lv] of levels.entries()) {
    const b = clashBalance(cardById(id), lv)
    assert.ok(b.attack >= before[i]![0]! && b.hp > before[i]![1]!, 'stat boost')
    assert.match(text(id, lv), /power per life lost/)
    const s = board([unitOf(id, lv, 'player', 1, 1)])
    const unit = s.units[0]!
    const fresh = clashPower(s, unit)
    unit.hp -= 3
    assert.equal(clashPower(s, unit), fresh + 3, 'L' + lv + ' +3 when hurt 3')
  }
}

// ---- t-092 #1418 Parapet Ghost-Kitten: power equal to damage taken.
{
  const id = 's2-catgirls-parapet-ghost-kitten'
  for (const lv of levels) {
    const s = board([unitOf(id, lv, 'player', 1, 1)])
    const unit = s.units[0]!
    unit.ambushUsed = true
    const fresh = clashPower(s, unit)
    unit.hp -= 4
    assert.equal(clashPower(s, unit), fresh + 4, 'kitten L' + lv)
  }
}

// ---- t-090 #1395 Wanda Wah-Wah (was Feedback Wire): a leeching healer.
{
  const id = 's1-feedback-wire'
  assert.equal(cardById(id).name, 'Wanda Wah-Wah')
  assert.ok(cardById(id).keywords?.includes('leech'))
  for (const [i, lv] of levels.entries()) {
    const wanda = unitOf(id, lv, 'player', 2, 1)
    wanda.hp -= 1
    const s = board([
      wanda,
      fighter('player', 0, 2, { hp: 10 }),
      fighter('player', 4, 3, { hp: 20 }),
      fighter('enemy', 2, 10, { attack: 0 }),
    ])
    s.active = 'player'
    s.phase = 'attack'
    s.cursor = 0
    s.units.find((u) => u.uid === 2)!.attacked = true
    s.units.find((u) => u.uid === 3)!.attacked = true
    const next = strikeClash(s, 'player')
    const healed = next.units.find((u) => u.uid === 2)!.hp - 10
    assert.equal(healed, [2, 3, 2][i], 'L' + lv + ' heals the most hurt ally')
    assert.equal(next.units.find((u) => u.uid === 1)!.hp, wanda.hp + 1)
  }
}

// ---- t-090 #1407 Roxy Front-Row (was Audience Volunteer Sash): a real
// character with large power, low life, growing each round, striking half
// her turns.
{
  const id = 's1-volunteer-vest'
  assert.equal(cardById(id).name, 'Roxy Front-Row')
  for (const lv of levels) {
    const b = clashBalance(cardById(id), lv)
    assert.ok(b.attack > b.hp, 'L' + lv + ' power over toughness')
    assert.match(text(id, lv), /Strikes on 50% of turns/)
  }
  let struck = 0
  let froze = 0
  for (let seed = 1; seed <= 40; seed++) {
    const s = board(
      [unitOf(id, 1, 'player', 2, 1), fighter('enemy', 2, 10, { attack: 0 })],
      seed,
    )
    s.active = 'player'
    s.phase = 'attack'
    s.cursor = 0
    const next = strikeClash(s, 'player')
    assert.notEqual(next, s)
    assert.equal(next.units.find((u) => u.uid === 1)!.attacked, true)
    if (next.units.find((u) => u.uid === 10)!.hp < 30) struck++
    else froze++
  }
  assert.ok(
    struck >= 10 && froze >= 10,
    struck + ' strikes, ' + froze + ' freezes',
  )
  for (const [i, lv] of levels.entries()) {
    const s = board([unitOf(id, lv, 'player', 2, 1)])
    s.active = 'enemy'
    s.phase = 'attack'
    s.cursor = 5
    const before = s.units[0]!.attack
    const next = endClashTurn(s, 'enemy')
    assert.equal(
      next.units[0]!.attack - before,
      [1, 2, 3][i],
      'L' + lv + ' grows at round end',
    )
  }
}

// ---- t-090 #1412 Ida Splice (was Needle-Wire Antenna) and t-092 #1421 Lab
// Escape Atlas: upgrade a card in hand and discard one; no discard at L3.
{
  const id = 's1-needle-wire'
  assert.equal(cardById(id).name, 'Ida Splice')
  for (const lv of levels) {
    const s = board([])
    s.hands.player = ['lynx', 'mau', 'tripwire']
    s.discards.player = []
    const next = cast(s, id, 1, lv)
    assert.equal(
      next.discards.player.length,
      lv === 3 ? 0 : 1,
      'L' + lv + ' discard',
    )
    assert.equal(next.hands.player.length, lv === 3 ? 3 : 2)
    assert.ok(
      next.hands.player.some((card) => clashLevel(next, 'player', card) === 2),
      'L' + lv + ' upgrades a hand card',
    )
  }
  const atlas = 's2-catgirls-lab-escape-atlas'
  for (const lv of levels) {
    const s = board([fighter('player', 1, 1)])
    s.hands.player = ['lynx', 'mau', 'tripwire']
    s.decks.player = ['calico', 'chimera', 'pounce']
    s.discards.player = []
    const next = cast(s, atlas, 1, lv)
    const drawn = lv === 3 ? 2 : 1
    assert.equal(next.hands.player.length, 3 + drawn - 1, 'Atlas L' + lv)
    assert.equal(
      next.discards.player.filter((card) => card !== atlas).length,
      1,
      'Atlas L' + lv + ' discards one hand card',
    )
    assert.ok(
      next.hands.player.some((card) => clashLevel(next, 'player', card) === 2),
      'Atlas L' + lv + ' upgrades a hand card',
    )
  }
}

// ---- t-090 #1416 Tithemaw (was Tithe Flagstone): a scorch-style dragon.
{
  const id = 's1-debt-garnish'
  assert.equal(cardById(id).name, 'Tithemaw')
  const shape = levels.map((lv) => {
    const b = clashBalance(cardById(id), lv)
    return [b.attack, b.hp]
  })
  assert.deepEqual(shape.slice(1), [
    [6, 6],
    [23, 16],
  ])
  const egg = board([unitOf(id, 1, 'player', 0, 1)])
  assert.equal(clashPower(egg, egg.units[0]!), 0, 'L1 never strikes')
  const s = board([
    unitOf(id, 3, 'player', 2, 1),
    fighter('enemy', 2, 10, { hp: 5, maxHp: 5, attack: 1 }),
  ])
  s.active = 'player'
  s.phase = 'attack'
  s.cursor = 0
  const next = strikeClash(s, 'player')
  assert.ok(!next.units.some((u) => u.uid === 10))
  assert.equal(next.units.find((u) => u.uid === 1)!.attack, 26, 'kill +3')
  assert.equal(clashStageTitle(id, 3), 'Tithemaw Unbound')
}

// ---- t-090 #1417 Backstreet Organ Donor: regen 1/2/3; L3 last breath
// fully heals the most hurt ally and gives it +2 power.
{
  const id = 's2-catgirls-backstreet-organ-donor'
  for (const [i, lv] of levels.entries()) {
    assert.match(text(id, lv), new RegExp('Regen ' + (i + 1)))
    const donor = unitOf(id, lv, 'player', 2, 1)
    donor.hp = 1
    const s = board([donor])
    s.active = 'enemy'
    s.phase = 'attack'
    s.cursor = 5
    const next = endClashTurn(s, 'enemy')
    assert.equal(next.units[0]!.hp, 1 + i + 1, 'L' + lv + ' regen')
  }
  const s = board([
    { ...unitOf(id, 3, 'player', 2, 1), hp: 1 },
    fighter('player', 0, 2, { hp: 4, attack: 3 }),
    fighter('enemy', 2, 10, { attack: 9 }),
  ])
  s.active = 'enemy'
  s.phase = 'attack'
  s.cursor = 0
  const next = strikeClash(s, 'enemy')
  assert.ok(!next.units.some((u) => u.uid === 1), 'the donor falls')
  const friend = next.units.find((u) => u.uid === 2)!
  assert.equal(friend.hp, friend.maxHp, 'fully healed')
  assert.equal(friend.attack, 5, '+2 power')
}

// ---- t-092 #1420 Matron Gauze (was Sterile Alley Wire): levels up cards in
// the discard pile when played; they stay in the pile.
{
  const id = 's2-catgirls-sterile-alley-wire'
  assert.equal(cardById(id).name, 'Matron Gauze')
  for (const [i, lv] of levels.entries()) {
    const s = board([])
    s.discards.player = ['lynx', 'mau', 'calico', 'chimera']
    const next = cast(s, id, 1, lv)
    const raised = next.discards.player.filter(
      (card) => clashLevel(next, 'player', card) === 2,
    )
    assert.equal(raised.length, i + 1, 'L' + lv + ' levels up ' + (i + 1))
    assert.equal(next.discards.player.length, 4, 'the cards stay discarded')
  }
}

console.log('slime-city card review redesigns (t-090, t-092): ok')
