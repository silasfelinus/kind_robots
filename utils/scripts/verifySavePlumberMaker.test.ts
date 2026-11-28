import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  MAKER_BEST_LIMIT,
  MAKER_TIME_KEY,
  formatMakerTime,
  readMakerTimes,
  shouldSaveMakerTime,
} from '../arcade/games/savePlumberMakerTrial'
import { emptyInput } from '../arcade/types'
import {
  MAKER_GROUPS,
  MAKER_MAX_COLS,
  MAKER_MIN_ROWS,
  MAKER_MAX_ROWS,
  resizeMakerLevel,
  MAKER_SAVE_KEY,
  MAKER_TILES,
  makerRectangle,
  makerFloodFill,
  makerCopy,
  makerMirrorStamp,
  makerPaste,
  makerTemplate,
  decodeMakerLevel,
  encodeMakerLevel,
  makerId,
  newMakerLevel,
  paintMakerTile,
  makerBrushCells,
  toMakerStage,
  validateMakerLevel,
} from '../arcade/games/savePlumberMaker'
import {
  MAKER_REPLAY_MAX_FRAMES,
  makerReplayRandom,
  packMakerReplayFrame,
  unpackMakerReplayFrame,
} from '../arcade/games/savePlumberMakerReplay'
import {
  GIANT_FOES,
  SOLID_ICE,
  SOLID_FRAGILE_ICE,
  SOLID_GATE,
  SOLID_SNOWBANK,
  SOLID_WATER,
  STAGE_GLYPHS,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  createSavePlumberPreview,
  orbitingDebrisPosition,
  solarGustPhase,
} from '../arcade/games/savePlumberPreview'

const source = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

const supported = new Set(STAGE_GLYPHS)
assert.deepEqual(
  [...MAKER_TILES].sort(),
  [...supported].sort(),
  'Every parser symbol must be available in the Maker, including every new runtime mechanic',
)
assert.equal(MAKER_GROUPS.length, 8)
assert.ok(
  MAKER_GROUPS.every((group) =>
    group.tiles.every((tile) => tile.icon && tile.label),
  ),
)
assert.ok(
  !MAKER_SAVE_KEY.includes('arcade:saves'),
  'Maker must use its own storage namespace',
)

const makerStoreSource = source('../../stores/savePlumberMakerStore.ts')
const settingsHandler = makerStoreSource.match(
  /function updateSettings\([\s\S]*?\n\s+function newDraft\(/,
)?.[0]
assert.ok(settingsHandler, 'Maker settings handler must exist')
assert.ok(
  settingsHandler.indexOf('validateMakerLevel') <
    settingsHandler.indexOf('pushUndo()'),
  'Invalid settings must not create undo history before validation',
)
assert.match(settingsHandler, /JSON\.stringify\(next\) === JSON\.stringify/)
assert.match(settingsHandler, /catch \(cause\)/)

const initial = newMakerLevel()
assert.equal(initial.rows.length, 24)
assert.equal(initial.rows[0]!.length, 64)
assert.equal(parseStage(toMakerStage(initial)).start.col, 3)
assert.equal((initial.rows.join('').match(/G/g) ?? []).length, 1)
assert.deepEqual(validateMakerLevel(initial), initial)

const brushCases = [
  [
    { x: 2, y: 5 },
    { x: 17, y: 5 },
  ],
  [
    { x: 17, y: 5 },
    { x: 2, y: 5 },
  ],
  [
    { x: 8, y: 2 },
    { x: 8, y: 19 },
  ],
  [
    { x: 4, y: 4 },
    { x: 18, y: 11 },
  ],
  [
    { x: 18, y: 11 },
    { x: 4, y: 4 },
  ],
  [
    { x: 8, y: 8 },
    { x: 8, y: 8 },
  ],
] as const
for (const [from, to] of brushCases) {
  const cells = makerBrushCells(from, to)
  assert.deepEqual(cells[0], from)
  assert.deepEqual(cells.at(-1), to)
  assert.equal(
    cells.length,
    Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) + 1,
  )
  for (let i = 1; i < cells.length; i++) {
    const previous = cells[i - 1]!
    const current = cells[i]!
    assert.equal(
      Math.max(
        Math.abs(current.x - previous.x),
        Math.abs(current.y - previous.y),
      ),
      1,
      'fast pointer movement leaves no skipped cells',
    )
  }
}
let brushLevel = initial
for (const cell of makerBrushCells({ x: 10, y: 8 }, { x: 25, y: 8 }))
  brushLevel = paintMakerTile(brushLevel, cell.x, cell.y, '#')
assert.equal(brushLevel.rows[8]!.slice(10, 26), '#'.repeat(16))
assert.deepEqual(validateMakerLevel(brushLevel), brushLevel)
assert.match(
  source('../../components/arcade/plumber-level-maker.vue'),
  /makerBrushCells\(dragStart \?\? next, next\)/,
)

for (const cols of [32, 33, 64, MAKER_MAX_COLS]) {
  const level = newMakerLevel(cols)
  assert.equal(level.rows[0]!.length, cols)
  assert.deepEqual(decodeMakerLevel(encodeMakerLevel(level)), level)
  assert.equal(
    makerId(level),
    makerId(decodeMakerLevel(encodeMakerLevel(level))),
  )
}
const scroll = validateMakerLevel({
  ...initial,
  autoScroll: { from: 16, to: 40, speed: 1.25 },
})
assert.equal('autoScroll' in initial, false)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(scroll)), scroll)
assert.notEqual(makerId(scroll), makerId(initial))
assert.deepEqual(toMakerStage(scroll).autoScroll, scroll.autoScroll)
assert.equal(
  'autoScroll' in validateMakerLevel({ ...scroll, autoScroll: undefined }),
  false,
)
for (const autoScroll of [
  null,
  [],
  { from: -1, to: 40, speed: 1 },
  { from: 16, to: 16, speed: 1 },
  { from: 16, to: 63, speed: 1 },
  { from: 16.5, to: 40, speed: 1 },
  { from: 16, to: 40, speed: '1' },
  { from: 16, to: 40, speed: 0 },
  { from: 16, to: 40, speed: Infinity },
  { from: 16, to: 40, speed: 3 },
])
  assert.throws(() => validateMakerLevel({ ...initial, autoScroll }), /scroll/)
