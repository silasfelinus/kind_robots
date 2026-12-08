// Save the Plumber 3-2 Rootcellar (conductor save-the-plumber t-040,
// GEN2-WORLDS.md 3-2: "Combine carrying with light: a moss lantern lights a
// short radius, and scale plates need fruit or Gurgle's weight"). Past the
// root tunnels the course grows east through lantern-lit cellars: root
// curtains withdraw from her lantern's light and creep back without it, the
// shelf room and the cider-barrel room each hold their own plate lock, the
// barrel room carries the mid checkpoint, a pitch-black alcove hides the Gear
// (found by the sound of a hare), the Test crosses crumbling roots with a
// lantern that dims in the damp, and Roots Wake grows roots wherever her
// lantern shines. Every beat is driven by real button frames: no teleport,
// fixture shortcut or injected clear.
import assert from 'node:assert/strict'
import {
  HARE_HEARING,
  HARE_THUMP_PERIOD,
  PlumberRun,
  ROOT_CRUMBLE_TICKS,
  ROOT_CURTAIN_CREEP,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  ROOTCELLAR,
  ROOTCELLAR_CURTAINS,
  SOLID_BLOCK,
  SOLID_EMPTY,
  SOLID_LEDGE,
  SOLID_SLUICE,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  carryInput,
  climbRootStair,
  climbRootsWake,
  crossTest,
  driveRootcellarMainRoute,
  ferryBarrels,
  findHareGear,
  finishCourse,
  frame,
  lanternAt,
  liftFrom,
  pilotUntil,
  setOn,
  standAt,
  travelCellar,
  walkTo,
  carryWalkLantern,
  ferryShelf,
} from './savePlumberRootcellarRoute'

const index = CAMPAIGN.findIndex((stage) => stage.code === '3-2')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const { walk, alcove, gear, shelf, gate, barrelRoom, test, wake, finale } =
  ROOTCELLAR
const centre = (col: number) => col * TILE + TILE / 2
const glyph = (col: number, row: number) => def.rows[row]![col]!
const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]!

// ---- The authored cellars -------------------------------------------------

assert.equal(def.name, 'Rootcellar')
assert.equal(stage.cols, 1120, 'the cellars run the course east to col 1120')
assert.ok(def.dark, 'the Rootcellar stays dark')
assert.deepEqual(def.rootCurtains, ROOTCELLAR_CURTAINS)
for (const curtain of ROOTCELLAR_CURTAINS)
  for (let row = curtain.top; row <= curtain.bottom; row++)
    assert.equal(solid(curtain.col, row), SOLID_BLOCK, 'curtains start shut')
assert.deepEqual(def.plateLocks, [shelf.lock, barrelRoom.lock])
assert.ok(def.crumblingRoots)
assert.deepEqual(def.lanternFlicker, test.flicker)
assert.deepEqual(def.ciderBarrels, barrelRoom.barrels)
assert.ok(WILDWATER_COURSE_CODES.includes('3-2'))
assert.equal(def.wildwater?.name, 'Roots Wake')
assert.deepEqual(def.wildwater?.rootsWake, wake.roots)
for (const root of wake.roots)
  for (let col = root.from; col <= root.to; col++)
    assert.equal(solid(col, root.row), SOLID_EMPTY, 'wake roots start unseen')
assert.equal(glyph(wake.lantern.col, wake.lantern.row), '{')

// Each plate sits in its lock's room, ahead of that room's sluice.
assert.equal(glyph(shelf.plate.col, shelf.plate.row), '_')
assert.equal(glyph(shelf.fruit.col, shelf.fruit.row), 'x')
for (const plate of barrelRoom.plates)
  assert.equal(glyph(plate.col, plate.row), '_')
for (const fruit of barrelRoom.fruits)
  assert.equal(glyph(fruit.col, fruit.row), 'x')
