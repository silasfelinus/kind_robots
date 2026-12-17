// t-075: the inherited 7-2 spine and Rose rails survive. The new roof
// climb has a real rising hazard, one bell respite and a faster final leg.
// Localized beat witnesses and connected map-to-map input replays.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CHIMNEY_CHASE,
  CHIMNEY_DISTRICT_START,
  CHIMNEY_DISTRICT_WIDTH,
  CHIMNEY_DISTRICT_ROOFS,
  chimneyDistrictFloor,
  CHIMNEY_FLUE,
  LANTERNS_FLY,
  SOLID_GROUND,
  SOLID_LEDGE,
  TILE,
  chimneyRoofRow,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CHIMNEY_BELL_HEIGHT,
  CHIMNEY_ROOFTOPS_ALPHA,
  CHIMNEY_ROOFTOPS_FADE,
  chimneyBellSlot,
  chimneyFlueSlot,
  chimneyChaseArt,
  chimneyRooftopsFade,
  neonRooftopsFade,
} from '../arcade/games/savePlumberArt'
import {
  CHIMNEY_CHASE_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import { nodeReachable } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import type { emptyInput } from '../arcade/types'
import { feetRow, frame, pilotUntil, walkTo } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-2')
const def = CAMPAIGN[index]!
const chase = CHIMNEY_CHASE
const stage = parseStage(def)
assert.equal(stage.cols, chase.to + 1)
assert.ok(chimneyRoofRow(chase.to) < chimneyRoofRow(chase.from))
assert.ok(chase.finalRise > chase.rise)
assert.ok(
  stage.spawns.some((s) => s.kind === 'checkpoint' && s.col === chase.bell),
)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'goal').map((s) => [s.col, s.row]),
  [[chase.to - 4, chimneyRoofRow(chase.to - 4) - 1]],
)
assert.equal(def.switchBlocks?.length, 3, 'Rose shortcuts remain')
assert.equal(
  chase.from,
  CHIMNEY_DISTRICT_START +
    CHIMNEY_DISTRICT_WIDTH * CHIMNEY_DISTRICT_ROOFS.length,
)
for (const [bay, floors] of CHIMNEY_DISTRICT_ROOFS.entries()) {
  for (const [step, floor] of floors.entries()) {
    const col =
      CHIMNEY_DISTRICT_START + bay * CHIMNEY_DISTRICT_WIDTH + step * 20 + 2
    assert.equal(chimneyDistrictFloor(col), floor)
    assert.equal(stage.solid[floor * stage.cols + col], SOLID_GROUND)
  }
}
assert.ok(CHIMNEY_DISTRICT_ROOFS.length >= 12)

function fromMap(heroine: number, done: string[] = []) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine,
          stage: index,
          node: '7-2',
          score: 0,
          lives: 3,
          tokens: 0,
          done,
        },
      ],
    }),
  })
  const mode = () => run.mode as string
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && mode() !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && mode() !== 'play'; j++) frame(run)
  }
  assert.equal(mode(), 'play')
  assert.equal(run.stage.code, '7-2')
  assert.equal(run.sootTideY, null)
  return run
}
function place(run: PlumberRun, col: number) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = chimneyRoofRow(col) * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
}

// Standing still in the chase is not a viable route. No movement or
// damage immunity is injected; the tide itself ends the attempt.
{
  const run = fromMap(3)
  place(run, chase.from + 2)
  const y = run.sootTideY!
  assert.ok(y > run.hero.y + HERO_TALL)
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(run.sootTideY! < y)
  for (let i = 0; i < 1000 && run.mode === 'play'; i++) frame(run)
  assert.equal(run.mode, 'dying')
}