const expandedScroll = resizeMakerLevel(scroll, 80, 32)
assert.deepEqual(expandedScroll.autoScroll, scroll.autoScroll)
const scrollRun = () =>
  createSavePlumberPreview(
    {
      rng: () => 0.5,
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: toMakerStage(decodeMakerLevel(encodeMakerLevel(scroll))) },
  )
const scrolling = scrollRun()
const runRight = emptyInput()
runRight.held.right = true
for (let i = 0; i < 160 && scrolling.scrollRail === null; i++)
  scrolling.update(runRight)
assert.notEqual(scrolling.scrollRail, null, 'camera starts on entering rail')
const railStart = scrolling.scrollRail!
for (let i = 0; i < 20; i++) scrolling.update(runRight)
assert.ok(scrolling.scrollRail! >= railStart + 20, 'camera advances')
for (let i = 0; i < 500 && scrolling.scrollRail !== null; i++)
  scrolling.update(runRight)
assert.equal(scrolling.scrollRail, null, 'camera releases at end column')
assert.equal(scrolling.mode, 'play')
assert.ok(scrolling.hero.x >= 40 * 16)
assert.equal(scrolling.lives, 3)
assert.equal(scrolling.save, undefined)
const stalled = scrollRun()
for (let i = 0; i < 160 && stalled.scrollRail === null; i++)
  stalled.update(runRight)
assert.notEqual(stalled.scrollRail, null)
for (let i = 0; i < 500 && stalled.mode === 'play'; i++)
  stalled.update(emptyInput())
assert.equal(stalled.mode, 'dying', 'falling behind the camera is dangerous')

const unicode = validateMakerLevel({
  ...initial,
  title: 'The ♡ of Moonlight',
  author: 'Möbius',
  dark: true,
  theme: 7,
})
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(unicode)), unicode)
assert.notEqual(makerId(unicode), makerId(initial))

const giants = MAKER_GROUPS.find((group) => group.name === 'Giants')
assert.equal(giants?.tiles.length, Object.keys(GIANT_FOES).length)
assert.equal(giants?.tiles.length, 14)
for (const [glyph, kind] of Object.entries(GIANT_FOES)) {
  const variant = paintMakerTile(initial, 9, 20, glyph)
  const parsed = parseStage(toMakerStage(variant))
  assert.ok(
    parsed.spawns.some(
      (spawn) => spawn.col === 9 && spawn.kind === kind && spawn.giant,
    ),
  )
  const playable = createSavePlumberPreview(
    {
      rng: () => 0.5,
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: toMakerStage(variant) },
  )
  assert.ok(
    playable.foes.some(
      (foe) => foe.kind === kind && foe.giant && foe.giantHits === 0,
    ),
  )
  assert.equal(playable.save, undefined)
}
const longer = resizeMakerLevel(initial, 72, 24)
assert.equal(longer.rows[0]!.length, 72)
assert.equal(
  longer.rows[23]!.slice(64),
  '#'.repeat(8),
  'Extending width continues the original ground',
)
assert.equal(parseStage(toMakerStage(longer)).start.col, 3)
const taller = resizeMakerLevel(longer, 72, 32)
assert.equal(taller.rows.length, 32)
assert.equal(parseStage(toMakerStage(taller)).start.row, 28)
assert.deepEqual(
  resizeMakerLevel(taller, 64, 24),
  initial,
  'Unused extension can be removed without losing authored tiles',
)
const tallPlayed = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(taller) },
)
assert.equal(tallPlayed.stage.rows, 32)
assert.equal(tallPlayed.stage.cols, 72)
assert.equal(tallPlayed.save, undefined)
assert.equal(
  resizeMakerLevel(initial, 64, MAKER_MIN_ROWS).rows.length,
  MAKER_MIN_ROWS,
)
assert.equal(
  resizeMakerLevel(initial, 64, MAKER_MAX_ROWS).rows.length,
  MAKER_MAX_ROWS,
)
assert.throws(() => resizeMakerLevel(initial, 24, 24), /width/)
assert.throws(() => resizeMakerLevel(initial, 64, 60), /height/)
assert.throws(() => resizeMakerLevel(initial, 48, 24), /right edge/)
assert.throws(
  () => resizeMakerLevel(paintMakerTile(initial, 7, 0, 'p'), 64, 16),
  /top/,
)
const editedEdge = paintMakerTile(longer, 71, 18, 'p')
assert.throws(() => resizeMakerLevel(editedEdge, 64, 24), /right edge/)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(taller)), taller)