for (const { sluice, lock } of [shelf, barrelRoom]) {
  assert.ok(sluice.col >= lock.from && sluice.col <= lock.to)
  for (let row = sluice.top; row <= sluice.bottom; row++)
    assert.equal(solid(sluice.col, row), SOLID_SLUICE)
}
for (let col = barrelRoom.vat.from; col <= barrelRoom.vat.to; col++)
  assert.equal(solid(col, barrelRoom.vat.row), SOLID_WATER, 'the cider vat')
assert.equal(glyph(gate.checkpoint.col, gate.checkpoint.row), 'K')
assert.equal(glyph(test.checkpoint.col, test.checkpoint.row), 'K')
assert.equal(glyph(finale.goal.col, finale.goal.row), 'G')

// The Gear hides in a sealed alcove with no light of its own, behind a roof
// over the tunnel; a three-tile gap in that roof is the only way in.
assert.equal(glyph(gear.col, gear.row), '*')
assert.equal(def.hareAlcove?.hare.col, alcove.hare.col)
for (let col = alcove.from; col <= alcove.to; col++) {
  assert.notEqual(solid(col, alcove.top), SOLID_EMPTY, 'alcove ceiling')
  const gap = col >= walk.roofGap.from && col <= walk.roofGap.to
  assert.equal(solid(col, alcove.bottom) === SOLID_EMPTY, gap, 'alcove floor')
  for (let row = alcove.top; row <= alcove.bottom; row++)
    assert.notEqual(glyph(col, row), '{', 'no lantern inside the alcove')
}
for (let row = alcove.top + 1; row < alcove.bottom; row++) {
  assert.notEqual(solid(alcove.from, row), SOLID_EMPTY, 'alcove west wall')
  assert.notEqual(solid(alcove.to, row), SOLID_EMPTY, 'alcove east wall')
}

// The Test: a pit under the crumbling root spans, all inside the damp zone.
for (const span of test.spans)
  for (let col = span.from; col <= span.to; col++) {
    assert.ok(col >= test.flicker.from && col <= test.flicker.to)
    assert.equal(glyph(col, span.row), 'd', 'a crumbling root')
  }
for (let col = test.flicker.from; col < test.ledge; col++)
  assert.ok(
    test.spans.some(
      (span) => span.row === 21 && col >= span.from && col <= span.to,
    ) || solid(col, 21) === SOLID_EMPTY,
    'the pit under the roots',
  )

// ---- Real-input harness ---------------------------------------------------

