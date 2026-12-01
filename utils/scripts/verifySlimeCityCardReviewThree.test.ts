// Silas's card-review notes #1418-#1427 (2026-12-01 PT, admin card review
// portal; slime-city/t-091): the numbers, draws and wording, checked through
// the real Clash engine. Redesigns and repaints are slime-city/t-092.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  CLASH_TRAIT_TEXT,
  clashBalance,
  clashCardText,
  clashPower,
  createClash,
  playClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import { CLASH_GLOSSARY as GLOSSARY } from '../slimeCity/glossary'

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
    hp: 10,
    maxHp: 20,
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
  const s = createClash('bloodfairies', 'riot', 11)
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

// #1419 Emergency Molt, #1422 Glitterglass Flood, #1426 Roadie Megaphone:
// "add a draw +1" at every level, on the card and in play.
for (const id of [
  's2-catgirls-emergency-molt',
  's2-bloodfairies-glitterglass-flood',
  's2-bloodfairies-roadie-megaphone',
])
  for (const lv of levels) {
    assert.match(text(id, lv), /draw 1/, id + ' L' + lv + ' text draws')
    const s = board([
      fighter('player', 2, 1, { hp: 5 }),
      fighter('enemy', 2, 2, { hp: 40, maxHp: 40 }),
    ])
    const before = s.hands.player.length + 1
    const next = cast(s, id, 2, lv)
    assert.equal(
      next.hands.player.length,
      before - 1 + 1,
      id + ' L' + lv + ' draws a card in play',
    )
  }

// #1422 "Damage should be higher": was 6/7/9.
levels.forEach((lv, i) =>
  assert.ok(
    clashBalance(cardById('s2-bloodfairies-glitterglass-flood'), lv).power >
      [6, 7, 9][i]!,
    'Glitterglass Flood L' + lv + ' hits harder',
  ),
)

// #1423 Afterparty First Aid heals every hurt ally, at every level.
for (const lv of levels) {
  const s = board([
    fighter('player', 1, 1, { hp: 5 }),
    fighter('player', 3, 2, { hp: 5 }),
    fighter('player', 5, 3, { hp: 5 }),
  ])
  const next = cast(s, 's2-bloodfairies-afterparty-first-aid', 1, lv)
  for (const uid of [2, 3])
    assert.ok(
      next.units.find((u) => u.uid === uid)!.hp > 5,
      'Afterparty First Aid L' + lv + ' heals hurt ally ' + uid,
    )
}

// #1425 Roadie Megaphone: "Swarm should be for each ally."
{
  const wearer = fighter('player', 3, 1, {
    keywords: ['swarm'],
    gear: ['s2-bloodfairies-roadie-megaphone'],
  })
  const plain = fighter('player', 3, 1, { keywords: ['swarm'] })
  const others = [
    fighter('player', 1, 2),
    fighter('player', 2, 3),
    fighter('player', 5, 4),
  ]
  const s = board([wearer, ...others])
  assert.equal(clashPower(s, wearer), 3 + 3, 'megaphone: +1 for each ally')
  assert.equal(clashPower(board([plain, ...others]), plain), 3 + 1)
  assert.match(text('s2-bloodfairies-roadie-megaphone', 1), /\+1 per ally/)
}

// #1427 Union Bridgebearer: higher toughness and +2 power at level three
// (it never strikes at L3, so the power rides its aura: +1 became +3).
{
  const b3 = clashBalance(cardById('s2-ironjaw-union-bridgebearer'), 3)
  assert.ok(b3.hp >= 18, 'Union Bridgebearer L3 toughness ' + b3.hp)
  assert.match(text('s2-ironjaw-union-bridgebearer', 3), /Adjacent allies \+3/)
}

// #1418 Parapet Ghost-Kitten: higher toughness at every level.
levels.forEach((lv, i) =>
  assert.ok(
    clashBalance(cardById('s2-catgirls-parapet-ghost-kitten'), lv).hp >
      [8, 15, 9][i]!,
    'Parapet Ghost-Kitten L' + lv + ' toughness',
  ),
)

// #1424 One stun phrase: Snare, the glossary and Earworm Feedback all say
// "stuns the rival it hits".
assert.equal(CLASH_TRAIT_TEXT.snare, 'Snare: stuns the rival it hits.')
assert.equal(
  GLOSSARY.find((g) => g.term === 'Snare')!.definition,
  'Stuns the rival it hits.',
)
assert.match(text('s2-bloodfairies-earworm-feedback', 1), /stuns the rival/)

console.log('slime-city card review #1418-#1427: ok')
