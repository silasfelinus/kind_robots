// Real-input regression for Save the Plumber 5-3 Airship Sorting Yard
// (conductor save-the-plumber t-060, GEN2-WORLDS.md 5-3). The Gen-1 yard spine
// ends at two moored airships whose decks are nothing but cargo crates over
// open hulls, under a forced scroll: a crate holds her a moment, then falls
// away. Ship one's bow hatch drops into the cargo hold, where the Gear waits
// in a parcel that opens only on ship two's sorting bay, so she carries it
// over ship one's crates and across the sorting crane (the mid checkpoint,
// whose hook swings her over the gap). Cargo Rains Up (Wildwater) makes the
// crates fall upward, lifting her to a rigging walk and the Pearl. The Test is
// the final sorting chute: crate steps down under a hopper dropping cargo.
// Every check below plays real input frames.
import assert from 'node:assert/strict'
import {
  AIRSHIP,
  AIRSHIP_NODE_ID,
  AIRSHIP_SORTING_YARD,
  CAMPAIGN,
  GEAR_COURSE_CODES,
  TILE,
  WILDWATER_COURSE_CODES,
  WORLD_FIVE,
  enclosedPipeRooms,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { nodeBuilt, stageNode } from '../arcade/games/savePlumberOverworld'
import {
  HERO_HALF,
  HERO_TALL,
  PlumberRun,
  SORTING_CRATE_REST,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = AIRSHIP_SORTING_YARD
const modeOf = (run: PlumberRun): string => run.mode

// Wiring: node 5-3 plays the new course; the Gen-1 code stays its spine.
assert.equal(optionalCourseAtNode(AIRSHIP_NODE_ID), def)
assert.equal(optionalCourse('5-3'), undefined)
assert.equal(optionalCourse(def.code), def)
assert.equal(stageNode(def.code)?.id, AIRSHIP_NODE_ID)
assert.ok(nodeBuilt(stageNode(def.code)))
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))

// Layout: the Gen-1 spine, extended east into the airships.
const stage = parseStage(def)
const spine = parseStage(WORLD_FIVE.find((s) => s.code === '5-3')!)
assert.equal(stage.rows, spine.rows)
assert.ok(stage.cols > spine.cols + 200, 'the airships extend the Gen-1 spine')
for (let row = 0; row < spine.rows; row++)
  for (let col = 0; col < 430; col++) {
    const cell = spine.solid[row * spine.cols + col]
    assert.equal(stage.solid[row * stage.cols + col], cell, 'the spine is kept')
  }
const goals = stage.spawns.filter((s) => s.kind === 'goal')
assert.deepEqual(
  goals.map((g) => [g.col, g.row]),
  [[AIRSHIP.bin.goal, AIRSHIP.bin.row - 1]],
  'the only goal waits in the sorted-cargo bin; the yard goal is gone',
)
assert.equal(
  stage.spawns.filter((s) => s.kind === 'gear').length,
  0,
  'no loose Gear: it is sealed in the parcel',
)
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'checkpoint' &&
      s.col === AIRSHIP.crane.checkpoint &&
      s.row === AIRSHIP.crane.cab.row - 1,
  ),
  'the sorting crane cab is the mid checkpoint',
)
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row]),
  [
    [AIRSHIP.hatch.col, AIRSHIP.hatch.row],
    [AIRSHIP.hold.exit, AIRSHIP.hold.floor],
  ],
  'the bow hatch leads to the cargo hold',
)
assert.equal(enclosedPipeRooms(stage).length, 1, 'the hold is a sealed room')
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'heart' &&
      s.col > AIRSHIP.hold.left &&
      s.col < AIRSHIP.hold.left + AIRSHIP.hold.width,
  ),
  'the hold keeps a water heart',
)
assert.equal(def.autoScroll?.from, AIRSHIP.scroll.from)
assert.ok(def.autoScroll!.to > AIRSHIP.bin.goal, 'the scroll runs to the bin')
// Crates are the only floor: nothing solid under any crate run, down to the
// bottom of the world, except ship one's teaching catwalk.
const catwalk = AIRSHIP.catwalk
for (const run of AIRSHIP.crates)
  for (const left of run.cols)
    for (let col = left; col < left + 2; col++)
      for (let row = run.row; row < stage.rows; row++) {
        const taught =
          col >= catwalk.from && col <= catwalk.to && row >= catwalk.row - 2
        if (taught) continue
        assert.equal(
          stage.solid[row * stage.cols + col],
          0,
          `open air under the crate at ${left}, row ${row}`,
        )
      }

