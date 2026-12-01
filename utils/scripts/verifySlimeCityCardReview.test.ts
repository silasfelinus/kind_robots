// Silas's card-by-card review notes (2026-12-01 PT, admin card review portal,
// Todos #1337-#1357). Each card is checked through the real Clash engine:
// the numbers he named and the rules he asked for.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  activateClash,
  clashBalance,
  clashCardText,
  clashPower,
  createClash,
  endClashTurn,
  playClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import { CLASH_EVOLUTIONS } from '../slimeCity/clashEvolutions'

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
    hp: 20,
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
function board(units: ClashUnit[]): ClashState {
  const s = createClash('catgirls', 'riot', 11)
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
const at = (s: ClashState, uid: number) => s.units.find((u) => u.uid === uid)!
const stats = (id: string, level: number) => {
  const b = clashBalance(cardById(id), level)
  return [b.attack, b.hp]
}
const power = (id: string) =>
  [1, 2, 3].map((l) => clashBalance(cardById(id), l).power)

// --- numbers straight from the notes
assert.deepEqual(stats('shredders', 1), [3, 4], 'Patent Shredder starts 3/4')
assert.deepEqual(stats('shredders', 2), [5, 6], 'Patent Shredder L2 is 5/6')
assert.deepEqual(stats('spurs', 3), [7, 14], 'Titania ends at 7/14')
assert.deepEqual(stats('bulldozer', 3), [15, 12], 'Bulldozard L3 is 15/12')
assert.deepEqual(
  [1, 2, 3].map((l) => clashBalance(cardById('welder'), l).armor),
  [1, 2, 3],
  'Spark Welder gains armor at both high levels',
)
assert.deepEqual(power('mosh'), [3, 5, 8], 'Moshpit Massacre 3/5/8')
assert.equal(power('feedback')[2], 25, 'Amp-Stack Feedback L3 hits for 25')
for (const id of [
  'pounce',
  'laser',
  'overclock',
  'ducttape',
  'slap',
  'feedback',
]) {
  const p = power(id)
  assert.ok(p[0]! < p[1]! && p[1]! < p[2]!, id + ' rises every level')
}
assert.deepEqual(
  [1, 2, 3].map((l) => clashBalance(cardById('wreckingfist'), l).bonus),
  [3, 4, 6],
)

// --- reworked cards are fighters with new names
for (const [id, name] of [
  ['spurs', 'Titania Razorspur'],
  ['choker', 'Vesper Choke'],
  ['pinprick', 'Safety-Pin Sniper'],
  ['ninthlife', 'Ninth Life Collar Rep'],
] as const) {
  assert.equal(cardById(id).kind, 'creature', id + ' is a fighter')
  assert.equal(cardById(id).name, name)
}
// Every text Silas asked about now says who it hits.
for (const [id, level] of [
  ['pogo', 3],
  ['firebrand', 3],
] as const)
  assert.match(clashCardText(cardById(id), level), /foe across \+ sides/)
assert.doesNotMatch(clashCardText(cardById('rat'), 2), /Riot Rat|max \+3/)

// --- Moshpit Massacre: full damage to the target and one neighbor, then both
{
  const s = board([
    fighter('enemy', 1, 1),
    fighter('enemy', 2, 2),
    fighter('enemy', 3, 3),
  ])
  const one = cast(structuredClone(s), 'mosh', 2, 1)
  const hurt = [1, 2, 3].map((uid) => 20 - at(one, uid).hp)
  assert.equal(hurt[1], 3)
  assert.equal(hurt.filter((n) => n === 3).length, 2, 'L1 hits two lanes for 3')
  const three = cast(structuredClone(s), 'mosh', 2, 3)
  assert.deepEqual(
    [1, 2, 3].map((uid) => 20 - at(three, uid).hp),
    [8, 8, 8],
  )
}

// --- Amp-Stack Feedback L3: 25 to the target, 3 to every other rival
{
  const s = board([
    fighter('enemy', 0, 1),
    fighter('enemy', 2, 2, { hp: 30 }),
    fighter('enemy', 4, 3),
  ])
  const next = cast(s, 'feedback', 2, 3)
  assert.equal(at(next, 2).hp, 5)
  assert.equal(at(next, 1).hp, 17)
  assert.equal(at(next, 3).hp, 17)
}

// --- Catnip Overdrive: a fresh fighter can strike now; no double strike
{
  const s = board([
    fighter('player', 2, 1, { fresh: true }),
    fighter('player', 3, 2, { fresh: true }),
  ])
  const next = cast(s, 'pounce', 2, 2)
  assert.equal(at(next, 1).fresh, false, 'the target is ready to strike')
  assert.equal(at(next, 2).fresh, false, 'the neighbor is ready too')
  assert.equal(at(next, 2).surge, 2, 'L2 neighbor +2 this round')
}

// --- Reknit Serum: one, then two, then three fighters
{
  const units = [1, 2, 3].map((lane) =>
    fighter('player', lane, lane, { hp: 1, maxHp: 30 }),
  )
  const two = cast(board(structuredClone(units)), 'reknit', 2, 2)
  assert.equal(
    [1, 2, 3].filter((uid) => at(two, uid).hp > 1).length,
    2,
    'L2 heals two',
  )
  const three = cast(board(structuredClone(units)), 'reknit', 2, 3)
  assert.equal([1, 2, 3].filter((uid) => at(three, uid).hp === 9).length, 3)
}

// --- Bloodsprite: swarm grows with level
{
  const s = board([fighter('player', 1, 1)])
  const sprites = [1, 2, 3].map((level) => {
    const next = structuredClone(s)
    const u = fighter('player', 2, 9, {
      cardId: 'sprite',
      keywords: ['swarm'],
      level,
      attack: 3,
    })
    next.units.push(u)
    return clashPower(next, u) - 3
  })
  assert.deepEqual(sprites, [1, 2, 3])
}

// --- Ninth Life Collar Rep: regen 2 for both neighbors at level one
{
  const s = board([
    fighter('player', 1, 1, { hp: 10 }),
    fighter('player', 3, 2, { hp: 10 }),
    fighter('player', 0, 3, { hp: 10 }),
  ])
  const next = cast(s, 'ninthlife', 2, 1)
  assert.ok(at(next, 1).keywords.includes('regen'))
  assert.ok(at(next, 2).keywords.includes('regen'))
  assert.equal(at(next, 1).regenBonus, 1, 'regen 2')
  assert.equal(at(next, 3).regenBonus, undefined, 'only neighbors at L1')
  const l3 = cast(structuredClone(s), 'ninthlife', 2, 3)
  assert.equal(at(l3, 3).regenBonus, 2, 'L3 reaches every ally: regen 3')
  assert.equal(at(l3, 3).ninthLife, 2)
  const roundEnd = structuredClone(next)
  roundEnd.active = 'enemy'
  roundEnd.phase = 'attack'
  for (const u of roundEnd.units) u.attacked = true
  const after = endClashTurn(roundEnd, 'enemy')
  assert.equal(at(after, 1).hp, 12, 'regen 2 heals 2 at round end')
}

// --- Safety-Pin Sniper: never strikes; tap shoots 1, 2 or 4
{
  for (const [level, n] of [
    [1, 1],
    [2, 2],
    [3, 4],
  ] as const) {
    const s = board([
      fighter('player', 2, 1, { cardId: 'pinprick', attack: 0, level }),
      fighter('enemy', 4, 2, { hp: 10 }),
    ])
    assert.equal(clashPower(s, at(s, 1)), 0, 'never strikes')
    const next = activateClash(s, 'player', 1)
    assert.equal(at(next, 2).hp, 10 - n, 'L' + level + ' shot deals ' + n)
  }
  const empty = board([
    fighter('player', 2, 1, { cardId: 'pinprick', attack: 0, level: 3 }),
  ])
  const boss = empty.boss.enemy
  const next = activateClash(empty, 'player', 1)
  assert.equal(next.boss.enemy, boss - 4, 'no foe: the shot hits the boss')
}

// --- Glitter Rat: any rat death, no cap, rats on the board grow too
{
  const s = board([
    fighter('player', 0, 1, {
      cardId: 'rat',
      attack: 2,
      keywords: ['volatile'],
    }),
    fighter('enemy', 2, 2, { cardId: 'merc-bribe-rat', hp: 1 }),
    fighter('enemy', 3, 3, { cardId: 'merc-bribe-rat', hp: 1 }),
    fighter('enemy', 4, 4, { cardId: 'merc-bribe-rat', hp: 1 }),
    fighter('enemy', 1, 5, { cardId: 'merc-bribe-rat', hp: 1 }),
  ])
  const next = cast(s, 'mosh', 3, 3)
  const fallen = 4 - next.units.filter((u) => u.side === 'enemy').length
  assert.ok(fallen >= 3, 'the pit drops at least three rats')
  assert.equal(at(next, 1).attack, 2 + fallen, 'no +3 cap, and she grows now')
}

// --- Jackhammer Kaboom: feeds at level one; level three hits everyone for 5
{
  const s = board([
    fighter('player', 1, 1, { cardId: 'kaboom', attack: 4, level: 1 }),
    fighter('player', 3, 2, { cardId: 'rat', keywords: ['volatile'], hp: 0 }),
    fighter('enemy', 2, 3),
  ])
  // Any play runs the casualty pass: the fallen Volatile rat feeds her.
  const fed = cast(s, 'laser', 2, 1)
  assert.equal(at(fed, 1).attack, 5, 'L1 Kaboom gains +1 on a Volatile death')
  const finale = board([
    fighter('enemy', 0, 11),
    fighter('enemy', 2, 12),
    fighter('enemy', 4, 13),
  ])
  const boom = cast(finale, 'kaboom', 1, 3)
  for (const uid of [11, 12, 13]) assert.equal(at(boom, uid).hp, 15)
}

// --- Second batch remainder (Todos #1367-#1386, slime-city/t-087 pass 2)
{
  // Tripwire #1367: "Damage should be much higher."
  assert.deepEqual(
    [1, 2, 3].map((level) => clashBalance(cardById('tripwire'), level).power),
    [6, 8, 10],
  )
  // Torchlight Conga #1383: 4 to the target plus 1 to every other rival at
  // level one, rising from there.
  for (const [level, main, splash] of [
    [1, 4, 1],
    [2, 5, 2],
  ] as const) {
    const s = board([
      fighter('enemy', 0, 21),
      fighter('enemy', 2, 22),
      fighter('enemy', 4, 23),
    ])
    const next = cast(s, 'firebreak-parade', 2, level)
    assert.equal(at(next, 22).hp, 20 - main, 'Conga L' + level + ' target')
    for (const uid of [21, 23])
      assert.equal(at(next, uid).hp, 20 - splash, 'Conga L' + level + ' far')
    assert.match(
      clashCardText(cardById('firebreak-parade'), level),
      /every other rival/,
    )
  }
  // Drowned Reprieve #1386: smaller damage to the debtor's neighbors.
  {
    const s = board([
      fighter('enemy', 1, 31),
      fighter('enemy', 2, 32),
      fighter('enemy', 3, 33),
      fighter('enemy', 4, 34),
    ])
    const next = cast(s, 'debt-holiday', 2, 3)
    assert.equal(at(next, 32).rooted, true)
    for (const uid of [31, 33]) assert.equal(at(next, uid).hp, 18)
    assert.equal(at(next, 34).hp, 20, 'two alleys out is not nearby')
  }
  // Mutual Aid Serum #1379: the second choice draws two.
  assert.match(
    JSON.stringify(CLASH_EVOLUTIONS['mutual-aid']!.choice),
    /"do":"draw","n":2/,
  )
  // Pipe Seer #1384: the draw at every level and on both level-three paths.
  const seer = CLASH_EVOLUTIONS['pipe-seer']!
  for (const stage of [seer[1], seer[2], seer[3], seer.choice?.stage])
    assert.match(JSON.stringify(stage), /"do":"draw"/)
}

console.log(
  'Slime City card review notes (Todos #1337-#1357): numbers, reworked fighters, Mosh, Feedback, Overdrive, Reknit, Sprite, Collar Rep, Sniper, Glitter Rat, Kaboom; Tripwire, Conga, Reprieve, Mutual Aid, Pipe Seer PASS',
)
