import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/lanternSwarm'
import type { emptyInput } from '../arcade/types'
import {
  DAWN_BONFIRE,
  WATCHES,
  ZONES,
  stageAt,
  GLOW_CHOREOGRAPHIES,
  SLOT_OF,
  slotsFor,
  type FormationStage,
  type SlotKind,
} from '../arcade/lanternSwarm/zones'
import { Glare } from '../arcade/lanternSwarm/glare'
import {
  festivalEnding,
  readLanternSave,
  stageMedals,
  WORKSHOP,
} from '../arcade/lanternSwarm/festival'
import type { GuardianWorld, GuardianHit } from '../arcade/lanternSwarm/boss'

assert.equal(WATCHES.length, 5)
assert.equal(ZONES.length, 8)
assert.equal(stageAt(24).zone, DAWN_BONFIRE)
assert.equal(stageAt(29).stage.kind, 'guardian')
assert.equal(stageAt(30).lap, 2)
assert.equal(
  GLOW_CHOREOGRAPHIES.sunrise.reduce((n, g) => n + g.count, 0),
  40,
)
for (const stage of DAWN_BONFIRE.stages.filter(
  (s): s is FormationStage => s.kind === 'formation',
)) {
  const counts = { queen: 0, escort: 0, luna: 0, moth: 0 }
  for (const group of stage.entrance)
    for (const kind of group.kinds) counts[SLOT_OF[kind]!]++
  for (const k of Object.keys(counts) as SlotKind[])
    assert.equal(counts[k], slotsFor(stage.layout, k, stage.fill).length)
}
assert.equal(festivalEnding(true, 5), 'true')
assert.equal(festivalEnding(false, 5), 'dawn')
assert.equal(festivalEnding(true, 4), 'dawn')
assert.equal(stageMedals(true, 4, 0), 7)
assert.equal(stageMedals(false, 4, 2), 2)
const boss = new Glare()
let captured = 0
const world: GuardianWorld = {
  rng: mulberry32(1),
  lanternX: 112,
  shipY: 258,
  open: true,
  diveSpeed: 2,
  dust: () => {},
  caught: () => false,
  crash: () => {},
  sound: () => {},
  spawn: () => {},
  finaleCapture: () => {
    captured++
    return true
  },
  welcome: false,
}
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 3; j++) {
    const p = boss.prism(i)
    assert.ok(boss.hit(p.x, p.y))
  }
assert.equal(boss.phase, 2)
assert.equal(boss.hit(boss.x, boss.y)?.kind, 'shrug')
for (let i = 0; i < 85; i++) boss.update(world)
assert.equal(captured, 1)
let hit: GuardianHit | null = null
for (let i = 0; i < 8; i++) hit = boss.hit(boss.x, boss.y)
assert.ok(hit?.freeAll && hit.rescueLantern)
assert.equal(boss.phase, 3)
for (let i = 0; i < 200; i++) boss.update(world)
assert.equal(boss.done, false, 'beaming is not the final answer')
for (let i = 0; i < 250 && !boss.done; i++) {
  world.lanternX = boss.x
  world.welcome = true
  boss.update(world)
}
assert.ok(boss.done)
const raw = {
  v: 1,
  watch: 4,
  branch: 0,
  score: 40000,
  lives: 2,
  tokens: 9,
  twin: false,
  gaugeBoost: true,
  gauge: 145,
  routeHint: false,
  flock: ['moth', 'luna', 'queen', 'moon'],
  perfectWatches: 4,
  dawnFlock: true,
  shots: 100,
  hits: 80,
  medals: { 'dawn-bonfire:0': 7, 'unknown:0': 7 },
  seen: ['sunrise', 'unknown'],
}
const checked = readLanternSave(raw)!
assert.equal(checked.gauge, 145)
assert.deepEqual(checked.medals, { 'dawn-bonfire:0': 7 })
assert.deepEqual(checked.seen, ['sunrise'])
assert.equal(readLanternSave({ ...raw, branch: 1 }), null)
type Probe = {
  save: unknown
  stageIndex: number
  score: number
  lives: number
  tokens: number
  gaugeBoost: boolean
  gauge: number
  buy(id: string): void
  finishFestival(): void
  credits: { ending: string } | null
  perfectWatches: number
  dawnFlock: boolean
  update(input: ReturnType<typeof emptyInput>): void
}
const game = create({
  rng: mulberry32(2),
  sound: { play: () => {} },
  demo: false,
  hiScore: 0,
  resume: raw,
}) as unknown as Probe
assert.equal(game.stageIndex, 24)
assert.equal(game.score, 40000)
game.buy('life')
assert.equal(game.lives, 3)
assert.equal(game.tokens, 7)
game.buy('gauge')
assert.equal(game.tokens, 7, 'no duplicate upgrade')
game.perfectWatches = 5
game.finishFestival()
assert.equal(game.credits?.ending, 'true')
assert.equal(readLanternSave(game.save)?.finished, true)
assert.equal(WORKSHOP.length, 5)
console.log(
  'Lantern Swarm Dawn: five watches, finale rescue and welcome, validated checkpoints and medals OK',
)