const built = makerRectangle(initial, { x1: 10, y1: 17, x2: 14, y2: 19 }, 'B')
assert.equal(built.rows[17]!.slice(10, 15), 'BBBBB')
assert.equal(
  initial.rows[17]![10],
  '.',
  'rectangle must not mutate an earlier state',
)
assert.throws(
  () => makerRectangle(initial, { x1: 10, y1: 17, x2: 11, y2: 17 }, '@'),
  /one tile/,
)
const hollow = paintMakerTile(built, 12, 18, '.')
const filled = makerFloodFill(hollow, 12, 18, 'f')
assert.equal(filled.rows[18]![12], 'f')
assert.equal(filled.rows[18]![11], 'B')
assert.equal(makerFloodFill(filled, 12, 18, 'f'), filled)
assert.throws(() => makerFloodFill(initial, -1, 0, 'B'), /inside/)
const stamp = makerCopy(filled, { x1: 10, y1: 17, x2: 14, y2: 19 })
assert.equal(stamp.width, 5)
assert.equal(stamp.height, 3)
const stamped = makerPaste(filled, 22, 15, stamp)
assert.equal(stamped.rows[16]!.slice(22, 27), 'BBfBB')
assert.equal(filled.rows[16]![22], '.')
assert.throws(() => makerPaste(initial, 63, 23, stamp), /does not fit/)
const directionalStamp = {
  width: 6,
  height: 2,
  rows: ['/<>\\B.', 'p=o...'],
}
const mirrored = makerMirrorStamp(directionalStamp)
assert.deepEqual(mirrored.rows, ['.B/<>\\', '...o=p'])
assert.deepEqual(makerMirrorStamp(mirrored), directionalStamp)
assert.deepEqual(directionalStamp.rows, ['/<>\\B.', 'p=o...'])
const mirroredCourse = makerPaste(initial, 20, 15, mirrored)
assert.equal(mirroredCourse.rows[15]!.slice(20, 26), '.B/<>\\')
assert.equal(initial.rows[15]!.slice(20, 26), '......')
assert.deepEqual(
  decodeMakerLevel(encodeMakerLevel(mirroredCourse)),
  mirroredCourse,
)
assert.throws(() => makerPaste(initial, 63, 15, mirrored), /does not fit/)
const overlayBase = makerRectangle(
  initial,
  { x1: 20, y1: 15, x2: 25, y2: 16 },
  'B',
)
const overlay = makerPaste(overlayBase, 20, 15, mirrored, true)
assert.equal(overlay.rows[15]!.slice(20, 26), 'BB/<>\\')
assert.equal(overlay.rows[16]!.slice(20, 26), 'BBBo=p')
assert.equal(overlayBase.rows[15]!.slice(20, 26), 'BBBBBB')
const solidStamp = makerPaste(overlayBase, 20, 15, mirrored)
assert.equal(solidStamp.rows[15]!.slice(20, 26), '.B/<>\\')
const emptyStamp = { width: 1, height: 1, rows: ['.'] }
assert.equal(makerPaste(initial, 3, 20, emptyStamp, true), initial)
assert.throws(() => makerPaste(initial, 3, 20, emptyStamp))
assert.throws(
  () => makerPaste(initial, 63, 15, mirrored, true),
  /does not fit/,
)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(overlay)), overlay)
const shifted = makerPaste(
  initial,
  8,
  17,
  makerCopy(initial, { x1: 3, y1: 20, x2: 3, y2: 20 }),
)
assert.equal(parseStage(toMakerStage(shifted)).start.col, 8)
assert.equal(parseStage(toMakerStage(shifted)).start.row, 17)
assert.equal(shifted.rows[20]![3], '.')
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(stamped)), stamped)
assert.equal('snow' in decodeMakerLevel(encodeMakerLevel(initial)), false)
for (const name of [
  'harbor',
  'snowfield',
  'skybridge',
  'spacewalk',
  'orbital-salvage',
  'pressure-lock',
] as const) {
  const course = makerTemplate(name)
  assert.deepEqual(decodeMakerLevel(encodeMakerLevel(course)), course)
  const parsed = parseStage(toMakerStage(course))
  assert.equal(parsed.start.col, 3)
  assert.ok(parsed.spawns.some((spawn) => spawn.kind === 'goal'))
  const run = createSavePlumberPreview(
    {
      rng: () => 0.5,
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: toMakerStage(course) },
  )
  assert.equal(run.mode, 'play')
  assert.equal(run.save, undefined)
}
const harbor = parseStage(toMakerStage(makerTemplate('harbor')))
assert.ok([...harbor.solid].includes(SOLID_WATER))
assert.ok(harbor.spawns.some((spawn) => spawn.kind === 'raft'))
const winter = parseStage(toMakerStage(makerTemplate('snowfield')))
assert.equal(winter.snow, true)
assert.ok([...winter.solid].includes(SOLID_ICE))
assert.ok([...winter.solid].includes(SOLID_SNOWBANK))
assert.ok([...winter.solid].includes(SOLID_FRAGILE_ICE))
assert.ok(winter.spawns.some((spawn) => spawn.kind === 'icicle'))
assert.ok(winter.spawns.some((spawn) => spawn.kind === 'snowball'))
assert.ok(winter.spawns.some((spawn) => spawn.giant))
const winterTools = MAKER_GROUPS.find((group) => group.name === 'Winter')
assert.deepEqual(
  new Set(winterTools?.tiles.map((tile) => tile.key)),
  new Set(['f', 'b', 'd', 'e', 'q']),
)
const icyRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(makerTemplate('snowfield')) },
)
assert.equal(icyRun.stage.snow, true)
assert.equal(icyRun.save, undefined)
assert.equal(
  icyRun.icicles.length,
  1,
  'Real engine initializes falling icicles',
)
assert.equal(
  icyRun.snowballs.length,
  1,
  'Real engine initializes moving snowballs',
)
assert.equal(icyRun.solidAt(23, 20), SOLID_SNOWBANK)
assert.equal(icyRun.solidAt(35, 22), SOLID_FRAGILE_ICE)
const obstacleVariant = makerRectangle(
  initial,
  { x1: 10, y1: 18, x2: 13, y2: 18 },
  'b',
)
const savedObstacleVariant = decodeMakerLevel(encodeMakerLevel(obstacleVariant))
assert.deepEqual(savedObstacleVariant, obstacleVariant)
assert.equal(
  parseStage(toMakerStage(savedObstacleVariant)).solid[18 * 64 + 10],
  SOLID_SNOWBANK,
)
const frozenRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(makerTemplate('snowfield')) },
)
frozenRun.hero.x = 35 * 16 + 8
frozenRun.hero.y = 22 * 16 - 20
frozenRun.hero.vx = 0
frozenRun.hero.vy = 0
frozenRun.ground = true
for (let i = 0; i < 44; i++) frozenRun.update(emptyInput())
assert.equal(
  frozenRun.solidAt(35, 22),
  0,
  'Fragile ice shatters under sustained weight',
)

// Tidecoat is a real Maker power: water remains lethal without the suit.
const tideGrid = initial.rows.map((row) => row.split(''))
tideGrid[20]![8] = '6'
for (let row = 18; row < 23; row++)
  for (let col = 18; col < 40; col++) tideGrid[row]![col] = 'w'
const tideLevel = validateMakerLevel({
  ...initial,
  rows: tideGrid.map((row) => row.join('')),
})
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(tideLevel)), tideLevel)
const tideRun = () =>
  createSavePlumberPreview(
    {
      rng: () => 0.5,
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: toMakerStage(tideLevel) },
  )
