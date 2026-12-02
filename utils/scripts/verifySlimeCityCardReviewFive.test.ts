// More of Silas's card-review rules notes from #1388-#1417 (2026-12-01 PT,
// admin card review portal; slime-city/t-089), checked through the real
// Clash engine: #1405 Mystery Glitter Bomb, #1409 Floodlight Sweep, #1411
// Blue-Ink Deadfall.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  FLOODLIGHT_LIFE,
  clashBalance,
  clashBossCap,
  clashCardBadge,
  clashCardText,
  createClash,
  endClashTurn,
  glitterBombFloor,
  playClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'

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
  const s = createClash('bloodfairies', 'riot', seed)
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
function endEnemyTurn(input: ClashState): ClashState {
  const s = structuredClone(input)
  s.active = 'enemy'
  s.phase = 'attack'
  for (const u of s.units) if (u.side === 'enemy') u.attacked = true
  const next = endClashTurn(s, 'enemy')
  assert.notEqual(next, s, 'the enemy turn ends')
  return next
}

// #1405 Mystery Glitter Bomb: much higher damage; 50% to scatter to another
// rival alley, repeating at 50%, up to all five.
{
  const bomb = cardById('s1-chaos-firecracker')
  let chained = 0
  let longest = 0
  for (const lv of levels) {
    const power = clashBalance(bomb, lv).power
    const floor = glitterBombFloor(power)
    assert.ok(floor >= 3, 'Glitter Bomb L' + lv + ' floor is much higher')
    assert.match(text('s1-chaos-firecracker', lv), /scatters/)
    assert.equal(
      clashCardBadge(bomb, lv),
      floor + '–' + power + ' DMG ⤳',
      'Glitter Bomb badge L' + lv,
    )
    for (let seed = 1; seed <= 60; seed++) {
      const s = board(
        [
          fighter('player', 0, 1),
          fighter('player', 1, 2),
          fighter('enemy', 0, 10),
          fighter('enemy', 1, 11),
          fighter('enemy', 2, 12),
          fighter('enemy', 3, 13),
          fighter('enemy', 4, 14),
        ],
        seed,
      )
      const next = cast(s, 's1-chaos-firecracker', 2, lv)
      const lost = (uid: number) => 30 - unit(next, uid).hp
      // The aimed foe always takes a roll inside the printed range (the
      // level-three 33% splash may add 2 on top).
      const extra = lv === 3 ? 2 : 0
      assert.ok(lost(12) >= floor && lost(12) <= power + extra, 'aimed hit')
      const scattered = [10, 11, 13, 14].filter((uid) => lost(uid) >= floor)
      for (const uid of [10, 11, 13, 14])
        assert.ok(lost(uid) <= power + extra, 'scatter stays in range')
      if (scattered.length) chained++
      longest = Math.max(longest, scattered.length)
      for (const uid of [1, 2])
        assert.equal(unit(next, uid).hp, 30, 'the bomb never scatters home')
    }
  }
  assert.ok(chained > 60 && chained < 120, 'about half the casts scatter')
  assert.ok(longest >= 2, 'a scatter can repeat')
}

// #1409 Floodlight Sweep: "deactivate all traps, gain x life".
for (const lv of levels) {
  const s = board([fighter('player', 2, 1)])
  s.traps = [
    { side: 'enemy', lane: 0, cardId: 'tripwire', level: 1 },
    { side: 'enemy', lane: 4, cardId: 'tripwire', level: 2 },
    { side: 'player', lane: 3, cardId: 'tripwire', level: 1 },
  ]
  s.boss.player = clashBossCap(s, 'player') - 10
  const before = s.boss.player
  const next = cast(s, 's1-floodlight-sweep', 2, lv)
  assert.deepEqual(
    next.traps.map((t) => t.side),
    ['player'],
    'Floodlight L' + lv + ' clears every rival trap and keeps your own',
  )
  assert.equal(
    next.boss.player,
    before + FLOODLIGHT_LIFE[lv - 1]!,
    'Floodlight L' + lv + ' restores boss life',
  )
  assert.match(text('s1-floodlight-sweep', lv), /every rival trap/)
}

// #1411 Blue-Ink Deadfall: level three's snare skips two strikes.
for (const lv of levels) {
  const s = board([
    fighter('player', 2, 1, {
      cardId: 's1-blue-ink-deadfall',
      keywords: ['snare'],
      level: lv,
    }),
    fighter('enemy', 2, 2),
  ])
  s.phase = 'attack'
  s.cursor = 0
  let next = strikeClash(s, 'player')
  assert.ok(unit(next, 2).rooted, 'Deadfall L' + lv + ' snares')
  next = endEnemyTurn(next)
  assert.equal(
    unit(next, 2).rooted,
    lv === 3,
    'Deadfall L' + lv + (lv === 3 ? ' holds a second strike' : ' wears off'),
  )
  next = endEnemyTurn(next)
  assert.equal(unit(next, 2).rooted, false, 'the long snare ends after two')
}
assert.match(text('s1-blue-ink-deadfall', 3), /Snare stuns for two strikes/)

console.log('slime-city card review #1388-#1417 rules (two): ok')
