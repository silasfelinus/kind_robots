import assert from 'node:assert/strict'
import {
  BIG_SAIL_SPEED,
  CARGO,
  EDDY_GRIP,
  FAST_PUSH,
  HULLS,
  MAX_TICKS,
  PLAYER_ID,
  RIVALS,
  SAILS,
  WILLOW_RUN,
  WOBBLE_BELOW,
  allBuilds,
  boatStats,
  currentAt,
  isValidBuild,
  laneFor,
  positionsAt,
  runRace,
  stepVelocity,
  type BoatBuild,
  type LaneId,
} from '../paperBoatRegatta/simulation'

const lanes: LaneId[] = ['fast', 'slow', 'eddy']
const label = (build: BoatBuild, lane: LaneId) =>
  `${build.sail}/${build.hull}/${build.cargo}@${lane}`

assert.equal(SAILS.length, 3, 'three sails')
assert.equal(HULLS.length, 3, 'three hulls')
assert.equal(
  CARGO.filter((part) => part.id !== 'none').length,
  3,
  'three cargo parts plus an empty hold',
)
assert.equal(allBuilds().length, 36, 'every sail, hull and cargo combination')
assert.equal(new Set(allBuilds().map((b) => label(b, 'fast'))).size, 36)

assert.ok(isValidBuild({ sail: 'kite', hull: 'dart', cargo: 'none' }))
assert.ok(!isValidBuild({ sail: 'kite', hull: 'raft', cargo: 'none' }))
assert.ok(!isValidBuild(null))
assert.throws(() =>
  runRace({
    build: { sail: 'jib', hull: 'dart', cargo: 'none' } as unknown as BoatBuild,
    lane: 'fast',
  }),
)

assert.deepEqual(boatStats({ sail: 'square', hull: 'canoe', cargo: 'acorn' }), {
  speed: 3,
  steadiness: 3,
  overload: 0,
  bigSail: false,
})
assert.deepEqual(
  boatStats({ sail: 'kite', hull: 'dart', cargo: 'pebble' }),
  { speed: 3, steadiness: 1, overload: 2, bigSail: true },
  'cargo heavier than the hull load costs speed',
)
assert.equal(
  boatStats({ sail: 'ribbon', hull: 'dart', cargo: 'pebble' }).speed,
  1,
  'speed never drops below one',
)
for (const build of allBuilds()) {
  const stats = boatStats(build)
  assert.ok(stats.speed >= 1, `${label(build, 'fast')} moves`)
  assert.equal(
    stats.bigSail,
    SAILS.find((s) => s.id === build.sail)!.speed >= BIG_SAIL_SPEED,
  )
}

const steady = boatStats({ sail: 'ribbon', hull: 'canoe', cargo: 'acorn' })
const tippy = boatStats({ sail: 'kite', hull: 'dart', cargo: 'none' })
assert.ok(steady.steadiness >= EDDY_GRIP && tippy.steadiness < WOBBLE_BELOW)
assert.deepEqual(stepVelocity(steady, 'fast', 1), {
  velocity: steady.speed + FAST_PUSH,
  event: 'push',
})
assert.deepEqual(stepVelocity(tippy, 'fast', 0), {
  velocity: tippy.speed + FAST_PUSH,
  event: 'push',
})
assert.deepEqual(
  stepVelocity(tippy, 'fast', 1),
  { velocity: tippy.speed, event: 'wobble' },
  'tippy boats lose the push every other tick in fast water',
)
assert.equal(stepVelocity(tippy, 'slow', 0).event, 'breeze')
assert.equal(stepVelocity(tippy, 'slow', 0).velocity, tippy.speed + 1)
assert.deepEqual(stepVelocity(steady, 'slow', 0), {
  velocity: steady.speed,
  event: 'drift',
})
assert.deepEqual(stepVelocity(tippy, 'eddy', 0), { velocity: 1, event: 'spin' })
assert.deepEqual(stepVelocity(steady, 'eddy', 0), {
  velocity: steady.speed + 1,
  event: 'grip',
})

