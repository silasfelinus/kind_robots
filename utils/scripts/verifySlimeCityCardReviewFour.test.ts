// Silas's card-review rules notes from #1388-#1417 (2026-12-01 PT, admin card
// review portal; slime-city/t-089), checked through the real Clash engine:
// #1401 Collective Bargaining Plate, #1403 adjacent foes, #1410 Wiretap
// Restraining Order, #1414 Call of the Tithe, #1415 Vow of Silence.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  clashCardText,
  clashPower,
  createClash,
  endClashTurn,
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
const unit = (s: ClashState, uid: number) => s.units.find((u) => u.uid === uid)!
/** The stunned (enemy) crew finishes its turn with every strike spent. */
function endEnemyTurn(input: ClashState): ClashState {
  const s = structuredClone(input)
  s.active = 'enemy'
  s.phase = 'attack'
  for (const u of s.units) if (u.side === 'enemy') u.attacked = true
  const next = endClashTurn(s, 'enemy')
  assert.notEqual(next, s, 'the enemy turn ends')
  return next
}

// #1410 Wiretap Restraining Order: "Draw 1 should be at all levels."
for (const lv of levels) {
  assert.match(text('s1-wiretap-order', lv), /draw 1/, 'Wiretap L' + lv)
  const s = board([fighter('player', 2, 1), fighter('enemy', 2, 2)])
  const before = s.hands.player.length + 1
  const next = cast(s, 's1-wiretap-order', 2, lv)
  assert.equal(next.hands.player.length, before, 'Wiretap L' + lv + ' draws')
  assert.ok(unit(next, 2).rooted, 'Wiretap L' + lv + ' still stuns')
}

// #1415 Vow of Silence: "Stun should be permanent." It outlasts the
// stunned crew's turn end; a cleanse still lifts it.
for (const lv of levels) {
  assert.match(text('s1-buy-silence', lv), /for good/)
  let s = cast(
    board([fighter('player', 2, 1), fighter('enemy', 2, 2)]),
    's1-buy-silence',
    2,
    lv,
  )
  assert.ok(unit(s, 2).rooted && unit(s, 2).silenced, 'Vow L' + lv + ' stuns')
  s = endEnemyTurn(s)
  assert.ok(unit(s, 2).rooted, 'Vow L' + lv + ' stun survives the turn end')
}
{
  // An ordinary stun still wears off at the stunned crew's turn end.
  let s = cast(
    board([fighter('player', 2, 1), fighter('enemy', 2, 2)]),
    's1-wiretap-order',
    2,
    1,
  )
  s = endEnemyTurn(s)
  assert.equal(unit(s, 2).rooted, false, 'ordinary stun wears off')
}

// #1414 Call of the Tithe: L2 stuns every alley, your own included; L3
// stuns every rival alley; no damage to your side.
{
  const units = () => [
    fighter('player', 1, 1),
    fighter('player', 4, 2),
    fighter('enemy', 2, 3),
    fighter('enemy', 4, 4),
    fighter('enemy', 5, 5),
  ]
  const two = cast(board(units()), 's1-margin-call', 2, 2)
  for (const uid of [1, 2, 3, 4, 5])
    assert.ok(unit(two, uid).rooted, 'Tithe L2 stuns fighter ' + uid)
  const three = cast(board(units()), 's1-margin-call', 2, 3)
  for (const uid of [3, 4, 5])
    assert.ok(unit(three, uid).rooted, 'Tithe L3 stuns rival ' + uid)
  for (const uid of [1, 2]) {
    assert.equal(unit(three, uid).rooted, false, 'Tithe L3 spares ally')
    assert.equal(unit(three, uid).hp, 30, 'Tithe L3 never hurts ally')
    assert.equal(unit(two, uid).hp, 30, 'Tithe L2 never hurts ally')
  }
  assert.match(text('s1-margin-call', 2), /stun all foes, stun all allies/)
  assert.match(text('s1-margin-call', 3), /stun all foes\./)
}

// #1401 Collective Bargaining Plate: level three gives all allies +1 power.
{
  const plate = fighter('player', 1, 1, {
    cardId: 's1-union-plate',
    level: 3,
  })
  const far = fighter('player', 5, 2)
  const s = board([plate, far])
  assert.equal(clashPower(s, far), 3 + 1, 'plate L3 lifts a distant ally')
  const two = board([{ ...plate, level: 2 }, { ...far }])
  assert.equal(clashPower(two, two.units[1]!), 3, 'plate L2 stays adjacent')
  assert.match(text('s1-union-plate', 3), /Other allies \+1 power/)
}

// #1403 "What are adjacent foes? Facing or those next to them as well?"
{
  const entry = GLOSSARY.find((g) => g.term === 'Adjacent')!
  assert.ok(entry.aliases.includes('adjacent foes'))
  assert.match(entry.definition, /not the foe directly across/)
}

console.log('slime-city card review #1388-#1417 rules: ok')
