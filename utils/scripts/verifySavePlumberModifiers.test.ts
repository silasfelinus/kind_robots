/**
 * Save the Plumber Golden Gear modifiers (conductor save-the-plumber t-107):
 * album-derived unlocks, tamper rejection, old-save compatibility, frozen
 * deterministic hero physics, Big Head hitbox parity, No Damage scope, death
 * recovery, and sandbox isolation from every normal record.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  HERO_HALF,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  GEAR_COURSE_CODES,
  TILE,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import {
  PLUMBER_GRAVITY_SCALE,
  PLUMBER_MODIFIERS,
  PLUMBER_MODS_OFF,
  plumberModNames,
  plumberModOn,
  plumberModsActive,
  plumberModUnlocked,
  readPlumberMods,
  togglePlumberMod,
  type PlumberMods,
} from '../arcade/games/savePlumberModifiers'
import {
  readPlumberFile,
  readPlumberSave,
  reconcilePlumberSaves,
  validPlumberCloudSave,
  type PlumberFile,
} from '../arcade/games/savePlumberSave'
import { nodeReachable } from '../arcade/games/savePlumberOverworld'
import { emptyInput, type InputFrame } from '../arcade/types'

const ALL_ON: PlumberMods = { bigHead: true, gravity: 'low', noDamage: true }
const mods = (over: Partial<PlumberMods>): PlumberMods => ({
  ...PLUMBER_MODS_OFF,
  ...over,
})

// --- Unlocks: unique album Gears at 3 / 6 / 9 / 12 ------------------------
assert.deepEqual(
  PLUMBER_MODIFIERS.map((mod) => [mod.key, mod.gears]),
  [
    ['big-head', 3],
    ['heavy-gravity', 6],
    ['low-gravity', 9],
    ['no-damage', 12],
  ],
)
for (const mod of PLUMBER_MODIFIERS) {
  assert.equal(plumberModUnlocked(mod.key, mod.gears - 1), false)
  assert.equal(plumberModUnlocked(mod.key, mod.gears), true)
  assert.ok(mod.blurb.length > 10, `${mod.name} has a locked description`)
}
assert.ok(
  GEAR_COURSE_CODES.length >= 12,
  'the campaign holds enough Gears to unlock every modifier',
)
assert.deepEqual(readPlumberMods(ALL_ON, 12), ALL_ON)
assert.deepEqual(
  readPlumberMods(ALL_ON, 11),
  mods({ bigHead: true, gravity: 'low' }),
  'No Damage stays locked below 12 Gears',
)
assert.deepEqual(
  readPlumberMods({ ...ALL_ON, gravity: 'heavy' }, 5),
  mods({ bigHead: true }),
  'a locked gravity falls back to normal',
)
assert.deepEqual(readPlumberMods(ALL_ON, 0), PLUMBER_MODS_OFF)
for (const junk of [
  null,
  'big-head',
  [true],
  { bigHead: 'yes', gravity: 'moon', noDamage: 1 },
])
  assert.deepEqual(readPlumberMods(junk, 45), PLUMBER_MODS_OFF)
assert.equal(plumberModsActive(PLUMBER_MODS_OFF), false)
assert.equal(plumberModsActive(undefined), false)
assert.equal(plumberModsActive(mods({ bigHead: true })), true)

// Gravity options are mutually exclusive; locked toggles do nothing.
let picked = togglePlumberMod(PLUMBER_MODS_OFF, 'heavy-gravity', 12)
assert.equal(picked.gravity, 'heavy')
picked = togglePlumberMod(picked, 'low-gravity', 12)
assert.equal(picked.gravity, 'low', 'low replaces heavy')
assert.equal(plumberModOn(picked, 'heavy-gravity'), false)
picked = togglePlumberMod(picked, 'low-gravity', 12)
assert.equal(picked.gravity, 'normal', 'the same gravity again turns it off')
picked = togglePlumberMod(picked, 'big-head', 12)
picked = togglePlumberMod(picked, 'no-damage', 12)
picked = togglePlumberMod(picked, 'heavy-gravity', 12)
assert.deepEqual(
  picked,
  { bigHead: true, gravity: 'heavy', noDamage: true },
  'compatible modifiers combine',
)
assert.deepEqual(plumberModNames(picked), [
  'Big Head',
  'Heavy Gravity',
  'No Damage',
])
assert.deepEqual(
  togglePlumberMod(PLUMBER_MODS_OFF, 'no-damage', 11),
  PLUMBER_MODS_OFF,
  'a locked modifier cannot be switched on',
)
assert.ok(PLUMBER_GRAVITY_SCALE.heavy > 1 && PLUMBER_GRAVITY_SCALE.low < 1)
// Above ~1.15 the campaign's running-jump gaps stop clearing (t-107 tuning).
assert.ok(
  PLUMBER_GRAVITY_SCALE.heavy < 1.15,
  'heavy keeps every authored gap clearable',
)

// --- Saves: old files, tampering, unique counting, cloud merges -----------
const gears = (n: number) => GEAR_COURSE_CODES.slice(0, n)
function rawFile(
  over: {
    gears?: number
    mods?: unknown
    slotGears?: string[]
    done?: string[]
    node?: string
  } = {},
) {
  return {
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 0,
        stage: 0,
        node: over.node ?? '1-1',
        done: over.done ?? [],
        secrets: [],
        score: 1200,
        lives: 4,
        tokens: 7,
        cleared: false,
        gears: over.slotGears ?? [],
        deaths: 2,
        time: 30,
      },
      null,
      null,
    ],
    endlessBest: 40,
    album: {
      done: [],
      secrets: [],
      gears: gears(over.gears ?? 12),
      heroines: [0],
      endings: [],
    },
    ...(over.mods === undefined ? {} : { mods: over.mods }),
  }
}

// An existing v3 save has no modifier fields and loads unchanged.
const oldSave = readPlumberFile(rawFile())
assert.equal(oldSave.mods, undefined, 'old saves start with every mod off')
assert.ok(validPlumberCloudSave(oldSave), 'old saves stay canonical')
assert.equal(readPlumberSave(oldSave)?.score, 1200)
assert.deepEqual(readPlumberFile(JSON.parse(JSON.stringify(oldSave))), oldSave)

const chosen = readPlumberFile(rawFile({ mods: ALL_ON }))
assert.deepEqual(chosen.mods, ALL_ON, 'an unlocked choice is kept')
assert.ok(validPlumberCloudSave(chosen), 'the chosen file is canonical')
assert.deepEqual(readPlumberFile(JSON.parse(JSON.stringify(chosen))), chosen)
assert.equal(
  readPlumberFile(rawFile({ mods: PLUMBER_MODS_OFF })).mods,
  undefined,
  'all off is stored as absent',
)

// Tampered: five Gears cannot hold No Damage or Low Gravity.
const tamperedRaw = rawFile({ gears: 5, mods: ALL_ON })
const tampered = readPlumberFile(tamperedRaw)
assert.deepEqual(tampered.mods, mods({ bigHead: true }))
assert.equal(
  validPlumberCloudSave(tamperedRaw),
  false,
  'the account rejects a save that enables a locked modifier',
)
assert.equal(
  readPlumberFile(rawFile({ gears: 2, mods: ALL_ON })).mods,
  undefined,
)

// Unique discoveries count once, however many slots or replays repeat them.
const farmed = readPlumberFile({
  ...rawFile({ gears: 0, slotGears: gears(2), mods: { bigHead: true } }),
  album: {
    done: [],
    secrets: [],
    gears: [...gears(2), ...gears(2), 'not-a-course', '1-1'],
    heroines: [0],
    endings: [],
  },
})
assert.equal(farmed.album.gears.length, 2)
assert.equal(farmed.mods, undefined, 'repeated Gears never unlock Big Head')

// Cloud merges keep a deliberate change and follow the other device otherwise.
const plain = readPlumberFile(rawFile())
const withMods = readPlumberFile(rawFile({ mods: mods({ noDamage: true }) }))
const keepLocal = reconcilePlumberSaves(withMods, plain, plain)
assert.equal(keepLocal.status, 'merged')
assert.deepEqual(
  keepLocal.status === 'merged' && keepLocal.save.mods,
  mods({ noDamage: true }),
)
const takeRemote = reconcilePlumberSaves(plain, withMods, plain)
assert.deepEqual(
  takeRemote.status === 'merged' && takeRemote.save.mods,
  mods({ noDamage: true }),
)
assert.ok(
  takeRemote.status === 'merged' && validPlumberCloudSave(takeRemote.save),
)

// --- Games: frozen modifiers, sandbox flag, labels ------------------------
const options = (resume?: unknown, demo = false) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo,
  hiScore: 0,
  resume,
})
const input = emptyInput()
function press(run: PlumberRun, button: keyof InputFrame['pressed']) {
  input.pressed[button] = true
  run.update(input)
  input.pressed[button] = false
}

const ranked = new PlumberRun(options(rawFile()))
assert.equal(ranked.unranked, false)
assert.deepEqual(ranked.mods, PLUMBER_MODS_OFF)
assert.equal(ranked.scoreBoard, undefined, 'normal games keep the high scores')
assert.ok(ranked.save, 'normal games keep their file')

const sandbox = new PlumberRun(options(rawFile({ mods: ALL_ON })))
assert.deepEqual(sandbox.mods, ALL_ON)
assert.equal(sandbox.unranked, true, 't-108 reads this eligibility flag')
assert.equal(sandbox.scoreBoard, null, 'no high-score entry')
assert.equal(sandbox.save, undefined, 'a modified game never writes the file')
assert.ok(Object.isFrozen(sandbox.mods), 'the modifiers are frozen')
// Changing the file's choice mid-game cannot restore eligibility.
;(sandbox as unknown as { file: PlumberFile }).file = readPlumberFile(rawFile())
assert.equal(sandbox.unranked, true, 'eligibility is frozen for the attempt')
assert.equal(sandbox.save, undefined)
assert.deepEqual(
  new PlumberRun(options(tamperedRaw)).mods,
  mods({ bigHead: true }),
  'a tampered save loads with locked modifiers off',
)
assert.deepEqual(
  new PlumberRun(options(rawFile({ mods: ALL_ON }), true)).mods,
  PLUMBER_MODS_OFF,
  'the attract demo ignores modifiers',
)
assert.deepEqual(
  new PlumberRun(options(rawFile({ mods: ALL_ON })), { autopilot: true }).mods,
  PLUMBER_MODS_OFF,
  'the autopilot ignores modifiers',
)

/** A canvas stand-in that records what is drawn. */
function recorder() {
  const calls: { name: string; args: unknown[] }[] = []
  const gradient = { addColorStop() {} }
  const target: Record<string, unknown> = {
    canvas: { width: 480, height: 270 },
    measureText: (words: string) => ({ width: words.length * 6 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createPattern: () => null,
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  }
  const g = new Proxy(target, {
    get(obj, key: string) {
      if (key in obj) return obj[key]
      return (...args: unknown[]) => {
        calls.push({ name: key, args })
      }
    },
    set(obj, key: string, value) {
      obj[key] = value
      return true
    },
  })
  return { g: g as unknown as CanvasRenderingContext2D, calls }
}
const said = (calls: { name: string; args: unknown[] }[]) =>
  calls.filter((c) => c.name === 'fillText').map((c) => c.args[0])

// --- Physics: a lab course entered from a real file -----------------------
const blank = '.'.repeat(80)
const lab: StageDef = {
  code: '1-1',
  name: 'Modifier Lab',
  rows: [
    ...Array.from({ length: 20 }, () => blank),
    '..@.....p.....................K...............................................G.',
    ...Array.from(
      { length: 3 },
      () => '#'.repeat(40) + '.'.repeat(8) + '#'.repeat(32),
    ),
  ],
}
const quietLab: StageDef = {
  ...lab,
  rows: lab.rows.map((row) => row.replace('p', '.')),
}
const PIT_EDGE = 40 * TILE

type Private = {
  loadDef(def: StageDef): void
  stageClear(): void
  file: PlumberFile
  mode: string
  foes: unknown[]
}
const inner = (run: PlumberRun) => run as unknown as Private

/** File select, the map, then the lab in place of the course at her node. */
function labRun(choice: PlumberMods | undefined, def = quietLab) {
  const run = new PlumberRun(options(rawFile({ mods: choice })))
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  inner(run).loadDef(def)
  inner(run).mode = 'play'
  run.heroineSeed = 0
  return run
}

/** Run, then jump at frame 6 and hold it; the hero's path frame by frame. */
function jumpTrace(run: PlumberRun, frames = 90) {
  const frame = emptyInput()
  const trace: { x: number; y: number; vy: number }[] = []
  for (let i = 0; i < frames; i++) {
    frame.pressed = emptyInput().pressed
    frame.held.right = true
    frame.held.a = i >= 6 && i < 40
    if (i === 6) frame.pressed.a = true
    run.update(frame)
    trace.push({ x: run.hero.x, y: run.hero.y, vy: run.hero.vy })
  }
  return trace
}
const apex = (trace: { y: number }[]) => Math.min(...trace.map((p) => p.y))

const normalTrace = jumpTrace(labRun(undefined))
const makerTrace = jumpTrace(
  (() => {
    const run = new PlumberRun(options(), { customLevel: quietLab })
    run.heroineSeed = 0
    return run
  })(),
)
assert.deepEqual(
  normalTrace,
  makerTrace,
  'with every modifier off the campaign moves exactly as before',
)
for (const gravity of ['heavy', 'low'] as const) {
  const first = jumpTrace(labRun(mods({ gravity })))
  const second = jumpTrace(labRun(mods({ gravity })))
  assert.deepEqual(first, second, `${gravity} gravity is deterministic`)
}
const heavyApex = apex(jumpTrace(labRun(mods({ gravity: 'heavy' }))))
const lowApex = apex(jumpTrace(labRun(mods({ gravity: 'low' }))))
const normalApex = apex(normalTrace)
assert.ok(heavyApex > normalApex + 6, 'heavy gravity jumps lower')
assert.ok(lowApex < normalApex - 8, 'low gravity jumps higher')
console.log(
  `Jump rise: normal ${(21 * TILE - HERO_TALL - normalApex).toFixed(1)}px, ` +
    `heavy ${(21 * TILE - HERO_TALL - heavyApex).toFixed(1)}px, ` +
    `low ${(21 * TILE - HERO_TALL - lowApex).toFixed(1)}px`,
)

// Big Head draws a bigger head and changes nothing else.
const bigHeadRun = labRun(mods({ bigHead: true }))
assert.deepEqual(
  jumpTrace(bigHeadRun),
  normalTrace,
  'Big Head keeps the same path, collisions and hitbox',
)
assert.equal(HERO_HALF, 9)
assert.equal(HERO_TALL, 20)
const bigHeadDraw = recorder()
bigHeadRun.render(bigHeadDraw.g)
assert.ok(
  bigHeadDraw.calls.some((c) => c.name === 'clip'),
  'the head is redrawn through a clip',
)
assert.ok(
  bigHeadDraw.calls.some(
    (c) => c.name === 'scale' && (c.args[0] as number) > 1.4,
  ),
  'and drawn larger',
)
assert.ok(said(bigHeadDraw.calls).includes('UNRANKED'), 'HUD label shows')
const plainDraw = recorder()
labRun(undefined).render(plainDraw.g)
assert.ok(!said(plainDraw.calls).includes('UNRANKED'))
assert.ok(!plainDraw.calls.some((c) => c.name === 'clip'))

// --- No Damage: foes cannot hurt, pits still end a life ---------------------
function standBy(run: PlumberRun, frames: number) {
  const idle = emptyInput()
  for (let i = 0; i < frames && run.mode === 'play'; i++) run.update(idle)
}
const hurtable = labRun(undefined, lab)
standBy(hurtable, 240)
assert.ok(
  hurtable.hearts < 3 || hurtable.mode !== 'play',
  'without No Damage the pumpbug hurts her',
)
const shielded = labRun(mods({ noDamage: true }), lab)
const lives = shielded.lives
standBy(shielded, 240)
assert.equal(shielded.mode, 'play')
assert.equal(shielded.hearts, 3, 'No Damage ignores the pumpbug')
// The pit still kills.
const walk = emptyInput()
walk.held.right = true
for (let i = 0; i < 400 && shielded.mode === 'play'; i++) shielded.update(walk)
assert.equal(shielded.mode, 'dying', 'the pit still ends a life')
assert.ok(shielded.hero.x > PIT_EDGE - HERO_HALF)
// Recovery: she respawns, still unranked, with the file untouched.
for (let i = 0; i < 120 && shielded.mode !== 'play'; i++)
  shielded.update(emptyInput())
assert.equal(shielded.mode, 'play', 'she recovers after the death')
assert.equal(shielded.lives, lives - 1)
assert.equal(shielded.hearts, 3)
assert.equal(shielded.unranked, true)
assert.equal(shielded.save, undefined)

// --- Isolation: a modified clear leaves the file exactly as it was ----------
function enterOneOne(choice: PlumberMods | undefined) {
  const run = new PlumberRun(options(rawFile({ mods: choice })))
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mapNodeId, '1-1')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '1-1')
  return run
}
function clearToMap(run: PlumberRun) {
  inner(run).stageClear()
  for (let i = 0; i < 400 && run.mode !== 'map'; i++) run.update(emptyInput())
  for (let i = 0; i < 160 && (run.mapWalk || run.mapRevealTimer); i++)
    run.update(emptyInput())
  assert.equal(run.mode, 'map')
}