const swimmer = tideRun()
const tidePickup = swimmer.pickups.find((pickup) => pickup.kind === 'tidecoat')!
assert.ok(tidePickup)
swimmer.hero = { x: tidePickup.x, y: tidePickup.y - 12, vx: 0, vy: 0 }
swimmer.update(emptyInput())
assert.equal(swimmer.power, 'tidecoat')
const deepWater = () => ({ x: 25 * 16 + 8, y: 20 * 16, vx: 0, vy: 0 })
const unprotected = tideRun()
unprotected.hero = deepWater()
unprotected.ground = false
unprotected.update(emptyInput())
assert.equal(unprotected.mode, 'dying')
swimmer.hero = deepWater()
swimmer.ground = false
swimmer.specialTimer = 12
swimmer.floating = true
const swimRight = emptyInput()
swimRight.held.right = true
swimRight.held.down = true
for (let i = 0; i < 12; i++) swimmer.update(swimRight)
assert.equal(swimmer.specialTimer, 0, 'swimming cancels land specials')
assert.equal(swimmer.floating, false)
assert.ok(swimmer.hero.x > 25 * 16 + 24)
assert.ok(swimmer.hero.y > 20 * 16 + 12)
assert.equal(swimmer.mode, 'play')
const diveY = swimmer.hero.y
const swimUp = emptyInput()
swimUp.held.a = true
for (let i = 0; i < 35; i++) swimmer.update(swimUp)
assert.ok(swimmer.hero.y < diveY - 45)
assert.ok(swimmer.hero.y + 20 < 18 * 16, 'swim stroke breaches the surface')
assert.equal(swimmer.mode, 'play')
assert.equal(swimmer.save, undefined)

const spaceCourse = makerTemplate('spacewalk')
const spaceStage = parseStage(toMakerStage(spaceCourse))
assert.equal(spaceStage.space, true)
assert.equal(spaceStage.snow, false)
assert.equal(spaceCourse.theme, 8)
assert.ok(spaceStage.spawns.some((spawn) => spawn.kind === 'gravity-well'))
assert.equal(
  spaceStage.spawns.filter((spawn) => spawn.kind === 'gravity-well').length,
  2,
)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(spaceCourse)), spaceCourse)
assert.notEqual(makerId(spaceCourse), makerId(initial))
assert.equal('space' in validateMakerLevel(initial), false)
const cosmosTools = MAKER_GROUPS.find((group) => group.name === 'Cosmos')
assert.ok(cosmosTools?.tiles.some((tile) => tile.key === '?'))
assert.ok(cosmosTools?.tiles.some((tile) => tile.key === '%'))
assert.ok(cosmosTools?.tiles.some((tile) => tile.key === ';'))
const spaceRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(spaceCourse) },
)
assert.equal(spaceRun.gravityWells.length, 2)
assert.equal(
  spaceRun.airCanisters.length,
  3,
  'Space starter has three fuel pickups',
)
assert.equal(spaceRun.airPressure, 100)
assert.equal(spaceRun.mode, 'play')
assert.equal(spaceRun.save, undefined)
const initialX = spaceRun.hero.x
const initialY = spaceRun.hero.y
const aimOnly = emptyInput()
aimOnly.held.right = true
for (let i = 0; i < 10; i++) spaceRun.update(aimOnly)
assert.equal(
  spaceRun.hero.x,
  initialX,
  'Direction alone cannot move in zero gravity',
)
assert.equal(
  spaceRun.hero.y,
  initialY,
  'Zero gravity has no hidden jump or falling',
)
const jetUp = emptyInput()
jetUp.held.up = true
jetUp.held.x = true
spaceRun.update(jetUp)
assert.ok(spaceRun.hero.vy < -0.9, 'Expelling air downward pushes upward')
assert.ok(
  spaceRun.hero.y < initialY,
  'Directional jet moves heroine vertically',
)
assert.equal(spaceRun.airAim.y, -1)
assert.ok(spaceRun.airPlume > 0)
const jetSpeed = Math.hypot(spaceRun.hero.vx, spaceRun.hero.vy)
spaceRun.update(emptyInput())
assert.ok(spaceRun.hero.vy < 0, 'Releasing the air jet preserves drift')
const brake = emptyInput()
brake.held.a = true
spaceRun.update(brake)
assert.ok(
  Math.hypot(spaceRun.hero.vx, spaceRun.hero.vy) < jetSpeed,
  'The separate brake reduces momentum',
)
const jetLeft = emptyInput()
jetLeft.held.left = true
jetLeft.held.x = true
for (let i = 0; i < 9; i++) spaceRun.update(jetLeft)
assert.ok(
  spaceRun.hero.vx < 0,
  'Firing the nozzle behind leftward motion changes x velocity',
)
assert.equal(spaceRun.save, undefined)

const spaceCorridor = validateMakerLevel({
  ...newMakerLevel(32),
  title: 'Jet-Only Clearance Test',
  space: true,
  rows: newMakerLevel(32).rows.map((row) => row.replace(/#/g, '.')),
})
const spaceClear = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(spaceCorridor) },
)
const jetRight = emptyInput()
jetRight.held.right = true
jetRight.held.x = true
for (let i = 0; i < 180 && !spaceClear.cleared.length; i++)
  spaceClear.update(jetRight)
assert.ok(
  spaceClear.cleared.length > 0,
  'A level can be cleared through air thrust alone',
)
assert.equal(spaceClear.save, undefined)
// Pressure is finite, each pulse costs propellant, and exhausted jets do not
// accelerate until the emergency trickle has restored another pulse.
const pressureRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(spaceCorridor) },
)
pressureRun.airPressure = 8
const pressJet = emptyInput()
pressJet.held.right = true
pressJet.held.x = true
pressureRun.update(pressJet)
assert.equal(
  pressureRun.hero.vx,
  0,
  'An empty tank must not generate free thrust',
)
assert.ok(pressureRun.airPressure > 8 && pressureRun.airPressure < 9)
for (let i = 0; i < 30 && pressureRun.hero.vx === 0; i++)
  pressureRun.update(pressJet)
