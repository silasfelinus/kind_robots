import assert from 'node:assert/strict'
import {
  CALLIOPE_ARENA,
  CALLIOPE_BEATS,
  CALLIOPE_BELLOWS,
  CALLIOPE_KEEP,
  CALLIOPE_LOFT,
  CALLIOPE_MEASURES,
  CALLIOPE_OFFBEAT,
  CALLIOPE_TEST,
  CAMPAIGN,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type InputFrame } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = CALLIOPE_KEEP
assert.equal(optionalCourseAtNode('4-f'), def)
const stage = parseStage(def)
const pistonCount =
  CALLIOPE_MEASURES.beforeLoft +
  CALLIOPE_MEASURES.afterLoft +
  CALLIOPE_MEASURES.test
assert.equal(
  stage.spawns.filter((s) => s.kind === 'piston').length,
  pistonCount,
)
assert.equal(stage.spawns.filter((s) => s.kind === 'checkpoint').length, 1)
assert.equal(CALLIOPE_BEATS[0]!.period, CALLIOPE_BEATS[1]!.period * 2)

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const lifts = run.platforms.filter((p) => p.kind === 'piston')
assert.equal(lifts.length, pistonCount)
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
const fast = lifts.find((lift) => lift.baseX >= CALLIOPE_TEST.from * TILE)!
assert.equal(
  lifts.filter((lift) => lift.baseX >= CALLIOPE_TEST.from * TILE).length,
  CALLIOPE_MEASURES.test,
  'every Test piston runs at double tempo',
)
for (let i = 0; i < 96; i++) {
  const before = [slow.y, fast.y]
  run.update(emptyInput())
  for (const [index, lift] of [slow, fast].entries()) {
    const period = CALLIOPE_BEATS[index]!.period
    assert.equal(lift.y !== before[index], run.tick % period === 0)
  }
}
console.log(
  `Calliope Keep: ${pistonCount} beat platforms, normal and double tempo verified`,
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
assert.equal(stage.cols, CALLIOPE_OFFBEAT.start + CALLIOPE_OFFBEAT.width)
assert.equal(stage.doors.length, 4)
assert.ok(enclosedPipeRooms(stage).some((r) => r.left === room.start * TILE))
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
crossVent(room.vents[0], room.start + 9.5, room.start + 16.5)
crossVent(room.vents[1], room.start + 17.5, room.start + 23.5)
crossVent(room.vents[1], room.start + 23.5, room.start + 16.5)
crossVent(room.vents[0], room.start + 15.5, room.start + 9.5)
walkTo(bellows, room.exit + 0.5)
frame(bellows, [], ['down'])
assert.equal(bellows.hero.x, (room.entry + 0.5) * TILE)
assert.equal(bellows.activePipeRoom, undefined)
assert.equal(feetRow(bellows), room.floor)
assert.equal(bellows.deaths, 0)
assert.deepEqual(bellows.cleared, [])
console.log('Calliope Keep: bellows room, timed steam and return verified')

// Off-beat access is a timed door, not a collectible that can be grabbed
// through a locked entrance. Its exit is always available.
const secret = CALLIOPE_OFFBEAT
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'gear').map((s) => [s.col, s.row]),
  [[secret.gear, secret.floor - 1]],
)
const offbeat = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        return row === secret.floor - 1
          ? clean.slice(0, secret.entry - 2) +
              '@' +
              clean.slice(secret.entry - 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) frame(offbeat)
walkTo(offbeat, secret.entry + 0.5)
const waitForPhase = (phase: number) => {
  for (let i = 0; i < secret.period; i++) {
    if (offbeat.beatClock % secret.period === phase) return
    frame(offbeat)
  }
  assert.fail('beat clock did not reach the requested phase')
}
waitForPhase(0)
assert.equal(offbeat.offbeatDoorOpen, false)
frame(offbeat, [], ['down'])
assert.equal(offbeat.activePipeRoom, undefined)
assert.equal(offbeat.gear?.taken, false)
waitForPhase(secret.period / 2)
assert.equal(offbeat.offbeatDoorOpen, true)
frame(offbeat, [], ['down'])
assert.equal(offbeat.hero.x, (secret.exit + 0.5) * TILE)
assert.ok(offbeat.activePipeRoom)
walkTo(offbeat, secret.gear + 0.5)
assert.ok(offbeat.gear?.taken)
assert.ok(offbeat.gears.has(def.code))
walkTo(offbeat, secret.exit + 0.5)
waitForPhase(0)
frame(offbeat, [], ['down'])
assert.equal(offbeat.hero.x, (secret.entry + 0.5) * TILE)
assert.equal(offbeat.activePipeRoom, undefined)
assert.equal(offbeat.deaths, 0)
assert.deepEqual(offbeat.cleared, [])
console.log('Calliope Keep: off-beat door, Gear and unrestricted return')