// The saved checkpoint pauses the soot once. The same controller then
// plays the climb through to the goal, with two shared-moveset heroines.
for (const heroine of [0, 3]) {
  const run = fromMap(heroine)
  place(run, chase.from + 2)
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  let ticks = 0
  let pause = false
  while (run.mode === 'play' && ticks < 5000) {
    run.update(pilot.pilotInput())
    if (run.sootTidePause > 0) pause = true
    ticks++
  }
  assert.equal(run.mode, 'clear', `heroine ${heroine}: roof ascent`)
  assert.equal(run.deaths, 0)
  assert.equal(run.gear!.taken, false, 'the ordinary climb skips the flue')
  assert.ok(pause && run.sootBellReached)
  assert.ok(
    run.checkpoints.some(
      (flag) =>
        flag.reached && Math.abs(flag.x - (chase.bell + 0.5) * TILE) < 1,
    ),
  )
  console.log(
    `Chimney Lantern Chase extension, heroine ${heroine}: ${(ticks / 60).toFixed(2)} s, bell reached, zero deaths`,
  )
}

// Sub and secret: the flue on the second roof. The hearth is open so the
// ordinary run passes beneath; four one-way soot ledges zigzag up inside
// the brick stack to the course's only Gear under a capped crown.
{
  const flue = CHIMNEY_FLUE
  const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
  const gears = stage.spawns.filter((s) => s.kind === 'gear')
  assert.deepEqual(
    gears.map((s) => [s.col, s.row]),
    [[flue.gear.col, flue.gear.row]],
    'the flue holds the single 7-2 Gear',
  )
  const roof = chimneyRoofRow(flue.left)
  assert.equal(chimneyRoofRow(flue.right), roof, 'the flue stands on one roof')
  for (let col = flue.left; col <= flue.right; col++) {
    assert.equal(tile(col, flue.cap), SOLID_GROUND, 'capped crown')
    for (let row = flue.wallBottom + 1; row < roof; row++)
      if (
        !flue.ledges.some((l) => l.row === row && col >= l.from && col <= l.to)
      )
        assert.equal(tile(col, row), 0, 'open hearth under the stack')
  }
  for (let row = flue.cap; row <= flue.wallBottom; row++) {
    assert.equal(tile(flue.left, row), SOLID_GROUND)
    assert.equal(tile(flue.right, row), SOLID_GROUND)
  }
  for (const ledge of flue.ledges)
    for (let col = ledge.from; col <= ledge.to; col++)
      assert.equal(tile(col, ledge.row), SOLID_LEDGE)
}

// The Gear costs the tide's slack. The pilot climbs to the second roof, then
// real jumps climb the ledges, take the Gear and walk back off each ledge to
// the hearth. Dawdling one second at the crown still reaches the bell; dawdling
// two seconds lets the soot catch her on the way (measured edge: 1.5-1.75 s).
function flueRun(heroine: number, dawdle: number) {
  const flue = CHIMNEY_FLUE
  const run = fromMap(heroine)
  place(run, chase.from + 2)
  pilotUntil(run, () => run.ground && run.hero.x >= (flue.left - 2) * TILE)
  for (let i = 0; i < 60 && run.hero.x < (flue.left + 1.6) * TILE; i++)
    frame(run, ['right'])
  for (let i = 0; i < 10; i++) frame(run)
  for (const ledge of flue.ledges) {
    const target = (ledge.from + 1) * TILE
    frame(run, [], ['a'])
    for (let i = 0; i < 90; i++) {
      const dx = target - run.hero.x
      frame(run, dx > 3 ? ['right', 'a'] : dx < -3 ? ['left', 'a'] : ['a'])
      if (run.ground && i > 2) break
    }
    for (let i = 0; i < 4; i++) frame(run)
    assert.equal(feetRow(run), ledge.row, `heroine ${heroine}: flue ledge`)
  }
  for (let i = 0; i < 30 && !run.gear!.taken; i++) frame(run, ['right'])
  assert.equal(run.gear!.taken, true, `heroine ${heroine}: Gear taken`)
  for (let i = 0; i < dawdle; i++) frame(run)
  const roof = chimneyRoofRow(flue.left)
  for (let i = 0; i < 400 && run.mode === 'play' && feetRow(run) < roof; i++) {
    const ledge = flue.ledges.find((l) => l.row === feetRow(run))
    frame(run, [ledge && ledge.from > flue.left + 2 ? 'left' : 'right'])
  }
  pilotUntil(run, () => run.sootBellReached, 3000)
  return run
}
for (const heroine of [0, 3]) {
  const run = flueRun(heroine, 60)
  assert.equal(run.mode, 'play')
  assert.ok(run.sootBellReached, `heroine ${heroine}: bell after the Gear`)
  assert.equal(run.deaths, 0)
  const late = flueRun(heroine, 120)
  assert.equal(late.sootBellReached, false)
  assert.equal(
    late.mode,
    'dying',
    `heroine ${heroine}: the tide takes the dawdler`,
  )
  console.log(
    `Chimney flue Gear, heroine ${heroine}: real-input ledge climb, bell reached after a 1 s dawdle; 2 s dawdle caught by the tide`,
  )
}

