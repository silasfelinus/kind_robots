import assert from 'node:assert/strict'
import {
  CALLIOPE_BEATS,
  CALLIOPE_KEEP,
  TILE,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'

const def = CALLIOPE_KEEP
assert.equal(optionalCourseAtNode('4-f'), def)
const stage = parseStage(def)
assert.equal(stage.spawns.filter((s) => s.kind === 'piston').length, 8)
assert.equal(stage.spawns.filter((s) => s.kind === 'checkpoint').length, 1)
assert.equal(CALLIOPE_BEATS[0]!.period, CALLIOPE_BEATS[1]!.period * 2)

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const lifts = run.platforms.filter((p) => p.kind === 'piston')
assert.equal(lifts.length, 8)
for (const lift of lifts) {
  const col = lift.baseX / TILE + 1
  const beat = CALLIOPE_BEATS.find((z) => col >= z.from && col <= z.to)!
  assert.ok(beat)
  for (let step = 0; step < 8; step++) {
    const begin = step * beat.period
    assert.deepEqual(
      run.platformAt(lift, begin),
      run.platformAt(lift, begin + beat.period - 1),
    )
    const next = run.platformAt(lift, begin + beat.period)
    assert.equal(Math.abs(next.y - run.platformAt(lift, begin).y), TILE)
  }
}
const slow = lifts[0]!
const fast = lifts[4]!
for (let i = 0; i < 96; i++) {
  const before = [slow.y, fast.y]
  run.update(emptyInput())
  for (const [index, lift] of [slow, fast].entries()) {
    const period = CALLIOPE_BEATS[index]!.period
    assert.equal(lift.y !== before[index], run.tick % period === 0)
  }
}
console.log(
  'Calliope Keep: eight beat platforms, normal and double tempo verified',
)
