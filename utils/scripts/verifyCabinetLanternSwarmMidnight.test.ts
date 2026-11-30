import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import lanternSwarm from '../arcade/games/lanternSwarm'
import { emptyInput } from '../arcade/types'
import {
  THUNDERHEAD,
  AURORA_SEA,
  OLD_CLOCKTOWER,
  MOON_GARDEN,
  WATCHES,
  GLOW_CHOREOGRAPHIES,
  SLOT_OF,
  slotsFor,
  stageAt,
  type FormationStage,
  type SlotKind,
} from '../arcade/lanternSwarm/zones'
import {
  lightning,
  cloudAt,
  inCloud,
  curtainBend,
  curtainY,
  clockSlot,
  flowersOpen,
  flowerBlocks,
  moonflowers,
} from '../arcade/lanternSwarm/lateMechanics'
import {
  stormDrummer,
  auroraRibbon,
  clockworkOwl,
  moonflowerQueen,
} from '../arcade/lanternSwarm/lateGuardians'
import type { GuardianWorld } from '../arcade/lanternSwarm/boss'

assert.deepEqual(WATCHES[2], [THUNDERHEAD, AURORA_SEA])
assert.deepEqual(WATCHES[3], [OLD_CLOCKTOWER, MOON_GARDEN])
assert.equal(stageAt(12, [0, 1]).zone, AURORA_SEA)
assert.equal(stageAt(18, [1, 0, 1]).zone, MOON_GARDEN)
for (const zone of [THUNDERHEAD, AURORA_SEA, OLD_CLOCKTOWER, MOON_GARDEN]) {
  assert.equal(zone.stages.length, 6)
  for (const stage of zone.stages.filter(
    (s): s is FormationStage => s.kind === 'formation',
  )) {
    const counts = { queen: 0, escort: 0, luna: 0, moth: 0 }
    for (const group of stage.entrance)
      for (const kind of group.kinds) counts[SLOT_OF[kind]!]++
    for (const slot of Object.keys(counts) as SlotKind[])
      assert.equal(
        counts[slot],
        slotsFor(stage.layout, slot, stage.fill).length,
      )
  }
  const glow = zone.stages[3]!
  assert.equal(glow.kind, 'glow')
  if (glow.kind === 'glow')
    assert.equal(
      GLOW_CHOREOGRAPHIES[glow.choreography].reduce((n, g) => n + g.count, 0),
      40,
    )
}
assert.ok(lightning(0))
assert.ok(!lightning(90))
const cloud = cloudAt(90)
assert.ok(inCloud(cloud.x, cloud.y, 90))
assert.notEqual(curtainBend(40, curtainY(40, 60), 60), 0)
assert.equal(curtainBend(40, 200, 60), 0)
assert.notDeepEqual(clockSlot(2, 2, 0), clockSlot(2, 2, 100))
const flower = moonflowers(0)[0]!
assert.ok(flowersOpen(0) && flowerBlocks(flower.x, flower.y, 0))
assert.ok(!flowersOpen(100))
const world: GuardianWorld = {
  rng: mulberry32(1),
  lanternX: 112,
  shipY: 258,
  open: false,
  diveSpeed: 2,
  dust: () => {},
  caught: () => false,
  crash: () => {},
  sound: () => {},
  spawn: () => {},
  takeFlock: () => {},
}
for (const factory of [
  stormDrummer,
  auroraRibbon,
  clockworkOwl,
  moonflowerQueen,
]) {
  const boss = factory(1)
  // Probe every actual target with beams, waiting through shield intervals.
  const probe = boss as unknown as {
    targets: Array<{ x: number; y: number; hp: number }>
  }
  const phases = new Set<number>()
  let friend = false,
    freed = false,
    captured = false
  const fightWorld = {
    ...world,
    takeFlock: () => {
      captured = true
    },
  }
  for (let tick = 0; tick < 3000 && !boss.done; tick++) {
    boss.update(fightWorld)
    phases.add(boss.phase)
    const p = probe.targets.find((p) => p.hp > 0)
    if (p && tick % 4 === 0) {
      const hit = boss.hit(p.x, p.y)
      friend ||= !!hit?.friend
      freed ||= !!hit?.freeFlock
    }
  }
  assert.equal(boss.done, true, boss.name)
  assert.equal(phases.size, 3)
  if (factory === auroraRibbon) assert.ok(friend)
  if (factory === moonflowerQueen) assert.ok(freed && captured)
}
type Probe = {
  startStage(index: number, branches: number[]): void
  update(input: ReturnType<typeof emptyInput>): void
  moths: Array<{ kind: string }>
  guardian: unknown
}
for (const [index, branches] of [
  [12, [0, 0]],
  [12, [0, 1]],
  [18, [0, 0, 0]],
  [18, [0, 0, 1]],
] as const) {
  const game = lanternSwarm.create({
    rng: mulberry32(4),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
  }) as unknown as Probe
  game.startStage(index, [...branches])
  assert.equal(game.moths.length, 40)
  for (let i = 0; i < 120; i++) game.update(emptyInput())
  game.startStage(index + 5, [...branches])
  assert.ok(game.guardian)
}
console.log(
  'Lantern Swarm late forks: 24 stages, four Glow routes, hazards and four phased Guardians OK',
)