for (const lane of WILLOW_RUN.lanes) {
  assert.equal(lane.segments[0]!.from, 0, `${lane.id} starts at the dock`)
  assert.equal(
    lane.segments[lane.segments.length - 1]!.to,
    WILLOW_RUN.length,
    `${lane.id} reaches the finish`,
  )
  lane.segments.forEach((segment, index) => {
    assert.ok(segment.to > segment.from)
    if (index > 0) assert.equal(segment.from, lane.segments[index - 1]!.to)
  })
}
assert.deepEqual(
  WILLOW_RUN.lanes.map((lane) => lane.id),
  lanes,
)
assert.equal(currentAt(laneFor(WILLOW_RUN, 'fast'), 0), 'slow')
assert.equal(currentAt(laneFor(WILLOW_RUN, 'fast'), 20), 'fast')
assert.equal(currentAt(laneFor(WILLOW_RUN, 'eddy'), 119), 'fast')
assert.throws(() => laneFor(WILLOW_RUN, 'rapids' as LaneId))

assert.equal(RIVALS.length, 2, 'two scripted rivals')
assert.ok(RIVALS.every((rival) => isValidBuild(rival.build)))
assert.notEqual(RIVALS[0]!.lane, RIVALS[1]!.lane, 'rivals use different lanes')

const sample: { build: BoatBuild; lane: LaneId } = {
  build: { sail: 'ribbon', hull: 'canoe', cargo: 'acorn' },
  lane: 'eddy',
}
const first = runRace(sample)
const second = runRace(sample)
assert.deepEqual(first, second, 'the same build always runs the same race')
assert.equal(JSON.stringify(first), JSON.stringify(second))
assert.ok(first.log.length > 0)
assert.equal(first.placements.length, 3)
assert.deepEqual(
  first.placements.map((p) => p.place),
  [1, 2, 3],
)

for (const result of [first]) {
  const byBoat = new Map<string, number>()
  let lastTick = 0
  for (const record of result.log) {
    assert.ok(record.tick >= lastTick, 'log is in tick order')
    lastTick = record.tick
    const previous = byBoat.get(record.boatId) ?? 0
    assert.ok(record.position > previous, 'every boat always moves forward')
    assert.ok(record.position <= WILLOW_RUN.length)
    byBoat.set(record.boatId, record.position)
  }
  for (const placement of result.placements) {
    const finish = result.log.filter(
      (r) => r.boatId === placement.boatId && r.finished,
    )
    assert.equal(finish.length, 1, `${placement.name} finishes once`)
    assert.equal(finish[0]!.tick, placement.finishTick)
    assert.equal(finish[0]!.position, WILLOW_RUN.length)
  }
  const mid = positionsAt(result, 5)
  assert.deepEqual(
    Object.keys(mid).sort(),
    [PLAYER_ID, ...RIVALS.map((r) => r.id)].sort(),
  )
  assert.deepEqual(positionsAt(result, 0), {})
  const end = positionsAt(result, result.ticks)
  assert.ok(Object.values(end).every((p) => p === WILLOW_RUN.length))
}

const winners: string[] = []
for (const build of allBuilds()) {
  for (const lane of lanes) {
    const result = runRace({ build, lane })
    assert.ok(result.ticks < MAX_TICKS, `${label(build, lane)} finishes`)
    assert.ok(result.placements.every((p) => p.finishTick < MAX_TICKS))
    assert.equal(result.ribbon, result.placements[0]!.boatId === PLAYER_ID)
    if (result.ribbon) winners.push(label(build, lane))
  }
}
assert.ok(winners.length >= 4, `several winning entries: ${winners.join(' ')}`)
assert.ok(
  winners.length <= 108 / 4,
  `the ribbon is earned, not free: ${winners.length} of 108 win`,
)
for (const lane of lanes) {
  assert.ok(
    winners.some((w) => w.endsWith(`@${lane}`)),
    `a ribbon is reachable in the ${lane} lane`,
  )
}
for (const sail of SAILS) {
  assert.ok(
    winners.some((w) => w.startsWith(`${sail.id}/`)),
    `a ribbon is reachable with the ${sail.id} sail`,
  )
}

const kiteEddy = runRace({
  build: { sail: 'kite', hull: 'dart', cargo: 'none' },
  lane: 'eddy',
})
assert.ok(!kiteEddy.ribbon, 'a tippy kite spins out in Eddy Bend')
assert.ok(
  kiteEddy.log.some((r) => r.boatId === PLAYER_ID && r.event === 'spin'),
)
const kiteSlow = runRace({
  build: { sail: 'kite', hull: 'dart', cargo: 'none' },
  lane: 'slow',
})
assert.ok(kiteSlow.ribbon, 'a big sail catches the breeze down Slow Reach')

console.log(
  `Paper Boat Regatta simulation: ${winners.length}/108 entries win the ribbon (${winners.join(', ')})`,
)