const normal = enterOneOne(undefined)
normal.gears.add('1-1')
clearToMap(normal)
const normalSave = readPlumberFile(normal.save)
assert.ok(normalSave.slots[0]!.done!.includes('1-1'), 'normal clears save')
assert.ok(normalSave.slots[0]!.gears!.includes('1-1'))
assert.ok(normal.drainFeats().includes('first-valve'))
assert.ok(nodeReachable('1-2', normal.progress))

const modded = enterOneOne(ALL_ON)
const before = JSON.stringify(inner(modded).file)
modded.gears.add('1-1')
modded.score += 5000
modded.deaths += 3
clearToMap(modded)
assert.equal(modded.save, undefined)
assert.equal(
  JSON.stringify(inner(modded).file),
  before,
  'no clear, Gear, record, quest or run memory reaches the file',
)
assert.equal(modded.done.has('1-1'), false, 'the clear is not kept')
assert.equal(modded.gears.has('1-1'), false, 'the Gear is not kept')
assert.equal(modded.score, 1200, 'the score returns to the file')
assert.equal(modded.deaths, 2, 'deaths return to the file')
assert.equal(modded.mapNodeId, '1-1', 'she is back where she started')
assert.equal(nodeReachable('1-2', modded.progress), false, 'no path opens')
assert.deepEqual(modded.drainFeats(), [], 'no achievement deeds')
assert.deepEqual(modded.mastered, [], 'no mastery')
assert.equal(inner(modded).file.quests, undefined, 'no quest progress')
assert.deepEqual(modded.mods, ALL_ON, 'the modifiers stay frozen')