const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
type Played = { cue: string; vols?: number[] }
const played: Played[] = []
const sound = {
  play(cue: string) {
    played.push({ cue })
  },
  playNotes(notes: { vol?: number }[]) {
    played.push({ cue: 'notes', vols: notes.map((note) => note.vol ?? 0) })
  },
}
const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound,
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
function press(run: PlumberRun, button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
function enterFromNode() {
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: index,
          node: '3-2',
          done: [...worldOne, ...worldTwo, '3-1'],
          score: 0,
          lives: 5,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, '3-2')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '3-2')
  return run
}
function stageRun(level: StageDef = def) {
  const run = new PlumberRun(options(), { customLevel: level })
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function waitForPlay(run: PlumberRun) {
  for (let i = 0; i < 600 && run.mode !== 'play'; i++) frame(run)
  assert.equal(run.mode, 'play')
}
const flagAt = (run: PlumberRun, col: number) =>
  run.checkpoints.find((flag) => Math.floor(flag.x / TILE) === col)

/** A canvas stand-in that records each fill with the style it used. */
function recordCanvas() {
  const fills: { style: string; x: number; y: number; w: number; h: number }[] =
    []
  const styles = new Set<string>()
  let fillStyle = ''
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        if (key === 'fillRect')
          return (x: number, y: number, w: number, h: number) =>
            fills.push({ style: fillStyle, x, y, w, h })
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle') fillStyle = String(value)
        if (key === 'fillStyle' || key === 'strokeStyle')
          styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  return { g, fills, styles }
}

// ---- The expert main route, from the map node -----------------------------

const main = enterFromNode()
const route = driveRootcellarMainRoute(main)
assert.equal(
  main.mode,
  'clear',
  'cleared at column ' + Math.round(main.hero.x / TILE),
)
assert.equal(main.clearedExit, 'normal')
assert.equal(main.deaths, 0, 'a clean expert run')
assert.ok(
  route.seconds >= 170 && route.seconds <= 200,
  `about three minutes (${route.seconds.toFixed(1)} s)`,
)
assert.ok(route.walk, 'lifted the walk lantern')
assert.deepEqual(
  { ...route.shelf, carriedFruit: !!route.shelf.carriedFruit },
  {
    onShelf: true,
    parted: true,
    carriedFruit: true,
    lockOpen: true,
    relit: true,
  },
  'shelf ferry: lantern parts the curtain, fruit weighs plate lock A',
)
assert.deepEqual(
  route.barrels,
  {
    parted: true,
    ferried: [true, true, true],
    lockOpen: true,
    relit: true,
    closedBehind: true,
  },
  'barrel room: three fruit up and down the barrels open plate lock B',
)
assert.ok(flagAt(main, gate.checkpoint.col)?.reached, 'barrel-room checkpoint')
assert.ok(flagAt(main, test.checkpoint.col)?.reached, 'the Test checkpoint')
assert.ok(route.test.parted, 'the lantern still parts the far curtain')
assert.ok(route.test.cracked > 0, 'roots crumbled behind her')
assert.ok(
  route.test.left > 0 && route.test.left < 0.6,
  'arrived with the lantern guttering',
)
assert.ok(route.test.relit, 'out of the damp it burns bright again')
const expertSeconds = route.seconds
for (let i = 0; i < 1200 && String(main.mode) !== 'map'; i++)
  main.update(emptyInput())
assert.equal(main.mode, 'map')
assert.ok(main.done.has('3-2'), 'the map records the clear')

// ---- Without a lantern the first curtain stays shut -----------------------

const dark = stageRun()
pilotUntil(dark, () => dark.hero.x >= centre(walk.lantern.col - 4))
for (let i = 0; i < 600; i++) frame(dark, ['right'], i % 40 === 0 ? ['a'] : [])
assert.equal(dark.heldFruit, null)
assert.ok(dark.hero.x < walk.curtains[0]!.col * TILE, 'blocked at the curtain')
assert.equal(dark.solidAt(walk.curtains[0]!.col, 20), SOLID_BLOCK)
{
  const { g, styles } = recordCanvas()
  dark.render(g)
  assert.ok(styles.has('#8a6238'), 'the shut curtain is drawn')
}

// ---- The hare's Gear ------------------------------------------------------

// From the tunnel her carried lantern would reach the Gear, yet the alcove
// is pitch black: the darkness rendering paints over it after the light.
const peek = stageRun()
carryWalkLantern(peek)
standAt(peek, ((walk.roofGap.from + walk.roofGap.to + 1) / 2) * TILE)
const heardBefore = peek.hareThumpsHeard
for (
  let i = 0;
  i <= HARE_THUMP_PERIOD && peek.hareThumpsHeard === heardBefore;
  i++
)
  frame(peek)
assert.equal(peek.hareThumpsHeard, heardBefore + 1, 'a thump within a beat')
{
  const { g, fills, styles } = recordCanvas()
  peek.render(g)
  const gx = centre(gear.col) - Math.round(peek.camera)
  const gy = centre(gear.row) - Math.round(peek.cameraY)
  const black = fills.filter(
    (fill) =>
      fill.style === 'rgb(4, 2, 9)' &&
      gx >= fill.x &&
      gx <= fill.x + fill.w &&
      gy >= fill.y &&
      gy <= fill.y + fill.h,
  )
  assert.ok(black.length, 'the pitch-black alcove covers the Gear')
  const after = fills.slice(fills.lastIndexOf(black.at(-1)!) + 1)
  assert.ok(
    !after.some(
      (fill) =>
        fill.w * fill.h > TILE * TILE &&
        gx >= fill.x &&
        gx <= fill.x + fill.w &&
        gy >= fill.y &&
        gy <= fill.y + fill.h,
    ),
    'nothing paints the Gear back in',
  )
  assert.ok(
    [...styles].some((style) => style.startsWith('rgba(200, 190, 255')),
    'the thump ripples in the dark',
  )
}

played.length = 0
const hare = stageRun()
const found = findHareGear(hare)
assert.ok(found.heard.length >= 3, 'she hears the hare along the tunnel')
for (let i = 1; i < found.heard.length; i++)
  assert.ok(
    found.heard[i]!.volume > found.heard[i - 1]!.volume,
    'louder as she closes in',
  )
assert.ok(found.heard[0]!.volume < 0.5 && found.heard.at(-1)!.volume > 0.7)
assert.ok(
  Math.abs(found.heard[0]!.col * TILE - centre(alcove.hare.col)) <=
    HARE_HEARING,
  'heard only within earshot',
)
const loudest = PLUMBER_ACTION_CUES.hareThump.notes[0]!.vol ?? 0.05
const thumps = played
  .filter((sound) => sound.cue === 'notes')
  .map((sound) => sound.vols![0]! / loudest)
assert.ok(thumps.length >= found.heard.length)
assert.ok(
  thumps.every((k) => k > 0.19 && k <= 1),
  'each thump is scaled by her distance',
)
assert.ok(Math.max(...thumps) > 0.7, 'loudest beneath the alcove')
assert.ok(found.passed, 'the lantern parted the first curtain')
assert.equal(found.climbed, walk.roofGap.row, 'up through the roof gap')
assert.ok(found.taken, 'the Gear is taken in the dark')
assert.equal(found.back, 21, 'and she drops back into the tunnel')

// ---- The damp: a carried lantern dims, and curtains ignore a dim one ------

{
  const zone = { from: 20, to: 44, ticks: 120 }
  const curtain = { col: 40, top: 17, bottom: 20 }
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: 60 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row === 20) {
      line[3] = '@'
      line[6] = '{'
      line[57] = 'G'
    }
    rows.push(line.join(''))
  }
  const damp = stageRun({
    code: '3-2',
    name: 'Damp lab',
    rows,
    dark: true,
    rootCurtains: [curtain],
    lanternFlicker: zone,
  })
  liftFrom(damp, 6)
  const lantern = damp.heldFruit!
  assert.ok(lantern.lantern)
  walkTo(damp, zone.from + 2)
  assert.ok(damp.lanternBurnLeft(lantern) < 1, 'the damp eats at the flame')
  played.length = 0
  for (let i = 0; i < zone.ticks; i++) frame(damp)
  assert.ok(damp.lanternDimmed(lantern), 'dimmed in the damp')
  assert.equal(damp.lanternBurnLeft(lantern), 0)
  assert.ok(
    played.some((sound) => sound.cue === 'warn'),
    'a guttering cue',
  )
  assert.ok(!damp.lanternLit(lantern.x, lantern.y - 8), 'no light left')
  for (let i = 0; i < 300; i++) frame(damp, ['right'])
  assert.equal(damp.solidAt(curtain.col, 20), SOLID_BLOCK, 'curtain stays shut')
  assert.ok(damp.hero.x < curtain.col * TILE)
  walkTo(damp, zone.from - 3)
  assert.equal(damp.lanternBurnLeft(lantern), 1, 'out of the damp it relights')
  assert.ok(damp.lanternLit(lantern.x, lantern.y - 8))
}