// Wildwater, "Lanterns Fly": the Wild Tap on the first chase roof sends the
// roof lanterns up in two swarms. Real input turns the tap, rides the first
// swarm to a perch, walks to the second, rides it level with the flue's
// capped crown and takes the Pearl there, then the ordinary climb resumes
// ahead of the soot and reaches the bell without a death.
{
  const wild = def.wildwater!
  assert.equal(wild.name, 'Lanterns Fly')
  assert.deepEqual(wild.lanternsFly, LANTERNS_FLY.swarms)
  const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
  assert.notEqual(tile(wild.tap.col, wild.tap.row), 0, 'tap stands on a roof')
  assert.equal(
    tile(wild.pearl.col, wild.pearl.row),
    SOLID_GROUND,
    'the Pearl waits on the flue crown',
  )
  for (const step of wild.steps)
    for (let col = step.from; col <= step.to; col++)
      assert.equal(tile(col, step.row), 0, 'perches are Wildwater-only')
  for (const swarm of wild.lanternsFly!) {
    for (let row = swarm.top; row <= swarm.bottom; row++)
      for (let col = swarm.col; col < swarm.col + swarm.width; col++)
        if (!wild.steps.some((s) => s.row === row))
          assert.equal(tile(col, row), 0, 'the swarm column is open air')
  }
}
for (const heroine of [0, 3]) {
  const wild = def.wildwater!
  const [low, high] = wild.lanternsFly!
  const run = fromMap(heroine)
  place(run, chase.from + 1)
  const step = (held: Parameters<typeof frame>[1] = []) => frame(run, held)
  // Before the tap the swarm column is plain air over the roof.
  walkTo(run, low!.col + 1)
  for (let i = 0; i < 20; i++) step()
  assert.ok(run.ground)
  assert.equal(feetRow(run), chimneyRoofRow(low!.col))
  walkTo(run, wild.tap.col + 0.5)
  const start = run.tick
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true, `heroine ${heroine}: tap turned`)
  for (const s of wild.steps)
    assert.equal(run.solidAt(s.from, s.row), SOLID_LEDGE)
  walkTo(run, low!.col + 1)
  for (let i = 0; i < 240 && !(run.ground && feetRow(run) === low!.top); i++)
    step()
  assert.equal(feetRow(run), low!.top, `heroine ${heroine}: first swarm crest`)
  assert.ok(run.ground)
  walkTo(run, high!.col + 1)
  for (let i = 0; i < 240 && !(run.ground && feetRow(run) === high!.top); i++)
    step()
  assert.equal(feetRow(run), high!.top, `heroine ${heroine}: second crest`)
  assert.ok(run.sootTideY! > run.hero.y + HERO_TALL + 200, 'far above soot')
  for (let i = 0; i < 400 && run.wildwaterActive; i++) step(['right'])
  assert.equal(run.wildwaterActive, false)
  assert.ok(run.pearls.has('7-2'), `heroine ${heroine}: Pearl taken`)
  for (const s of wild.steps) assert.equal(run.solidAt(s.from, s.row), 0)
  assert.equal(run.mode, 'play')
  const before = run.tick - start
  pilotUntil(run, () => run.sootBellReached, 3000)
  assert.equal(run.mode, 'play', `heroine ${heroine}: outran the soot`)
  assert.ok(run.sootBellReached)
  assert.equal(run.deaths, 0)
  console.log(
    `Chimney Lantern Chase Lanterns Fly, heroine ${heroine}: tap to Pearl via two swarm rides in ${(before / 60).toFixed(2)} s of real input, bell reached, zero deaths`,
  )
}