type Sounds = string[]
function freshRun(sounds: Sounds = []) {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: { play: (name: string) => sounds.push(name) },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function place(run: PlumberRun, col: number, row: number) {
  run.hero.x = col * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), row, `placed on row ${row}`)
}

type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
const stepper =
  (run: PlumberRun): Step =>
  (held, pressed) =>
    frame(run, held, pressed)

/** The farthest x the forced scroll lets her reach right now. */
function reach(run: PlumberRun): number {
  if (run.scrollRail === null) return Infinity
  return run.scrollRail + 480 - HERO_HALF - 14
}

/** Walk (no jump) to x = `col` tiles through `go`, then settle. */
function walk(run: PlumberRun, col: number, go: Step) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (run.mode !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 4 && run.mode === 'play'; i++) go()
  for (let i = 0; i < 40 && run.mode === 'play' && !run.ground; i++) go()
}

/** A full-height jump through `go`, steered toward x = `col` tiles. */
function leap(run: PlumberRun, col: number, row: number, go: Step): boolean {
  const x = col * TILE
  for (let i = 0; i < 160; i++) {
    if (run.mode !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 3 && run.mode === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Wait (standing) until the scroll lets her reach x = `col` tiles. */
function waitForView(run: PlumberRun, col: number, go: Step) {
  for (let i = 0; i < 2400 && run.mode === 'play'; i++) {
    if (reach(run) >= col * TILE) return
    go()
  }
}

type Landing = { col: number; row: number }
/** Each crate of a run as a landing, west to east (her feet over its middle). */
function crateLandings(...lefts: number[]): Landing[] {
  return lefts.map((left) => {
    const run = AIRSHIP.crates.find((r) =>
      (r.cols as readonly number[]).includes(left),
    )!
    return { col: left + 1, row: run.row }
  })
}

/**
 * Cross one crate run to the island beyond: from the island's east edge she
 * waits until the scroll shows the far island, then hops crate to crate
 * without stopping (each holds her only a moment), landing on `island`.
 */
function crossRun(
  run: PlumberRun,
  crates: Landing[],
  island: { from: number; row: number },
  go: Step,
  ready: () => boolean = () => true,
) {
  waitForView(run, island.from + 2, go)
  for (let i = 0; i < 2400 && run.mode === 'play' && !ready(); i++) go()
  for (const crate of crates) {
    const ok = leap(run, crate.col, crate.row, go)
    assert.ok(ok, `onto the crate at ${crate.col - 1}, row ${crate.row}`)
  }
  assert.ok(
    leap(run, island.from + 1.5, island.row, go),
    `onto the island at ${island.from}`,
  )
}

const island = (from: number) => AIRSHIP.islands.find((i) => i.from === from)!

/** Ship one, from its bow to the stern, through `go`. */
function sailShipOne(run: PlumberRun, go: Step) {
  walk(run, 452.4, go)
  crossRun(run, crateLandings(454, 457, 460), island(467), go)
  walk(run, 473.4, go)
  crossRun(run, crateLandings(475, 478, 481, 484, 487), island(490), go)
  walk(run, 496.4, go)
  crossRun(run, crateLandings(499, 502, 505, 508, 511), island(514), go)
  walk(run, 519.4, go)
  crossRun(run, crateLandings(521, 524, 527, 530), island(533), go)
  walk(run, 539.4, go)
}

/** Up to the crane cab, then ride its hook over to ship two's bow. */
function crossCrane(run: PlumberRun, go: Step) {
  const { cab, hook } = AIRSHIP.crane
  assert.ok(leap(run, cab.from + 1.5, cab.row, go), 'up to the crane cab')
  walk(run, cab.to + 0.3, go)
  const hookDeck = run.platforms.find((p) => p.trapeze)!
  const bow = island(AIRSHIP.bay.from)
  waitForView(run, bow.from + 2, go)
  // Wait for the hook to swing back west, and jump as it nears its end.
  for (let i = 0; i < 400 && run.mode === 'play'; i++) {
    const phase = run.tick % hook.period
    if (phase === hook.period * 0.75 - 38) break
    go()
  }
  const west = hook.col + 0.5 - hook.radius * Math.sin(0.4)
  assert.ok(
    leap(run, west, hook.row + hook.radius - 1, go) || run.riding === hookDeck,
    'onto the crane hook',
  )
  assert.equal(run.riding, hookDeck, 'she rides the hook')
  for (let i = 0; i < 400 && run.mode === 'play'; i++) {
    const phase = run.tick % hook.period
    if (phase === hook.period * 0.25 - 14) break
    const centre = hookDeck.x + hookDeck.w / 2
    go(
      Math.abs(run.hero.x - centre) > 3
        ? [run.hero.x < centre ? 'right' : 'left']
        : [],
    )
  }
  assert.ok(
    leap(run, bow.from + 1.5, bow.row, go),
    'off the hook onto ship two',
  )
}

// 1. Ship one: the crate deck gives way, the catwalk teaches, the hold opens.
{
  const sounds: Sounds = []
  const run = freshRun(sounds)
  place(run, 444.5, AIRSHIP.yard.row)
  const go = stepper(run)
  assert.ok(jumpTo(run, 448.5, 17), 'up the gangway onto the bow')
  assert.equal(run.scrollRail, null, 'the scroll waits for her to set off')

  // A crate holds her a moment, then drops her onto the keel catwalk.
  walk(run, 452.4, go)
  assert.ok(leap(run, 455, 17, go), 'onto the first crate')
  assert.notEqual(run.scrollRail, null, 'the forced scroll is under way')
  const creaks = run.sortingCrates[0]!.sorting!
  assert.equal(creaks.state, 'creak', 'the crate creaks under her')
  for (let i = 0; i < SORTING_CRATE_REST - 8; i++) go()
  assert.equal(feetRow(run), 17, 'it holds her a moment')
  for (let i = 0; i < 60; i++) go()
  assert.equal(run.cratesFallen, 1, 'then it falls away')
  assert.equal(feetRow(run), catwalk.row, 'the keel catwalk catches her')
  // Back up the climb and on to the next island.
  walk(run, 465.6, go)
  assert.ok(leap(run, 465.6, AIRSHIP.climb.row, go), 'up the climb')
  assert.ok(leap(run, 468.5, 17, go), 'back up to the deck')
  // The crane restocks the slot.
  for (let i = 0; i < 160; i++) go()
  assert.equal(creaks.state, 'rest', 'the crane restocks the empty slot')
  assert.equal(run.deaths, 0)
  console.log('Airship Sorting Yard: a crate held her, fell, and was restocked')
}

const parcelOf = (run: PlumberRun) => run.fruits.find((fruit) => fruit.parcel)

/** Walk to x = `col` tiles and come to a stop within a few pixels of it. */
function stand(run: PlumberRun, col: number, go: Step) {
  const x = col * TILE
  for (let tries = 0; tries < 8; tries++) {
    for (
      let i = 0;
      i < 900 && Math.abs(run.hero.x + run.hero.vx * 3 - x) > 3;
      i++
    )
      go([run.hero.x < x ? 'right' : 'left'])
    for (let i = 0; i < 12; i++) go()
    if (Math.abs(run.hero.x - x) <= 4) return
  }
}

/** Stand on a pipe and press Down. */
function useDoor(run: PlumberRun, col: number, go: Step) {
  stand(run, col + 0.5, go)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

/** Turn to face `dir` without leaving the spot. */
function face(run: PlumberRun, dir: 'left' | 'right', go: Step) {
  go([dir])
  for (let i = 0; i < 6; i++) go()
}

/**
 * From the bow: down the hatch into the cargo hold, up the crate stacks to
 * the parcel, lift it, and carry it back out through the pipe to the bow.
 */
function fetchParcel(run: PlumberRun, go: Step) {
  const hold = AIRSHIP.hold
  useDoor(run, AIRSHIP.hatch.col, go)
  assert.equal(feetRow(run), hold.floor, 'down in the cargo hold')
  assert.ok(
    run.hero.x > hold.left * TILE &&
      run.hero.x < (hold.left + hold.width) * TILE,
  )
  walk(run, hold.left + 5.5, go)
  assert.ok(leap(run, hold.left + 7.5, 16, go), 'up the low crate stack')
  assert.ok(leap(run, hold.left + 12.2, 14, go), 'up the tall crate stack')
  face(run, 'left', go)
  assert.equal(run.heldFruit, null)
  go([], ['x'])
  assert.equal(run.heldFruit, parcelOf(run), 'she lifts the Gear parcel')
  assert.ok(leap(run, hold.left + 7.5, 16, go), 'back down onto the low stack')
  walk(run, hold.left + 5.5, go)
  assert.equal(feetRow(run), hold.floor)
  useDoor(run, hold.exit, go)
  assert.equal(feetRow(run), AIRSHIP.hatch.row, 'back up on the bow')
  assert.equal(run.heldFruit, parcelOf(run), 'still carrying the parcel')
}

// 2. Secret: the Gear is in a parcel from the hold, and opens only on ship
// two's sorting bay, so she carries it off ship one, over the crane, onto it.
{
  const sounds: string[] = []
  const run = freshRun(sounds)
  const go = stepper(run)
  place(run, 447.5, AIRSHIP.hatch.row)
  const tokens = run.tokens
  const hearts = (run.hearts = 1)
  fetchParcel(run, go)
  assert.ok(run.tokens >= tokens + 3, 'the hold keeps tokens on its stacks')
  assert.equal(run.hearts, hearts, 'the water heart is off her climb')
  assert.equal(run.gear, null, 'no Gear is loose in the course')

  // Set down on ship one, it stays shut; she picks it up again.
  face(run, 'left', go)
  go(['down'], ['x'])
  for (let i = 0; i < 20; i++) go()
  assert.equal(parcelOf(run)?.state, 'resting')
  assert.equal(run.parcelDelivered, false, 'ship one is not its address')
  assert.equal(run.gear, null)
  go([], ['x'])
  assert.equal(run.heldFruit, parcelOf(run))

  sailShipOne(run, go)
  assert.equal(run.heldFruit, parcelOf(run), 'carried across ship one')
  crossCrane(run, go)
  assert.equal(run.heldFruit, parcelOf(run), 'carried over the crane')
  walk(run, AIRSHIP.bay.from + 3.5, go)
  face(run, 'right', go)
  go(['down'], ['x'])
  for (let i = 0; i < 10; i++) go()
  assert.ok(run.parcelDelivered, 'set down on the sorting bay, it opens')
  assert.equal(parcelOf(run), undefined)
  // Read through a call: the null checks above narrowed run.gear.
  const gear = () => run.gear
  for (let i = 0; i < 30 && !gear()?.taken; i++) go(['right'])
  assert.ok(gear()?.taken, 'the Golden Gear from the parcel is hers')
  assert.ok(run.gears.has(def.code))
  assert.equal(run.deaths, 0)
  console.log(
    `Airship Sorting Yard Gear: parcel carried from the hold over ${run.cratesFallen} falling crates and the crane hook`,
  )
}

// 2b. Overboard, the parcel turns up in the hold again; it never opens there.
{
  const run = freshRun()
  const go = stepper(run)
  place(run, 447.5, AIRSHIP.hatch.row)
  fetchParcel(run, go)
  walk(run, 451.4, go)
  for (const crate of crateLandings(454, 457, 460))
    assert.ok(leap(run, crate.col, crate.row, go))
  assert.ok(leap(run, 468.5, 17, go))
  walk(run, 473.4, go)
  face(run, 'right', go)
  go([], ['x'])
  for (let i = 0; i < 120; i++) go()
  const parcel = parcelOf(run)!
  assert.equal(parcel.state, 'resting')
  assert.equal(parcel.x, (AIRSHIP.parcel.col + 0.5) * TILE, 'home in the hold')
  assert.equal(parcel.y, AIRSHIP.parcel.row * TILE)
  assert.equal(run.parcelDelivered, false)
}

// 3. Mid: the sorting crane. Its cab is the checkpoint, its hook the only way
// over the gap, and a fall there is a real drop back to the cab.
{
  const run = freshRun()
  const go = stepper(run)
  place(run, AIRSHIP.islands[4]!.from + 2.5, 17)
  walk(run, 539.4, go)
  // No running jump from the cab reaches ship two.
  {
    const probe = freshRun()
    const pgo = stepper(probe)
    place(probe, AIRSHIP.crane.cab.from + 1.5, AIRSHIP.crane.cab.row)
    for (let i = 0; i < 400 && probe.mode === 'play'; i++)
      pgo(i < 30 || probe.ground ? ['right', 'b'] : ['right', 'b', 'a'], [])
    assert.ok(
      probe.mode !== 'play' || feetRow(probe) !== AIRSHIP.bay.row,
      'ship two is out of jumping reach from the cab',
    )
  }
  crossCrane(run, go)
  const cab = run.checkpoints.find(
    (c) => Math.abs(c.x - (AIRSHIP.crane.checkpoint + 0.5) * TILE) < TILE,
  )!
  assert.ok(cab.reached, 'the crane cab checkpoint is reached')
  assert.equal(feetRow(run), AIRSHIP.bay.row, 'the hook set her on ship two')
  assert.equal(run.deaths, 0)
}
{
  const run = freshRun()
  const go = stepper(run)
  place(run, AIRSHIP.crane.checkpoint + 0.5, AIRSHIP.crane.cab.row)
  walk(run, AIRSHIP.crane.cab.to + 0.6, go)
  for (let i = 0; i < 300 && run.mode === 'play'; i++) go(['right'])
  assert.notEqual(modeOf(run), 'play', 'off the cab is a fall to her death')
  for (let i = 0; i < 300 && modeOf(run) !== 'play'; i++) go()
  assert.equal(run.deaths, 1)
  assert.equal(feetRow(run), AIRSHIP.crane.cab.row, 'back at the crane cab')
  assert.ok(
    Math.abs(run.hero.x - (AIRSHIP.crane.checkpoint + 0.5) * TILE) < TILE,
  )
  for (const p of run.sortingCrates)
    assert.equal(p.sorting!.state, 'rest', 'every crate is back in its slot')
  crossCrane(run, go)
  assert.equal(run.deaths, 1, 'and she crosses after the respawn')
}

/** Step off the foremast's east edge and brake onto the keel ledge's tap. */
function dropToLedge(run: PlumberRun, go: Step) {
  const wild = AIRSHIP.wildwater
  walk(run, AIRSHIP.islands[6]!.to + 0.4, go)
  for (let i = 0; i < 40 && run.ground; i++) go(['right'])
  for (let i = 0; i < 60 && !run.ground; i++) go(['left'])
  assert.equal(feetRow(run), wild.ledge.row, 'down on the keel ledge')
  stand(run, wild.tap.col + 0.5, go)
}

// 4. Wildwater, Cargo Rains Up: crates fall upward to the rigging walk and
// the Pearl. Without it the same crate drops into the sky.
{
  const wild = AIRSHIP.wildwater
  const foremast = AIRSHIP.islands[6]!
  const probe = freshRun()
  place(probe, foremast.from + 3.5, foremast.row)
  for (let col = wild.walk.from; col <= wild.walk.to; col++)
    assert.equal(probe.solidAt(col, wild.walk.row), 0, 'no walk without it')
  // From the deck, even a Springstep leap falls short of the rigging walk.
  probe.power = 'springstep'
  walkTo(probe, foremast.to - 0.5)
  let highest = Infinity
  for (let i = 0; i < 60; i++) {
    frame(probe, ['a', 'right'], i ? [] : ['a'])
    highest = Math.min(highest, probe.hero.y + HERO_TALL)
  }
  assert.ok(highest > wild.walk.row * TILE + 8, 'the walk is out of reach')

  const sounds: string[] = []
  const run = freshRun(sounds)
  const go = stepper(run)
  place(run, foremast.from + 3.5, foremast.row)
  dropToLedge(run, go)
  assert.equal(feetRow(run), wild.tap.row)
  go([], ['x'])
  assert.ok(run.wildwaterActive, 'the tap turns Cargo Rains Up on')
  for (let col = wild.walk.from; col <= wild.walk.to; col++)
    assert.ok(run.solidAt(col, wild.walk.row) > 0, 'the rigging walk unfurls')
  const rung = AIRSHIP.crates.find((r) => r.ceiling === wild.walk.row)!
  assert.ok(leap(run, rung.cols[0] + 1, rung.row, go), 'up onto the crate')
  const lift = run.riding!
  assert.ok(lift.sorting, 'standing on a sorting crate')
  for (let i = 0; i < 200 && lift.sorting!.state !== 'lodged'; i++) go()
  assert.equal(lift.sorting!.state, 'lodged', 'it fell upward and lodged')
  assert.equal(run.riding, lift, 'carrying her with it')
  assert.equal(feetRow(run), wild.walk.row, 'up to the rigging walk')
  assert.equal(run.cratesRisen, 1)
  walk(run, wild.pearl.col + 0.5, go)
  for (let i = 0; i < 30 && run.wildwaterActive; i++) go()
  assert.equal(run.wildwaterActive, false, 'the Pearl ends the Wildwater')
  assert.ok(run.pearls.has(def.code), 'the Pearl is kept')
  for (let i = 0; i < 90 && !run.ground; i++) go()
  assert.equal(
    feetRow(run),
    AIRSHIP.islands[7]!.row,
    'down on the mainmast deck',
  )
  assert.equal(run.deaths, 0)

  // The same crate without the Wildwater falls into the sky.
  const plain = freshRun()
  const pgo = stepper(plain)
  place(plain, foremast.from + 3.5, foremast.row)
  dropToLedge(plain, pgo)
  assert.ok(leap(plain, rung.cols[0] + 1, rung.row, pgo))
  for (let i = 0; i < 160 && plain.mode === 'play'; i++) pgo()
  assert.equal(plain.cratesFallen, 1, 'a plain crate drops away')
  assert.equal(plain.cratesRisen, 0)
  console.log(
    'Airship Sorting Yard Wildwater: Cargo Rains Up lifted her to the Pearl',
  )
}

/** Every tick ahead until the cargo drop over column `col` next falls. */
function nextDrop(run: PlumberRun, col: number) {
  const cargo = run.cargo.find((c) => Math.abs(c.x - (col + 0.5) * TILE) < 1)!
  return (240 - run.cargoPhase(cargo)) % 240
}

/** Ship two's last runs and the final sorting chute, to the goal. */
function sailShipTwoAft(run: PlumberRun, go: Step) {
  crossRun(run, crateLandings(615, 618, 621, 624, 627), island(630), go)
  walk(run, 636.4, go)
  crossRun(run, crateLandings(638, 641, 644, 647), island(650), go)
  walk(run, 656.4, go)
}

/**
 * The Test: down the sorting chute in two legs, each set off just after the
 * hopper's drop over that leg has fallen past, crate to crate to the bin.
 */
function runChute(run: PlumberRun, go: Step) {
  const { drops, baffle } = AIRSHIP.chute
  crossRun(
    run,
    crateLandings(658, 661, 664, 667),
    { from: baffle.from, row: baffle.row },
    go,
    () => nextDrop(run, drops[0]) === 160,
  )
  walk(run, baffle.to + 0.4, go)
  waitForView(run, AIRSHIP.bin.goal, go)
  for (let i = 0; i < 300 && nextDrop(run, drops[1]) !== 170; i++) go()
  for (const crate of crateLandings(675, 678, 681))
    assert.ok(leap(run, crate.col, crate.row, go), `chute crate ${crate.col}`)
  assert.ok(leap(run, AIRSHIP.bin.from + 1.5, AIRSHIP.bin.row, go), 'the bin')
  for (let i = 0; i < 400 && run.mode === 'play'; i++) go(['right'])
}

/** Ship two from its bow to the goal, skipping the tap. */
function sailShipTwo(run: PlumberRun, go: Step) {
  walk(run, AIRSHIP.bay.to + 0.4, go)
  crossRun(run, crateLandings(573, 576, 579, 582), island(585), go)
  walk(run, 591.4, go)
  crossRun(run, crateLandings(594, 597, 600, 603), island(606), go)
  walk(run, 613.4, go)
  sailShipTwoAft(run, go)
  runChute(run, go)
}

// 5. The Test: the final sorting chute under the hopper's cargo drops.
{
  const run = freshRun()
  const falls = new Set<number>()
  const go: Step = (held, pressed) => {
    frame(run, held, pressed)
    for (const cargo of run.cargo)
      if (cargo.state === 'fall' && cargo.y > 4 * TILE) falls.add(cargo.x)
  }
  place(run, AIRSHIP.islands[9]!.from + 2.5, AIRSHIP.islands[9]!.row)
  walk(run, 656.4, go)
  const hits = run.hearts
  runChute(run, go)
  assert.equal(falls.size, 2, 'both hopper drops fell while she ran the chute')
  assert.equal(modeOf(run), 'clear', 'the bin goal clears the course')
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, hits, 'untouched by the falling cargo')
  console.log('Airship Sorting Yard Test: down the sorting chute untouched')
}

// 6. Connected clear from the map: the predictive pilot plays the Gen-1
// yard, then ordinary input sails both airships, rides the crane hook and
// runs the sorting chute to the bin.
{
  const index = CAMPAIGN.findIndex((course) => course.code === '5-3')
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: AIRSHIP_NODE_ID,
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
  let ticks = 0
  const go: Step = (held = [], pressed = []) => {
    frame(full, held, pressed)
    if (modeOf(full) === 'play') ticks++
  }
  go([], ['start'])
  for (let i = 0; i < 6 && modeOf(full) !== 'play'; i++) {
    go([], ['a'])
    for (let t = 0; t < 240 && modeOf(full) !== 'play'; t++) go()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 5-3 plays Airship Sorting Yard')
  const pilot = full as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  while (
    modeOf(full) === 'play' &&
    full.hero.x < 436 * TILE &&
    ticks < 60 * 200
  ) {
    full.update(pilot.pilotInput())
    ticks++
  }
  assert.equal(full.deaths, 0, 'the pilot plays the yard unhurt')
  const yardTicks = ticks
  walk(full, 444.5, go)
  assert.ok(leap(full, 448.5, AIRSHIP.hatch.row, go), 'up onto the bow')
  sailShipOne(full, go)
  crossCrane(full, go)
  sailShipTwo(full, go)
  assert.equal(full.mode, 'clear', 'Airship Sorting Yard cleared from the map')
  assert.ok(full.cleared.includes(def.code))
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `Airship Sorting Yard connected route: ${(ticks / 60).toFixed(2)} s (yard ${(yardTicks / 60).toFixed(2)} s), ${stage.cols} columns, ${full.cratesFallen} crates fell under her`,
  )
  // The listed exit: the bin goal is the normal exit, which marks node 5-3
  // done on the map (the beat sheet gives this course no Bypass Valve).
  assert.equal(def.secretExit, undefined)
  for (let i = 0; i < 900 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has(AIRSHIP_NODE_ID), 'node 5-3 is cleared on the map')
}

console.log('Save the Plumber Airship Sorting Yard: ok')