// ---- Plate locks are independent ------------------------------------------

{
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: 60 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row >= 14 && row <= 20) line[20] = line[50] = 'Z'
    if (row === 20) {
      line[3] = '@'
      line[8] = 'x'
      line[12] = '_'
      line[40] = '_'
      line[57] = 'G'
    }
    rows.push(line.join(''))
  }
  const level: StageDef = {
    code: '3-2',
    name: 'Plate lock lab',
    rows,
    plateLocks: [
      { from: 0, to: 29 },
      { from: 30, to: 59 },
    ],
  }
  const plates = stageRun(level)
  assert.deepEqual(plates.plateLockOpen, [false, false])
  liftFrom(plates, 8)
  setOn(plates, 12)
  assert.deepEqual(plates.plateLockOpen, [true, false], 'only lock A lifts')
  assert.ok(plates.sluiceOpenAt(20) && !plates.sluiceOpenAt(50))
  assert.equal(plates.solidAt(20, 18), SOLID_EMPTY)
  assert.equal(plates.solidAt(50, 18), SOLID_SLUICE)
  liftFrom(plates, 12)
  for (let i = 0; i < 10; i++) frame(plates)
  assert.deepEqual(plates.plateLockOpen, [false, false], 'lifted, it shuts')

  const pilot = new PlumberRun(options(), {
    customLevel: level,
    autopilot: true,
  })
  for (let i = 0; i < 80; i++) pilot.update(emptyInput())
  assert.deepEqual(pilot.plateLockOpen, [true, true], 'open for the autopilot')
}