assert.ok(
  pressureRun.hero.vx > 0,
  'Emergency trickle must prevent an out-of-fuel softlock',
)
assert.ok(pressureRun.airPressure < 9, 'Firing another pulse consumes pressure')
assert.ok(pressureRun.airPressure >= 0 && pressureRun.airPressure <= 100)

// A canister refuels once, refuels only in space, and survives a v1 shared link.
const canisterLevel = paintMakerTile(spaceCorridor, 6, 20, '%')
assert.deepEqual(
  decodeMakerLevel(encodeMakerLevel(canisterLevel)),
  canisterLevel,
)
const canisterStage = parseStage(toMakerStage(canisterLevel))
assert.equal(
  canisterStage.spawns.filter((spawn) => spawn.kind === 'air-canister').length,
  1,
)
const canisterRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(canisterLevel) },
)
const fuel = canisterRun.airCanisters[0]!
assert.equal(fuel.taken, false)
canisterRun.airPressure = 20
canisterRun.hero.x = fuel.x
canisterRun.hero.y = fuel.y - 10
canisterRun.update(emptyInput())
assert.equal(fuel.taken, true)
assert.ok(canisterRun.airPressure >= 85 && canisterRun.airPressure < 86)
const onceOnly = canisterRun.airPressure
canisterRun.update(emptyInput())
assert.ok(
  canisterRun.airPressure < onceOnly + 1,
  'The same tank cannot be collected twice',
)
canisterRun.airPressure = 98
const canisterRunMax = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(canisterLevel) },
)
canisterRunMax.hero.x = canisterRunMax.airCanisters[0]!.x
canisterRunMax.hero.y = canisterRunMax.airCanisters[0]!.y - 10
canisterRunMax.airPressure = 98
canisterRunMax.update(emptyInput())
assert.equal(canisterRunMax.airPressure, 100, 'A full tank is capped at 100%')

// Checkpoint activation must test both axes in space, not merely passing its x.
const flagLevel = paintMakerTile(spaceCorridor, 10, 6, 'K')
const flagRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(flagLevel) },
)
const floatingFlag = flagRun.checkpoints[0]!
flagRun.hero.x = floatingFlag.x
flagRun.airPressure = 25
flagRun.update(emptyInput())
assert.equal(
  floatingFlag.reached,
  false,
  'Flying beneath a flag is not activation',
)
flagRun.hero.y = floatingFlag.y - 20
flagRun.update(emptyInput())
assert.equal(floatingFlag.reached, true)
assert.equal(
  flagRun.airPressure,
  100,
  'A reached orbital checkpoint refills the tank',
)
assert.equal(flagRun.checkpoint.x, floatingFlag.x)
assert.equal(flagRun.checkpoint.y, floatingFlag.y - 20)

const supplyStage = parseStage(toMakerStage(spaceCourse))
assert.equal(
  supplyStage.spawns.filter((spawn) => spawn.kind === 'air-dock').length,
  1,
)
const supplyRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(spaceCourse) },
)
assert.equal(supplyRun.airDocks.length, 1)
const refillDock = supplyRun.airDocks[0]!
supplyRun.airPressure = 15
supplyRun.hero.x = refillDock.x
supplyRun.hero.y = refillDock.y - 10
supplyRun.hero.vx = 0
supplyRun.hero.vy = 0
supplyRun.update(emptyInput())
assert.equal(supplyRun.airDockActive, true)
assert.ok(supplyRun.airPressure > 17, 'Dock recharges propellant on proximity')
const initialPressure = supplyRun.airPressure
supplyRun.hero.x = 5 * 16
supplyRun.hero.y = 16 * 16
supplyRun.hero.vx = 0
supplyRun.hero.vy = 0
supplyRun.update(emptyInput())
assert.equal(supplyRun.airDockActive, false)
assert.ok(
  supplyRun.airPressure < initialPressure + 1,
  'Distant docks cannot instantly refill a tank',
)
const salvage = makerTemplate('orbital-salvage')
assert.equal(salvage.space, true)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(salvage)), salvage)
const salvageSpawns = parseStage(toMakerStage(salvage)).spawns
assert.equal(
  salvageSpawns.filter((spawn) => spawn.kind === 'air-dock').length,
  2,
)
assert.equal(
  salvageSpawns.filter((spawn) => spawn.kind === 'air-canister').length,
  2,
)
assert.ok(salvageSpawns.some((spawn) => spawn.kind === 'gravity-well'))
// Orbital hazards are version-1 shareable Maker tiles and real-time gameplay objects.
for (const glyph of ['&', '$']) {
  assert.ok(cosmosTools?.tiles.some((tile) => tile.key === glyph))
  assert.ok(MAKER_TILES.has(glyph))
}
const hazardCourse = paintMakerTile(
  paintMakerTile(spaceCorridor, 11, 10, '&'),
  21,
  10,
  '$',
)
const hazardCopy = decodeMakerLevel(encodeMakerLevel(hazardCourse))
assert.deepEqual(hazardCopy, hazardCourse)
const hazardSpawns = parseStage(toMakerStage(hazardCopy)).spawns
assert.equal(
  hazardSpawns.filter((spawn) => spawn.kind === 'orbital-debris').length,
  1,
)
assert.equal(
  hazardSpawns.filter((spawn) => spawn.kind === 'solar-gust').length,
  1,
)
const hazardRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(hazardCopy) },
)
assert.equal(hazardRun.orbitingDebris.length, 1)
assert.equal(hazardRun.solarGusts.length, 1)
const fragment = hazardRun.orbitingDebris[0]!
const atFirst = orbitingDebrisPosition(fragment, 1)
const atLater = orbitingDebrisPosition(fragment, 45)
assert.ok(
  Math.hypot(atFirst.x - atLater.x, atFirst.y - atLater.y) > 30,
  'Debris follows a moving orbit',
)
assert.ok(
  Math.abs(Math.hypot(atFirst.x - fragment.x, atFirst.y - fragment.y) - 34) <
    0.01,
)
hazardRun.hero.x = atFirst.x
hazardRun.hero.y = atFirst.y - 10
hazardRun.hero.vx = 0
hazardRun.hero.vy = 0
hazardRun.immune = 0
const heartsBefore = hazardRun.hearts
hazardRun.update(emptyInput())
assert.equal(
  hazardRun.hearts,
  heartsBefore - 1,
  'Orbiting fragment damages on actual contact',
)
assert.ok(hazardRun.immune > 0, 'Hit protection prevents rapid repeated damage')
assert.equal(hazardRun.save, undefined)

const gustRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(hazardCopy) },
)
const gust = gustRun.solarGusts[0]!
gustRun.hero.x = gust.x + 60
gustRun.hero.y = gust.y - 10
gustRun.hero.vx = 0
gustRun.hero.vy = 0
gustRun.tick = 184 + 210 * 2 - gust.offset
assert.equal(solarGustPhase(gust, gustRun.tick), 184)
const airBefore = gustRun.airPressure
gustRun.update(emptyInput())
assert.equal(solarGustPhase(gust, gustRun.tick), 185)
assert.ok(
  gustRun.hero.vx > 1,
  'Solar gust applies radial impulse without consuming jet pressure',
)
assert.ok(gustRun.solarBurst > 0)
assert.equal(
  gustRun.airPressure,
  airBefore,
  'Space hazards never consume air automatically',
)
assert.equal(gustRun.save, undefined)
const noSpaceHazards = validateMakerLevel({ ...hazardCopy, space: false })
const quietRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(noSpaceHazards) },
)
assert.equal(
  quietRun.orbitingDebris.length,
  0,
  'No moving orbital hazards without space mode',
)
assert.equal(quietRun.solarGusts.length, 0, 'Solar gusts remain space-only')

for (const template of ['spacewalk', 'orbital-salvage'] as const) {
  const parsed = parseStage(toMakerStage(makerTemplate(template)))
  assert.ok(parsed.spawns.some((spawn) => spawn.kind === 'orbital-debris'))
  assert.ok(parsed.spawns.some((spawn) => spawn.kind === 'solar-gust'))
}

const boundedSpace = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(spaceCorridor) },
)
boundedSpace.hero.x = 9.5
boundedSpace.hero.y = 150
boundedSpace.hero.vx = -4
boundedSpace.hero.vy = 0
boundedSpace.update(emptyInput())
assert.ok(
  boundedSpace.hero.x >= 9 && boundedSpace.hero.x < 9.05,
  'Vacuum has a left stage boundary',
)
assert.equal(boundedSpace.hero.vx, 0)
boundedSpace.hero.x = 128
boundedSpace.hero.y = 0.5
boundedSpace.hero.vy = -3
boundedSpace.update(emptyInput())
assert.equal(boundedSpace.hero.y, 0, 'Astronaut cannot drift above the map')
assert.equal(boundedSpace.hero.vy, 0)
boundedSpace.hero.x = 32 * 16 - 9.5
boundedSpace.hero.y = 150
boundedSpace.hero.vx = 3
boundedSpace.update(emptyInput())
assert.ok(
  boundedSpace.hero.x <= 32 * 16 - 9 && boundedSpace.hero.x > 32 * 16 - 9.05,
  'Right hull keeps the astronaut inside',
)
boundedSpace.hero.x = 128
boundedSpace.hero.y = 24 * 16 - 20 - 0.5
boundedSpace.hero.vy = 4
boundedSpace.update(emptyInput())
assert.equal(
  boundedSpace.hero.y,
  24 * 16 - 20,
  'Bottom hull has no falling softlock',
)
assert.equal(boundedSpace.hero.vy, 0)

// Air-jet exhaust puzzles: pressure cannot pass through walls or trigger
// switches that lie in front of the nozzle, and every valve must be opened.
const lockLevel = makerTemplate('pressure-lock')
const lockParsed = parseStage(toMakerStage(lockLevel))
assert.equal(lockParsed.space, true)
assert.equal(lockParsed.spawns.filter((s) => s.kind === 'valve').length, 2)
assert.equal(
  [...lockParsed.solid].filter((solid) => solid === SOLID_GATE).length,
  24,
)
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(lockLevel)), lockLevel)
assert.ok(
  MAKER_GROUPS.find((g) => g.name === 'Cosmos')?.tiles.some(
    (t) => t.key === 'v',
  ),
)
assert.ok(
  MAKER_GROUPS.find((g) => g.name === 'Cosmos')?.tiles.some(
    (t) => t.key === 'g',
  ),
)

const puzzleTiles = spaceCorridor.rows.map((row) => row.split(''))
puzzleTiles[8]![8] = 'v'
puzzleTiles[8]![13] = 'v'
for (let y = 0; y < 24; y++) puzzleTiles[y]![16] = 'g'
const puzzleLevel = validateMakerLevel({
  ...spaceCorridor,
  title: 'Exhaust Alignment Contract',
  rows: puzzleTiles.map((row) => row.join('')),
})
const puzzleStage = toMakerStage(puzzleLevel)
const freshPuzzle = () =>
  createSavePlumberPreview(
    {
      rng: () => 0.5,
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: puzzleStage },
  )
