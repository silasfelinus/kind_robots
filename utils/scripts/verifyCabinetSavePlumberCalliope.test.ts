import assert from 'node:assert/strict'
import {
  CALLIOPE_BEATS,
  CALLIOPE_BELLOWS,
  CALLIOPE_KEEP,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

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

// The organ-loft doorway leads to an enclosed bellows service chamber.
// This local encounter starts on the loft approach; all travel thereafter
// uses ordinary controls, including both timed steam crossings and return.
const room = CALLIOPE_BELLOWS
assert.equal(stage.cols, room.start + room.width)
assert.equal(stage.doors.length, 2)
assert.ok(
  enclosedPipeRooms(stage).some((r) => r.left === room.start * TILE),
)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'steam-vent').map((s) => s.col),
  [...room.vents],
)
const bellows = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const start = room.entry - 2
        return row === room.floor - 1
          ? clean.slice(0, start) + '@' + clean.slice(start + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) frame(bellows)
walkTo(bellows, room.entry + 0.5)
frame(bellows, [], ['down'])
assert.equal(bellows.hero.x, (room.exit + 0.5) * TILE)
assert.ok(bellows.activePipeRoom)
const hearts = bellows.hearts
const crossVent = (vent: number, from: number, to: number) => {
  walkTo(bellows, from)
  for (let i = 0; i < 180; i++) {
    if ((bellows.tick + vent * 7) % 180 < 5) break
    frame(bellows)
  }
  walkTo(bellows, to)
  assert.ok(Math.abs(bellows.hero.x - to * TILE) < TILE)
  assert.equal(bellows.hearts, hearts)
}
crossVent(room.vents[0], 215.5, 222.5)
crossVent(room.vents[1], 223.5, 229.5)
crossVent(room.vents[1], 229.5, 222.5)
crossVent(room.vents[0], 221.5, 215.5)
walkTo(bellows, room.exit + 0.5)
frame(bellows, [], ['down'])
assert.equal(bellows.hero.x, (room.entry + 0.5) * TILE)
assert.equal(bellows.activePipeRoom, undefined)
assert.equal(feetRow(bellows), room.floor)
assert.equal(bellows.deaths, 0)
assert.deepEqual(bellows.cleared, [])
console.log('Calliope Keep: bellows room, timed steam and return verified')