// ---- Checkpoints, the Test's respawn and Roots Wake -----------------------

// She drops into the cider vat: death sends her back to the barrel room's
// checkpoint with every lantern and fruit home. She takes the gate's lantern
// and ferries the room again.
const again = stageRun()
carryWalkLantern(again)
ferryShelf(again)
pilotUntil(
  again,
  () => again.hero.x >= centre(barrelRoom.from - 2) && again.ground,
)
assert.ok(flagAt(again, gate.checkpoint.col)?.reached)
travelCellar(again, barrelRoom.vat.from - 2)
{
  const { g, styles } = recordCanvas()
  again.render(g)
  assert.ok(styles.has('rgba(196, 128, 46, 0.88)'), 'amber cider in the vat')
  assert.ok(styles.has('#7a4a26'), 'cider barrels are drawn')
}
for (let i = 0; i < 200 && again.mode === 'play'; i++) frame(again, ['right'])
assert.equal(again.mode, 'dying', 'the cider vat drowns her')
waitForPlay(again)
assert.equal(again.deaths, 1)
assert.equal(Math.floor(again.hero.x / TILE), gate.checkpoint.col)
assert.equal(again.heldFruit, null)
assert.equal(lanternAt(again, gate.lantern.col).state, 'resting')
assert.equal(lanternAt(again, gate.lantern.col).x, centre(gate.lantern.col))
assert.deepEqual(again.plateLockOpen, [false, false], 'plates reset')
liftFrom(again, gate.lantern.col)
const second = ferryBarrels(again)
assert.deepEqual(second.ferried, [true, true, true])
assert.ok(second.lockOpen && second.relit)
climbRootStair(again)
assert.ok(flagAt(again, test.checkpoint.col)?.reached)

// Without moving on, the roots give way under her.
const span = test.spans[0]!
let crumbled = false
walkTo(again, span.from + 2, 120)
for (let i = 0; i < 300 && String(again.mode) === 'play'; i++) {
  frame(again)
  for (let col = span.from; col <= span.to; col++)
    if (again.solidAt(col, span.row) === SOLID_EMPTY) crumbled = true
}
assert.ok(crumbled, `a root crumbles within ${ROOT_CRUMBLE_TICKS} ticks`)
assert.equal(again.mode, 'dying', 'and she falls into the pit')
waitForPlay(again)
assert.equal(again.deaths, 2)
assert.equal(Math.floor(again.hero.x / TILE), test.checkpoint.col)
const homeLantern = lanternAt(again, test.lantern.col)
assert.equal(homeLantern.state, 'resting', 'the Test lantern waits at home')
assert.equal(homeLantern.x, centre(test.lantern.col))
assert.equal(again.fragileIce.size, 0)
for (let col = span.from; col <= span.to; col++)
  assert.notEqual(again.solidAt(col, span.row), SOLID_EMPTY, 'roots regrown')
liftFrom(again, test.lantern.col)
const retry = crossTest(again)
assert.ok(retry.parted && retry.relit && retry.left > 0)
{
  const { g, styles } = recordCanvas()
  again.render(g)
  assert.ok(styles.has('#5a3f27'), 'crumbling roots are drawn as roots')
}