const rightJet = emptyInput()
rightJet.held.right = true
rightJet.held.x = true
const positionForExhaust = (
  run: ReturnType<typeof freshPuzzle>,
  col: number,
) => {
  run.hero.x = col * 16 + 8
  run.hero.y = 8 * 16 + 8 - 10
  run.hero.vx = 0
  run.hero.vy = 0
}
const wrongWay = freshPuzzle()
positionForExhaust(wrongWay, 6)
wrongWay.update(rightJet)
assert.equal(
  wrongWay.valves.filter((v) => v.open).length,
  0,
  'Jet thrust must face away from a valve',
)
assert.equal(wrongWay.solidAt(16, 8), SOLID_GATE)
const noFuel = freshPuzzle()
positionForExhaust(noFuel, 11)
noFuel.airPressure = 0
noFuel.update(rightJet)
assert.equal(
  noFuel.valves.filter((v) => v.open).length,
  0,
  'Empty jet cannot operate pressure gates',
)
const blockedTiles = puzzleLevel.rows.map((row) => row.split(''))
blockedTiles[8]![10] = 'B'
const blockedPuzzle = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  {
    customLevel: toMakerStage(
      validateMakerLevel({
        ...puzzleLevel,
        rows: blockedTiles.map((row) => row.join('')),
      }),
    ),
  },
)
positionForExhaust(blockedPuzzle, 11)
blockedPuzzle.update(rightJet)
assert.equal(
  blockedPuzzle.valves.filter((v) => v.open).length,
  0,
  'Asteroid walls intercept air exhaust',
)
const sequential = freshPuzzle()
positionForExhaust(sequential, 11)
sequential.update(rightJet)
assert.equal(
  sequential.valves.filter((v) => v.open).length,
  1,
  'Exhaust activates the rear valve',
)
assert.equal(
  sequential.solidAt(16, 8),
  SOLID_GATE,
  'One of two valves cannot unlock the gate',
)
for (let i = 0; i < 8; i++) sequential.update(emptyInput())
positionForExhaust(sequential, 15)
sequential.update(rightJet)
assert.equal(
  sequential.valves.filter((v) => v.open).length,
  2,
  'Second exhaust shot activates final valve',
)
assert.equal(sequential.solidAt(16, 8), 0, 'All valves open the airlock gate')
assert.ok(sequential.airlockFlash > 0)
assert.equal(
  sequential.save,
  undefined,
  'The airlock puzzle cannot mutate campaign saves',
)
const baselinePuzzle = validateMakerLevel({ ...puzzleLevel, space: undefined })
assert.equal(parseStage(toMakerStage(baselinePuzzle)).space, false)
const baselineRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(baselinePuzzle) },
)
positionForExhaust(baselineRun, 11)
baselineRun.update(rightJet)
assert.equal(
  baselineRun.valves.filter((v) => v.open).length,
  0,
  'Normal stages do not shoot pneumatic exhaust',
)
assert.equal(baselineRun.solidAt(16, 8), SOLID_GATE)

const worldStage = parseStage(toMakerStage(initial))
assert.equal(
  worldStage.space,
  false,
  'Existing campaign physics remain unchanged',
)

const moved = paintMakerTile(initial, 10, 19, '@')
assert.equal((moved.rows.join('').match(/@/g) ?? []).length, 1)
assert.equal(parseStage(toMakerStage(moved)).start.col, 10)
assert.equal(moved.rows[20]![3], '.')
assert.equal(
  initial.rows[20]![3],
  '@',
  'painting never mutates a previous undo state',
)

const movedGoal = paintMakerTile(moved, 15, 20, 'G')
assert.equal((movedGoal.rows.join('').match(/G/g) ?? []).length, 1)
assert.equal(
  parseStage(toMakerStage(movedGoal)).spawns.filter(
    (spawn) => spawn.kind === 'goal',
  ).length,
  1,
)

const invalid = (level: unknown, pattern: RegExp) =>
  assert.throws(() => validateMakerLevel(level), pattern)
invalid(null, /Not a/)
invalid({ ...initial, v: 27 }, /version/)
invalid({ ...initial, theme: 9 }, /world/)
invalid({ ...initial, rows: ['@G'] }, /16 to 48/)
invalid(
  { ...initial, rows: initial.rows.map((line) => line.slice(0, 31)) },
  /32 to 96/,
)
invalid(
  {
    ...initial,
    rows: initial.rows.map((line, i) => (i === 0 ? line.slice(1) : line)),
  },
  /uneven/,
)
invalid(
  {
    ...initial,
    rows: initial.rows.map((line, i) => (i === 0 ? '␀' + line.slice(1) : line)),
  },
  /invalid/,
)
invalid(
  { ...initial, rows: initial.rows.map((line) => line.replace('@', '.')) },
  /exactly one heroine/,
)
invalid(
  { ...initial, rows: initial.rows.map((line) => line.replace('G', '.')) },
  /exactly one finish/,
)
invalid(
  {
    ...initial,
    rows: initial.rows.map((line, i) => (i === 0 ? 'D' + line.slice(1) : line)),
  },
  /Pair every pipe/,
)
// Pipe bodies can have different heights; only the tops are paired by the engine.
const pipeGrid = initial.rows.map((row) => row.split(''))
pipeGrid[19]![12] = 'D'
pipeGrid[20]![12] = 'D'
pipeGrid[21]![12] = 'D'
pipeGrid[21]![40] = 'E'
const pipeCourse = validateMakerLevel({
  ...initial,
  rows: pipeGrid.map((row) => row.join('')),
})
assert.deepEqual(decodeMakerLevel(encodeMakerLevel(pipeCourse)), pipeCourse)
assert.deepEqual(parseStage(toMakerStage(pipeCourse)).doors, [
  { col: 12, row: 19, to: 1 },
  { col: 40, row: 21, to: 0 },
])
const pipeRun = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(pipeCourse) },
)
pipeRun.hero = { x: 12 * 16 + 8, y: 19 * 16 - 20, vx: 0, vy: 0 }
pipeRun.ground = true
const enterPipe = emptyInput()
enterPipe.pressed.down = true
pipeRun.update(enterPipe)
assert.equal(pipeRun.hero.x, 40 * 16 + 8)
assert.equal(pipeRun.hero.y, 21 * 16 - 20)
assert.equal(pipeRun.save, undefined)
pipeRun.update(emptyInput())
pipeRun.update(enterPipe)
assert.equal(pipeRun.hero.x, 12 * 16 + 8)

// Equal numbers of painted cells do not mean equal numbers of pipe mouths.
pipeGrid[20]![40] = 'E'
pipeGrid[21]![45] = 'E'
invalid(
  { ...initial, rows: pipeGrid.map((row) => row.join('')) },
  /Pair every pipe/,
)

assert.throws(() => decodeMakerLevel('javascript:alert(1)'), /share code/)
assert.throws(() => decodeMakerLevel('X'.repeat(12001)), /share code/)
assert.throws(() => decodeMakerLevel('xxxx'), /Cannot open course/)
assert.equal(newMakerLevel(99999).rows[0]!.length, MAKER_MAX_COLS)