// Localized boss witness: begin just before the authored gate. No boss HP,
// state, projectiles or position are injected after spawning.
const arena = CALLIOPE_ARENA
assert.equal(stage.gate, arena.gate)
assert.equal(stage.spawns.filter((s) => s.kind === 'boss').length, 1)
const organ = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const col = arena.gate - 2
        return row === 20
          ? clean.slice(0, col) + '@' + clean.slice(col + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) frame(organ)
assert.equal(organ.boss?.name, 'The Calliope')
const key = arena.keys[0]!
walkTo(organ, key + 0.5)
assert.ok(organ.locked)
for (let hp = 3; hp > 0; hp--) {
  if (hp < 3) walkTo(organ, key - 0.5)
  const pipes = new Set<number>()
  for (let i = 0; i < 900 && organ.boss?.state !== 'burst'; i++) {
    frame(organ)
    if (organ.boss?.state === 'tell') pipes.add(organ.calliopePipes)
  }
  assert.deepEqual([...pipes], [1, 2, 3])
  assert.equal(organ.calliopeNotes.length, 3)
  assert.ok(jumpTo(organ, key + 0.5, arena.keyRow))
  for (let i = 0; i < 200 && organ.boss?.hp === hp; i++) frame(organ)
  assert.equal(organ.boss?.hp, hp - 1)
}
assert.equal(organ.calliopeReturns, 3)
for (let i = 0; i < 300 && !organ.calliopeOpen; i++) frame(organ)
assert.equal(organ.calliopeOpen, true, 'the beaten organ opens its east wall')
assert.equal(organ.boss, null)
assert.equal(organ.solidAt(arena.end, arena.keyRow), 0, 'the east wall is open')
assert.deepEqual(organ.cleared, [], 'The Calliope is a mid-boss, not the goal')
walkTo(organ, CALLIOPE_TEST.from + 3.5)
assert.equal(organ.mode, 'play')
assert.ok(organ.hero.x > arena.end * TILE, 'she walks through the open wall')
assert.ok(organ.camera > arena.end * TILE - 480, 'the camera follows her out')
assert.equal(organ.deaths, 0)
console.log(
  'Calliope Keep: sequential pipes, three returned volleys open the Test',
)

// Localized Test witness: the double-tempo corridor, from just inside the
// opened wall to the goal, with ordinary input only. She waits at each lip
// for the piston's descending beat, rides it through at least one double-
// tempo beat (it changes height every 24 ticks, half the teaching beat) and
// hops to the far bank.
const test = CALLIOPE_TEST
const fastBeat = CALLIOPE_BEATS[1]!
assert.equal(fastBeat.period * 2, CALLIOPE_BEATS[0]!.period)
assert.ok(fastBeat.from > arena.end && fastBeat.to >= test.goal)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'goal').map((s) => s.col),
  [test.goal],
)
const corridor = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const col = test.from + 2
        return row === 20
          ? clean.slice(0, col) + '@' + clean.slice(col + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) frame(corridor)
assert.equal(corridor.locked, false, 'the Test is past the arena gate')
const words: string[] = []
const canvas = new Proxy(
  {},
  {
    get(_target, key) {
      if (key === 'measureText') return () => ({ width: 10 })
      if (key === 'createLinearGradient' || key === 'createRadialGradient')
        return () => ({ addColorStop() {} })
      if (key === 'fillText') return (text: string) => words.push(String(text))
      return () => {}
    },
    set() {
      return true
    },
  },
) as unknown as CanvasRenderingContext2D
corridor.render(canvas)
assert.ok(words.includes('DOUBLE TIME'), 'Test pistons show the tempo cue')
const rideBeat = (
  target: PlumberRun,
  pit: number,
  held: (input: InputFrame) => void = () => {},
) => {
  const lift = target.platforms.find(
    (p) => p.kind === 'piston' && p.baseX === (pit + 1) * TILE,
  )!
  assert.ok(lift, `piston over pit ${pit}`)
  const step = () => Math.floor(target.beatClock / fastBeat.period) % 8
  walkTo(target, pit - 0.5)
  // The descending beat: heights 2, 3, 4 keep it within a hop of the lip.
  for (let i = 0; i < fastBeat.period * 8 && step() !== 2; i++) {
    const input = emptyInput()
    held(input)
    target.update(input)
  }
  assert.equal(step(), 2, 'the piston reaches its descending beat')
  for (let i = 0; i < 80 && target.mode === 'play'; i++) {
    const input = emptyInput()
    held(input)
    input.held.a = i < 6
    input.pressed.a = i === 0
    const aim = lift.x + lift.w / 2 - target.hero.x - target.hero.vx * 4
    if (aim > 2) input.held.right = true
    if (aim < -2) input.held.left = true
    target.update(input)
    if (i > 2 && target.ground) break
  }
  assert.equal(target.riding, lift, `she lands on the piston over pit ${pit}`)
  const boarded = lift.y
  for (let i = 0; i < fastBeat.period + 1 && target.mode === 'play'; i++) {
    const input = emptyInput()
    held(input)
    target.update(input)
  }
  assert.notEqual(lift.y, boarded, 'the piston moved on the double beat')
  assert.equal(target.riding, lift, 'she rides the double beat')
  assert.ok(jumpTo(target, pit + 7.5, 21), `far bank of pit ${pit}`)
}
for (const pit of test.pits) rideBeat(corridor, pit)
walkTo(corridor, test.goal + 0.5)
for (let i = 0; i < 30 && corridor.mode === 'play'; i++) frame(corridor)
assert.deepEqual(corridor.cleared, [def.code], 'the Test goal clears 4-f')
assert.equal(corridor.deaths, 0)
console.log(
  `Calliope Keep: double-tempo Test, ${test.pits.length} pistons ridden by input to the goal`,
)