// Measure the whole inherited course, not the localized 13-second climb.
// No placement or injected clears: ordinary inputs from the map entry.
for (const heroine of [3, 0]) {
  const run = fromMap(heroine, ['6-castle', '7-1'])
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  const start = run.tick
  let chaseAt = -1
  let bellAt = -1
  let pause = false
  let farthest = 0
  for (let i = 0; i < 60 * 400 && run.mode === 'play'; i++) {
    run.update(pilot.pilotInput())
    farthest = Math.max(farthest, run.hero.x)
    if (chaseAt < 0 && run.sootTideY !== null) chaseAt = run.tick - start
    if (bellAt < 0 && run.sootBellReached) bellAt = run.tick - start
    if (run.sootTidePause > 0) pause = true
  }
  const seconds = (run.tick - start) / 60
  console.log(
    `Chimney Lantern Chase connected heroine ${heroine}: ${seconds.toFixed(2)} s, ${run.deaths} deaths, tide starts at ${(chaseAt / 60).toFixed(2)} s, bell at ${(bellAt / 60).toFixed(2)} s, farthest column ${Math.floor(farthest / TILE)}`,
  )
  assert.ok(
    seconds >= 140 && seconds <= 300,
    `expanded expert replay: ${seconds}s`,
  )
  assert.ok(
    chaseAt >= 60 * 120,
    'the district is played before the chase starts',
  )
  assert.equal(run.mode, 'clear', 'connected course clears without placement')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
  assert.ok(chaseAt >= 0 && bellAt > chaseAt && pause)
  assert.ok(!run.gear?.taken, 'the normal route need not enter the flue')
  for (let i = 0; i < 1200 && (run.mode as string) !== 'map'; i++) frame(run)
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has('7-2'))
  assert.ok(nodeReachable('7-3', run.progress))
  const save = readPlumberFile(run.save)
  assert.ok(save.slots[save.active]?.done?.includes('7-2'))
}

