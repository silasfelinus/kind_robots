// The last open rules notes from Silas's card review #1388-#1417 (2026-12-01
// PT, admin card review portal; slime-city/t-089), checked through the real
// Clash engine: #1391 Glitter Riot Choir, #1396 Blood Karaoke Microphone,
// #1398 Emergency Overtime, #1402 Greasepaint Fuse Mime.
import assert from 'node:assert/strict'
import { cardById, type Side, type TeamId } from '../slimeCity/prototypes'
import {
  clashCardText,
  clashVolatileBurst,
  createClash,
  playClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import { clashEvolutionStage } from '../slimeCity/clashEvolutions'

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

// #1391 Glitter Riot Choir: "Swarm minions should be stronger. Create a 1/1
// 3/3 two 5/5's."
{
  const echo: Record<number, string> = { 1: '1/1', 2: '3/3' }
  for (const lv of [1, 2] as const) {
    assert.match(text('s1-riot-choir', lv), new RegExp(echo[lv]! + ' SWARM'))
    const next = cast(board([]), 's1-riot-choir', 2, lv)
    const minions = next.units.filter(
      (u) => u.side === 'player' && u.lane !== 2,
    )
    assert.equal(minions.length, 1, 'Choir L' + lv + ' brings one singer')
    const [a, h] = echo[lv]!.split('/').map(Number)
    assert.equal(minions[0]!.attack, a, 'Choir L' + lv + ' singer power')
    assert.equal(minions[0]!.maxHp, h, 'Choir L' + lv + ' singer life')
    assert.ok(minions[0]!.keywords.includes('swarm'))
  }
  const singers = clashEvolutionStage('s1-riot-choir', 3, 1)
  assert.ok(singers, 'Choir L3 keeps its Backup Singers choice')
  const summon = singers!.abilities
    .flatMap((ab) => ab.do)
    .find((a) => a.do === 'summon')
  assert.deepEqual(
    summon && summon.do === 'summon'
      ? [summon.where, summon.attack, summon.hp]
      : null,
    ['neighbors', 5, 5],
    'Choir L3 Backup Singers are two 5/5s',
  )
}

// #1396 Blood Karaoke Microphone: charm reach of 5 life at every level.
for (const lv of levels)
  assert.match(text('s1-blood-mic', lv), /life 5 or less/)

// #1398 Emergency Overtime: Ironjaw's boost plates its worker at every
// level, unlike the catgirl and bloodfairy power-ups.
for (const lv of levels) {
  assert.match(text('s1-hydraulic-shift', lv), /shield|armor/)
  assert.doesNotMatch(text('s1-nine-lives', lv), /shield|armor/)
  assert.doesNotMatch(text('s1-stage-dive', lv), /shield|armor/)
  const s = board([fighter('player', 2, 1, { cardId: 'welder' })])
  const next = cast(s, 's1-hydraulic-shift', 2, lv)
  const worker = next.units.find((u) => u.uid === 1)!
  assert.ok(
    worker.armor + (worker.guard ?? 0) > 0,
    'Overtime L' + lv + ' plates the worker',
  )
}

// #1402 Greasepaint Fuse Mime: at level three the burst hits every rival.
{
  const mime = cardById('s1-mime-fuse')
  assert.match(text('s1-mime-fuse', 3), /to every rival when it dies/)
  assert.doesNotMatch(text('s1-mime-fuse', 2), /every rival/)
  for (const lv of [2, 3] as const) {
    const burst = clashVolatileBurst(mime, lv)
    const s = board([
      fighter('player', 2, 1, {
        cardId: 's1-mime-fuse',
        keywords: ['volatile'],
        level: lv,
        hp: 1,
        maxHp: 1,
        attack: 0,
      }),
      fighter('enemy', 2, 10, { attack: 5 }),
      fighter('enemy', 0, 11),
      fighter('enemy', 4, 12),
    ])
    s.active = 'enemy'
    s.phase = 'attack'
    s.cursor = 2
    const next = strikeClash(s, 'enemy')
    assert.ok(!next.units.some((u) => u.uid === 1), 'the mime falls')
    const lost = (uid: number) =>
      30 - (next.units.find((u) => u.uid === uid)?.hp ?? 0)
    assert.equal(lost(10), burst, 'the foe across takes the burst')
    const far = lv === 3 ? burst : 0
    assert.equal(lost(11), far, 'L' + lv + ' far rival in alley 1')
    assert.equal(lost(12), far, 'L' + lv + ' far rival in alley 5')
  }
}

console.log('slime-city card review #1388-#1417 rules (three): ok')