// A modified game over keeps the file too, and records no run memory.
const doomed = enterOneOne(mods({ bigHead: true }))
doomed.lives = 1
doomed.hero.y = doomed.stage.rows * TILE + 80
for (let i = 0; i < 400 && !doomed.over; i++) doomed.update(emptyInput())
assert.equal(doomed.over, true)
assert.equal(doomed.save, undefined)
assert.equal(inner(doomed).file.album.runs, undefined)
assert.equal(inner(doomed).file.slots[0]!.lives, 4)

// A modified Endless run never sets a new best.
const endless = new PlumberRun(options(rawFile({ mods: ALL_ON })), {
  endless: true,
})
assert.equal(endless.unranked, true)
endless.distance = 999
;(endless as unknown as { rememberEndless(): void }).rememberEndless()
assert.equal(inner(endless).file.endlessBest, 40)
assert.equal(endless.save, undefined)

// Erasing a file from a sandbox game is refused (it could never be kept).
const eraser = new PlumberRun(options(rawFile({ mods: ALL_ON })))
press(eraser, 'start')
press(eraser, 'y')
press(eraser, 'y')
assert.ok(inner(eraser).file.slots[0], 'the sandbox cannot erase a file')

// --- Wiring: the cabinet, the page and the pane --------------------------
const source = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')
const cabinet = source('../../components/arcade/arcade-cabinet.vue')
assert.match(
  cabinet,
  /\(game as \{ unranked\?: boolean \}\)\.unranked === true\) \{\s*qualifies = false/,
  'the cabinet skips run achievements and score entry for unranked games',
)
const page = source('../../pages/play/save-the-plumber.vue')
assert.match(page, /@click="go\('mods'\)"/, 'the title menu opens the pane')
assert.match(page, /screen === 'mods'/)
assert.match(page, /MODS ON · UNRANKED/, 'the header labels unranked play')
const pane = source('../../components/arcade/plumber-modifiers.vue')
assert.match(pane, /plumber\.resetMods\(\)/, 'the pane can reset')
assert.match(pane, /:disabled="!mod\.unlocked"/, 'locked modifiers disable')
assert.match(pane, /:aria-pressed="mod\.on"/, 'and show what is active')
assert.match(pane, /'UNRANKED'/)

console.log('Save the Plumber modifiers: unlocks, isolation and physics OK')