const played = createSavePlumberPreview(
  { rng: () => 0.5, sound: { play: () => undefined }, demo: false, hiScore: 0 },
  { customLevel: toMakerStage(unicode) },
)
assert.equal(
  played.mode,
  'play',
  'Shared levels start directly in the actual physics engine',
)
assert.equal(played.stage.name, unicode.title)
assert.equal(played.stage.dark, true)
assert.equal(
  played.save,
  undefined,
  'Custom levels cannot overwrite campaign saves',
)
for (let i = 0; i < 30; i++) played.update(emptyInput())
assert.equal(played.save, undefined)

assert.ok(MAKER_REPLAY_MAX_FRAMES >= 60 * 60 * 5)
const seed = makerId(initial)
const randomA = makerReplayRandom(seed)
const randomB = makerReplayRandom(seed)
assert.deepEqual(
  Array.from({ length: 32 }, () => randomA()),
  Array.from({ length: 32 }, () => randomB()),
  'The same course revision must produce identical random sequences',
)
const replayControls = Array.from({ length: 150 }, (_, tick) => {
  const frame = emptyInput()
  frame.held.right = tick < 130
  frame.held.b = tick > 20 && tick < 85
  frame.held.a = tick >= 28 && tick < 39
  frame.pressed.a = tick === 28
  frame.pressed.b = tick === 21
  return frame
})
const replayMasks = replayControls.map(packMakerReplayFrame)
for (let i = 0; i < replayControls.length; i++)
  assert.deepEqual(
    unpackMakerReplayFrame(replayMasks[i]!),
    replayControls[i],
    'Recorded button holds and edge presses must survive replay packing',
  )
const makeReplayRun = () =>
  createSavePlumberPreview(
    {
      rng: makerReplayRandom(seed),
      sound: { play: () => undefined },
      demo: false,
      hiScore: 0,
    },
    { customLevel: toMakerStage(initial) },
  )
const originalRun = makeReplayRun()
const reproducedRun = makeReplayRun()
for (let i = 0; i < replayControls.length; i++) {
  originalRun.update(replayControls[i]!)
  reproducedRun.update(unpackMakerReplayFrame(replayMasks[i]!))
}
assert.deepEqual(
  {
    x: reproducedRun.hero.x,
    y: reproducedRun.hero.y,
    vx: reproducedRun.hero.vx,
    vy: reproducedRun.hero.vy,
    lives: reproducedRun.lives,
    score: reproducedRun.score,
  },
  {
    x: originalRun.hero.x,
    y: originalRun.hero.y,
    vx: originalRun.hero.vx,
    vy: originalRun.hero.vy,
    lives: originalRun.lives,
    score: originalRun.score,
  },
  'A full captured Maker route must reproduce physics and game state',
)

assert.equal(formatMakerTime(0), '0:00.00')
assert.equal(formatMakerTime(1), '0:00.01')
assert.equal(formatMakerTime(60), '0:01.00')
assert.equal(formatMakerTime(3660), '1:01.00')
assert.equal(formatMakerTime(36000), '10:00.00')
assert.equal(formatMakerTime(Number.NaN), '0:00.00')
assert.equal(shouldSaveMakerTime(undefined, 120), true)
assert.equal(shouldSaveMakerTime(120, 119), true)
assert.equal(shouldSaveMakerTime(120, 120), false)
assert.equal(shouldSaveMakerTime(120, 121), false)
assert.equal(shouldSaveMakerTime(undefined, 0), false)
assert.equal(shouldSaveMakerTime(undefined, 36001), false)
assert.equal(shouldSaveMakerTime(undefined, 1.2), false)
assert.deepEqual(
  readMakerTimes({
    abc12: 120,
    broken: -3,
    'bad/id': 20,
    infinite: Number.POSITIVE_INFINITY,
    d2: 36001,
    fast: 1,
  }),
  { abc12: 120, fast: 1 },
)
assert.deepEqual(readMakerTimes(null), {})
assert.equal(
  Object.keys(
    readMakerTimes(
      Object.fromEntries(
        Array.from({ length: MAKER_BEST_LIMIT + 8 }, (_, i) => [
          'time' + i,
          i + 1,
        ]),
      ),
    ),
  ).length,
  MAKER_BEST_LIMIT,
)
assert.notEqual(MAKER_TIME_KEY, MAKER_SAVE_KEY)

const makerPage = source('../../pages/play/save-the-plumber.vue')
const makerComponent = source('../../components/arcade/plumber-level-maker.vue')
const makerStore = source('../../stores/savePlumberMakerStore.ts')
assert.match(makerPage, /LEVEL MAKER/)
assert.match(makerPage, /ArcadePlumberLevelMaker/)
for (const required of [
  'maker-console',
  'maker-grid',
  'maker-groups',
  'maker-tiles',
  'maker-play-stage',
  'maker-draft',
  'maker-share-field',
  'maker-stars',
  'editTools',
  'maker.selection',
  'maker.flood',
  'maker.rectangle',
  'maker.pasteAt',
  'loadStarterTemplate',
  'C / AIR',
  'maker.level.space',
  'requestAnimationFrame',
  'createSavePlumberPreview',
  'replayLastRun',
  'makerReplayRandom',
  'recordClearTime',
  'formattedBestTime',
  'togglePause',
  'onWindowBlur',
  'runFrames.value++',
  "window.addEventListener('blur', onWindowBlur)",
])
  assert.ok(makerComponent.includes(required), 'Maker needs ' + required)
assert.match(makerStore, /localStorage\.setItem\(MAKER_SAVE_KEY/)
assert.match(makerStore, /decodeMakerLevel/)
assert.match(makerStore, /encodeMakerLevel/)
assert.match(makerStore, /makerTemplate/)
assert.match(makerStore, /makerCopy/)
assert.match(makerStore, /makerMirrorStamp/)
assert.match(makerComponent, /maker\.mirrorClipboard\(\)/)
assert.match(makerComponent, /maker\.toggleTransparentPaste\(\)/)
assert.match(makerStore, /transparentPaste\.value/)
assert.match(makerStore, /localStorage\.setItem\(MAKER_TIME_KEY/)
assert.match(makerStore, /readMakerTimes/)
assert.doesNotMatch(
  makerComponent,
  /localStorage|\$fetch/,
  'Components do not own persistence',
)
console.log(
  'Save the Plumber Maker: parser parity, unsafe imports, isolated playtest, links and UI contracts verified',
)