// Roots Wake: the tap, then roots grow under her lantern's light and wither
// behind it; she climbs them to the Pearl.
const climb = climbRootsWake(again)
assert.ok(climb.active, 'the tap wakes the roots')
assert.deepEqual(
  climb.stood,
  [...wake.roots.slice(0, 3).map((root) => root.row), 21],
  'up three grown roots; the fourth leads to the Pearl and withers away',
)
assert.ok(climb.grownAt[1]! > climb.grownAt[0]!, 'roots grow in the light')
assert.ok(climb.grownAt[3]! < climb.grownAt[2]!, 'and wither behind it')
assert.ok(climb.pearl, 'the Roots Wake Pearl')
assert.ok(again.pearls.has('3-2'))
assert.equal(again.wildwaterActive, false, 'Wildwater is spent')
for (const root of wake.roots)
  for (let col = root.from; col <= root.to; col++)
    assert.notEqual(again.solidAt(col, root.row), SOLID_LEDGE, 'roots withered')
for (let i = 0; i < 400; i++) frame(again, ['left'])
finishCourse(again)
assert.equal(again.mode, 'clear', 'she still reaches the goal valve')
assert.equal(again.deaths, 2)

// Roots grow only in lantern light: the tap without a lantern wakes nothing.
{
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: 60 }, () => '.')
    if (row >= 21) line.fill('#')
    if (row === 20) {
      line[3] = '@'
      line[30] = '{'
      line[57] = 'G'
    }
    rows.push(line.join(''))
  }
  const roots = [{ row: 17, from: 13, to: 16 }]
  const lab = stageRun({
    code: '3-2',
    name: 'Roots Wake lab',
    rows,
    dark: true,
    wildwater: {
      name: 'Roots Wake',
      tap: { col: 10, row: 21 },
      pearl: { col: 14, row: 5 },
      steps: [],
      rootsWake: roots,
    },
  })
  walkTo(lab, 10)
  frame(lab, [], ['x'])
  assert.ok(lab.wildwaterActive)
  for (let i = 0; i < 30; i++) frame(lab)
  for (let col = 13; col <= 16; col++)
    assert.equal(lab.solidAt(col, 17), SOLID_EMPTY, 'no light, no roots')
  {
    const { g, styles } = recordCanvas()
    lab.render(g)
    assert.ok(!styles.has('#6f8f3a'), 'unlit roots have no solid root art')
  }
  liftFrom(lab, 30, -1)
  walkTo(lab, 14)
  for (let col = 13; col <= 16; col++)
    assert.equal(lab.solidAt(col, 17), SOLID_LEDGE, 'the lantern grows them')
  {
    const { g, styles } = recordCanvas()
    lab.render(g)
    assert.ok(styles.has('#6f8f3a'), 'wake roots are drawn')
  }
  walkTo(lab, 40)
  for (let i = 0; i < 4; i++) frame(lab)
  for (let col = 13; col <= 16; col++)
    assert.equal(lab.solidAt(col, 17), SOLID_EMPTY, 'they withdraw in the dark')
}

// A curtain withdraws from her lantern and creeps shut once its light leaves.
{
  const creep = stageRun()
  carryWalkLantern(creep)
  const first = walk.curtains[0]!
  for (let i = 0; i < 400 && creep.solidAt(first.col, 20); i++)
    creep.update(carryInput(creep))
  assert.equal(creep.solidAt(first.col, 20), SOLID_EMPTY, 'it withdraws')
  walkTo(creep, first.col + 11)
  for (let i = 0; i <= ROOT_CURTAIN_CREEP; i++) frame(creep)
  assert.equal(creep.solidAt(first.col, 20), SOLID_BLOCK, 'shut behind her')
}

console.log(
  '3-2 Rootcellar real-input route:',
  JSON.stringify({
    seconds: Math.round(expertSeconds * 10) / 10,
    deaths: 0,
    testBurnLeft: Math.round(route.test.left * 100) / 100,
    hareThumps: found.heard.map((h) => Math.round(h.volume * 100) / 100),
    respawnRoute: { deaths: again.deaths, pearl: climb.pearl },
  }),
)