// The reviewed chimney skyline (ArtJob 83976, ArtImage 290185) is an opt-in
// delivery candidate, wired as the far backdrop over the 7-2 district and
// chase only. The bell roof, soot crest and rising lantern keepers follow;
// the flue facade was rejected and stays code-drawn.
{
  const keeper = CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseRooftopBackdrop
  const relative =
    'arcade/save-the-plumber/props/chimney-chase-rooftop-backdrop.webp'
  assert.deepEqual(keeper, {
    path: '/images/' + relative,
    job: 83976,
    image: 290185,
  })
  assert.equal(PLUMBER_DELIVERY_ART.chimneyChaseRooftopBackdrop, keeper)
  assert.equal(plumberKeeperShareRelative(keeper), relative)
  assert.ok(
    !(parsePlumberKeeperKeys(undefined) as string[]).includes(
      'chimneyChaseRooftopBackdrop',
    ),
  )
  assert.deepEqual(parsePlumberKeeperKeys(['chimneyChaseRooftopBackdrop']), [
    'chimneyChaseRooftopBackdrop',
  ])

  const props = {
    chimneyChaseBellRoof: [83978, 290285, 'chimney-chase-bell-roof'],
    chimneyChaseSootCrest: [83979, 290286, 'chimney-chase-soot-crest'],
    chimneyChaseRisingLantern: [83980, 290287, 'chimney-chase-rising-lantern'],
    chimneyChaseFlueFacade: [84022, 290311, 'chimney-chase-flue-facade'],
  } as const
  for (const [key, [job, image, slug]] of Object.entries(props)) {
    const prop =
      CHIMNEY_CHASE_DELIVERY_CANDIDATES[
        key as keyof typeof CHIMNEY_CHASE_DELIVERY_CANDIDATES
      ]
    assert.deepEqual(prop, {
      path: `/images/arcade/save-the-plumber/props/${slug}.webp`,
      job,
      image,
    })
    assert.equal(
      PLUMBER_DELIVERY_ART[key as keyof typeof PLUMBER_DELIVERY_ART],
      prop,
    )
    assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  }
  // The rejected flue facade (83977) is never a delivery candidate.
  assert.ok(
    !Object.values(CHIMNEY_CHASE_DELIVERY_CANDIDATES).some(
      (c) => (c.job as number) === 83977,
    ),
  )
  assert.deepEqual(chimneyChaseArt('7-2'), {
    rooftops: keeper.path,
    bell: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseBellRoof.path,
    soot: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseSootCrest.path,
    lantern: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseRisingLantern.path,
    flue: CHIMNEY_CHASE_DELIVERY_CANDIDATES.chimneyChaseFlueFacade.path,
  })
  // The flue facade (retry 84022) spans the flue walls from the cap row to
  // the bottom of the walls, so it never covers the open hearth beneath.
  const flueSlot = chimneyFlueSlot()
  assert.equal(flueSlot.x, CHIMNEY_FLUE.left * TILE)
  assert.equal(flueSlot.y, CHIMNEY_FLUE.cap * TILE)
  assert.equal(flueSlot.w, (CHIMNEY_FLUE.right - CHIMNEY_FLUE.left + 1) * TILE)
  assert.equal(flueSlot.y + flueSlot.h, (CHIMNEY_FLUE.wallBottom + 1) * TILE)
  // The belfry stands on the bell roof, centred on the respite flag column.
  const bell = chimneyBellSlot()
  assert.equal(bell.x, (CHIMNEY_CHASE.bell + 0.5) * TILE)
  assert.equal(bell.y, chimneyRoofRow(CHIMNEY_CHASE.bell) * TILE)
  assert.equal(bell.h, CHIMNEY_BELL_HEIGHT)
  assert.ok(
    stage.spawns.some(
      (s) =>
        s.kind === 'checkpoint' &&
        s.col === CHIMNEY_CHASE.bell &&
        (s.row + 1) * TILE === bell.y,
    ),
  )
  assert.equal(chimneyChaseArt('7-1'), null)
  assert.equal(chimneyRooftopsFade('7-1', CHIMNEY_CHASE.from), null)
  assert.equal(neonRooftopsFade('7-2', CHIMNEY_CHASE.from), null)
  assert.equal(chimneyRooftopsFade('7-2', CHIMNEY_DISTRICT_START - 1), null)
  assert.equal(chimneyRooftopsFade('7-2', CHIMNEY_CHASE.to + 2), null)
  for (const col of [
    CHIMNEY_DISTRICT_START + 100,
    CHIMNEY_CHASE.from,
    CHIMNEY_CHASE.bell,
    CHIMNEY_FLUE.left,
  ]) {
    assert.deepEqual(chimneyRooftopsFade('7-2', col), {
      over: keeper.path,
      alpha: CHIMNEY_ROOFTOPS_ALPHA,
    })
  }
  const half = chimneyRooftopsFade(
    '7-2',
    CHIMNEY_DISTRICT_START + CHIMNEY_ROOFTOPS_FADE / 4,
  )
  assert.ok(half && half.alpha > 0 && half.alpha < CHIMNEY_ROOFTOPS_ALPHA)
}