// Connected clear from the map: A on node 4-f opens the course; the pilot
// plays the teaching room, the beat measures and the organ loft (its
// checkpoint goes live), ordinary input beats The Calliope, and the pilot
// crosses the double-tempo Test to the goal. No position is ever set.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '4-3'),
        node: '4-f',
        done: ['4-1', '4-2', '4-3', '4-h'],
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const full = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  const modeOf = () => full.mode as string
  for (const button of ['start', 'a', 'a', 'a'] as const) {
    const input = emptyInput()
    input.pressed[button] = true
    input.held[button] = true
    full.update(input)
  }
  for (let i = 0; i < 6 && modeOf() !== 'play'; i++) {
    frame(full, [], ['a'])
    for (let t = 0; t < 240 && modeOf() !== 'play'; t++) frame(full)
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 4-f plays Calliope Keep')
  const begin = full.tick
  const pilot = full as unknown as { pilotInput(): InputFrame }
  let teleports = 0
  let sawLoft = false
  let lastX = full.hero.x
  const watch = () => {
    if (Math.abs(full.hero.x - lastX) > 2 * TILE) teleports++
    lastX = full.hero.x
    if (
      Math.abs(full.checkpoint.x - (CALLIOPE_LOFT.checkpoint + 0.5) * TILE) <= 2
    )
      sawLoft = true
  }
  const update = full.update.bind(full)
  full.update = (input) => {
    update(input)
    watch()
  }
  while (
    modeOf() === 'play' &&
    full.hero.x < (arena.gate - 1) * TILE &&
    full.tick - begin < 60 * 300
  )
    full.update(pilot.pilotInput())
  assert.equal(full.deaths, 0, 'the pilot plays the beat measures unhurt')
  assert.ok(sawLoft, 'the organ-loft checkpoint goes live on the way')
  walkTo(full, arena.keys[0]! + 0.5)
  assert.equal(full.boss?.name, 'The Calliope')
  for (let hp = 3; hp > 0; hp--) {
    if (hp < 3) walkTo(full, arena.keys[0]! - 0.5)
    for (let i = 0; i < 900 && full.boss?.state !== 'burst'; i++) frame(full)
    assert.ok(jumpTo(full, arena.keys[0]! + 0.5, arena.keyRow))
    for (let i = 0; i < 200 && full.boss?.hp === hp; i++) frame(full)
    assert.equal(full.boss?.hp, hp - 1, 'a returned volley lands')
  }
  for (let i = 0; i < 300 && !full.calliopeOpen; i++) frame(full)
  assert.ok(full.calliopeOpen, 'the organ opens the Test')
  while (modeOf() === 'play' && full.tick - begin < 60 * 400)
    full.update(pilot.pilotInput())
  const seconds = (full.tick - begin) / 60
  assert.equal(full.mode, 'clear', 'Calliope Keep cleared from the map')
  assert.deepEqual(full.cleared, [def.code])
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.equal(teleports, 0, 'no position jumps on the connected route')
  assert.ok(
    seconds >= 150 && seconds <= 300,
    `the full course fits the five-minute fortress band, 150-300 s (${seconds.toFixed(2)} s)`,
  )
  console.log(
    `Calliope Keep connected route: ${seconds.toFixed(2)} s, ${full.deaths} deaths, ${stage.cols} columns (${test.to + 1} course + pipe rooms)`,
  )
}
console.log('Save the Plumber Calliope Keep: ok')
