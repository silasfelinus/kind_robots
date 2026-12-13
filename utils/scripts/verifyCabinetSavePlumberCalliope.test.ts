import assert from 'node:assert/strict'
import {
  CALLIOPE_BEATS,
  CALLIOPE_KEEP,
  TILE,
  WILDWATER_COURSE_CODES,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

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

// Music Box uses the same authored pistons, but their beat clock stops
// when the heroine is still. It resumes without a phase jump on collection.
const wild = def.wildwater!
assert.equal(wild.name, 'Music Box')
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
walkTo(run, wild.tap.col + 0.5)
for (let i = 0; i < 20; i++) frame(run)
frame(run, [], ['x'])
assert.equal(run.wildwaterActive, true)
const pausedAt = run.beatClock
const positions = lifts.map((lift) => lift.y)
for (let i = 0; i < 120; i++) frame(run)
assert.equal(run.beatClock, pausedAt)
assert.deepEqual(
  lifts.map((lift) => lift.y),
  positions,
)

walkTo(run, 22.5)
assert.ok(run.beatClock > pausedAt, 'moving winds the Music Box')
// The paused clock can leave the first piston raised, so she may land on it
// mid-pit; from there a second input jump reaches the far ledge.
const crossed =
  jumpTo(run, 30.5, 21) || (run.mode === 'play' && jumpTo(run, 30.5, 21))
assert.ok(crossed, 'cross the first beat pit by input')
walkTo(run, wild.pearl.col + 0.5)
assert.ok(run.pearls.has(def.code))
assert.equal(run.wildwaterActive, false)
const resumed = run.beatClock
for (let i = 0; i < 96; i++) frame(run)
assert.equal(run.beatClock, resumed + 96)
assert.equal(run.deaths, 0)
console.log('Calliope Keep: Music Box stops, moves and resumes on Pearl')
