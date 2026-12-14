// Save the Plumber Bellows Glider (conductor save-the-plumber t-058,
// GEN2-WORLDS.md section 2 and 5-2): "A bellows pack with canvas fins. Hold
// jump to glide. Tap jump to pump short lifts, each draining the pressure
// gauge on her back. The gauge refills on the ground or inside updrafts.
// Rain from umbrella mites soaks the canvas (no lift for 3 s). Paper kites
// tangle the fins. No carrying while gliding." Played through the real
// update loop on small lab courses: the pickup and the power slot (reserve,
// saves, Maker tile), the glide, pumps and the gauge, the mite-rain soak,
// the kite tangle and the no-carry rule. The Sailwing keeps its own rules:
// no pumps, no soak, and a kite still costs it. Windmill Platform's own
// glider routes are in verifyCabinetSavePlumberWindmill.test.ts.
import assert from 'node:assert/strict'
import {
  BELLOWS_PUMP,
  BELLOWS_PUMP_COST,
  BELLOWS_REFILL,
  BELLOWS_SOAK,
  HERO_TALL,
  PlumberRun,
  type PlumberPower,
} from '../arcade/games/savePlumberPreview'
import {
  parseStage,
  STAGE_GLYPHS,
  TILE,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { MAKER_GROUPS, MAKER_TILES } from '../arcade/games/savePlumberMaker'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import {
  PLUMBER_POWERS,
  readPlumberFile,
  readPlumberSlot,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Notes = Parameters<NonNullable<PlumberRun['sound']['playNotes']>>[0]
const COLS = 60
const FLOOR = 21
/** The top of the lab's tall tower: she glides off it to the east. */
const TOWER = { row: 8, from: 2, to: 6 }
const SAIL_FALL = 1.8

function lab(
  extra: (line: string[], row: number) => void = () => {},
  more: Partial<StageDef> = {},
): StageDef {
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: COLS }, () => '.')
    if (row >= FLOOR) line.fill('#')
    if (row >= TOWER.row) line.fill('B', TOWER.from, TOWER.to + 1)
    if (row === FLOOR - 1) {
      line[10] = '@'
      line[COLS - 3] = 'G'
    }
    extra(line, row)
    rows.push(line.join(''))
  }
  return { code: '5-2', name: 'Bellows lab', rows, ...more }
}

function labRun(def: StageDef, sounds: string[] = [], notes?: Notes[]) {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: {
        play: (name: string) => sounds.push(name),
        ...(notes ? { playNotes: (n: Notes) => notes.push(n) } : {}),
      },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
function place(run: PlumberRun, col: number, row: number) {
  run.hero.x = col * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground, `standing on row ${row}`)
}
function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE
  for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 2; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  for (let i = 0; i < 8; i++) frame(run)
}
/** Off the tower top to the east with A held: the glide's samples. */
function glideOff(run: PlumberRun, frames = 60) {
  place(run, TOWER.to - 0.5, TOWER.row)
  const ys: number[] = []
  let fastest = 0
  frame(run, ['a', 'right'], ['a'])
  for (let i = 0; i < frames && !run.ground; i++) {
    frame(run, ['a', 'right'])
    ys.push(run.hero.y)
    if (i > 20) fastest = Math.max(fastest, run.hero.vy)
  }
  return { ys, fastest }
}

// 1. The power slot: glyph, Maker tile, pickup, reserve and saves.
assert.ok(STAGE_GLYPHS.includes('7'), 'the parser accepts 7 as the glider')
assert.ok(MAKER_TILES.has('7'), 'the Maker offers the Bellows Glider')
assert.ok(
  MAKER_GROUPS.some((group) =>
    group.tiles.some(
      (tile) => tile.key === '7' && tile.label.startsWith('Bellows Glider'),
    ),
  ),
)
assert.ok(PLUMBER_POWERS.includes('bellows'))
{
  const def = lab((line, row) => {
    if (row === FLOOR - 1) line[14] = '7'
  })
  assert.deepEqual(
    parseStage(def)
      .spawns.filter((s) => s.kind === 'power-bellows')
      .map((s) => [s.col, s.row]),
    [[14, FLOOR - 1]],
  )
  const run = labRun(def)
  run.power = 'sailwing'
  walkTo(run, 14.5)
  assert.equal(run.power, 'bellows', 'the pickup grants the Bellows Glider')
  assert.equal(run.reserve, 'sailwing', 'the Sailwing banks in the reserve')
}
{
  const slot = {
    heroine: 2,
    stage: 0,
    node: '5-2',
    score: 0,
    lives: 3,
    tokens: 0,
  }
  const kept = readPlumberSlot({
    ...slot,
    power: 'bellows',
    reserve: 'bellows',
  })!
  assert.equal(kept.power, 'bellows', 'a save keeps the Bellows Glider')
  assert.equal(kept.reserve, 'bellows')
  const old = readPlumberFile({
    v: 3,
    active: 0,
    slots: [{ ...slot, power: 'sailwing', reserve: 'sailwing' }],
  })
  assert.equal(old.slots[0]!.power, 'sailwing', 'old Sailwing saves still load')
  assert.equal(old.slots[0]!.reserve, 'sailwing')
}

// 2. Hold jump to glide: the same glide as the Sailwing, capped at its fall.
{
  const bellows = labRun(lab())
  bellows.power = 'bellows'
  const sail = labRun(lab())
  sail.power = 'sailwing'
  const a = glideOff(bellows)
  const b = glideOff(sail)
  assert.deepEqual(a.ys, b.ys, 'the Bellows glide matches the Sailwing glide')
  assert.ok(a.fastest <= SAIL_FALL, 'a held glide sinks slowly')
  const plain = labRun(lab())
  plain.power = 'bellows'
  place(plain, TOWER.to - 0.5, TOWER.row)
  frame(plain, ['right'], ['a'])
  let fastest = 0
  for (let i = 0; i < 40 && !plain.ground; i++) {
    frame(plain, ['right'])
    fastest = Math.max(fastest, plain.hero.vy)
  }
  assert.ok(fastest > SAIL_FALL, 'without jump held she falls')
}

// 3. Tap jump to pump: three pumps drain a full gauge, a fourth wheezes;
// a tap on the way up is not a pump; the ground refills the gauge.
{
  const sounds: string[] = []
  const notes: Notes[] = []
  const run = labRun(lab(), sounds, notes)
  run.power = 'bellows'
  place(run, TOWER.to - 0.5, TOWER.row)
  frame(run, ['a', 'right'], ['a'])
  frame(run, ['right'])
  frame(run, ['a', 'right'], ['a'])
  assert.ok(run.hero.vy < 0, 'still rising')
  assert.equal(run.bellowsPressure, 1, 'a tap on the way up is no pump')
  const taps: { vy: number; gauge: number; warned: boolean }[] = []
  for (let i = 0; i < 300 && taps.length < 4 && !run.ground; i++) {
    if (run.hero.vy > 1) {
      frame(run, ['right'])
      const before = sounds.length
      frame(run, ['a', 'right'], ['a'])
      taps.push({
        vy: run.hero.vy,
        gauge: run.bellowsPressure,
        warned: sounds.slice(before).includes('warn'),
      })
    } else frame(run, ['a', 'right'])
  }
  assert.equal(taps.length, 4)
  for (const [k, tap] of taps.slice(0, 3).entries()) {
    assert.ok(
      Math.abs(tap.vy - (BELLOWS_PUMP + 0.43)) < 1e-9,
      `pump ${k + 1} lifts her`,
    )
    assert.ok(Math.abs(tap.gauge - (1 - BELLOWS_PUMP_COST * (k + 1))) < 1e-9)
    assert.equal(tap.warned, false)
  }
  assert.ok(taps[3]!.vy > 0, 'an empty gauge lifts nothing')
  assert.equal(taps[3]!.gauge, taps[2]!.gauge, 'and drains nothing')
  assert.ok(taps[3]!.warned, 'it wheezes')
  assert.ok(notes.includes(PLUMBER_ACTION_CUES.updraft.notes), 'a pump puffs')
  for (let i = 0; i < 400 && !run.ground; i++) frame(run, ['a'])
  const landed = run.bellowsPressure
  for (let i = 0; i < 1 / BELLOWS_REFILL; i++) frame(run)
  assert.ok(landed < 1 && run.bellowsPressure === 1, 'the ground refills it')
}

// 4. Updrafts lift the open fins and refill the gauge.
{
  const def = lab(undefined, {
    updrafts: [{ from: 9, to: 14, top: 2, bottom: 19 }],
  })
  const run = labRun(def)
  run.power = 'bellows'
  place(run, 11, FLOOR)
  run.bellowsPressure = 0.1
  frame(run, ['a'], ['a'])
  let rose = false
  let full = false
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    if (run.hero.vy < -1 && i > 30) rose = true
    if (!run.ground && run.bellowsPressure === 1) full = true
  }
  assert.ok(rose, 'the updraft lifts her open fins')
  assert.ok(full, 'and refills the gauge while she is aloft')
}

// 5. Mite rain soaks the canvas for three seconds: no glide, no pump and no
// updraft lift until it dries. An umbrella mite rains only while it floats.
{
  const def = lab(undefined, {
    miteRain: { from: 18, to: 32, period: 20, offsets: [-6], max: 1, drift: 1 },
  })
  const notes: Notes[] = []
  const run = labRun(def, [], notes)
  run.power = 'bellows'
  place(run, 30, FLOOR)
  for (let i = 0; i < 300 && !run.bellowsSoaked; i++) frame(run)
  assert.equal(run.bellowsSoaked, BELLOWS_SOAK, 'the mite rain soaks her')
  assert.ok(notes.includes(PLUMBER_ACTION_CUES.crateCreak.notes), 'a creak')
  const mite = run.foes.find((f) => f.kind === 'umbrella-mite')!
  assert.ok(mite.vy > 0 && mite.y < run.hero.y, 'from a mite floating above')
  walkTo(run, 9)
  assert.ok(run.bellowsSoaked > 0, 'still wet')
  assert.equal(run.finsOpen, false)
  place(run, TOWER.to - 0.5, TOWER.row)
  frame(run, ['a', 'right'], ['a'])
  let fastest = 0
  let pumped = false
  for (let i = 0; i < 60 && !run.ground; i++) {
    frame(run, ['a', 'right'])
    fastest = Math.max(fastest, run.hero.vy)
    if (i === 20) {
      frame(run, ['right'])
      frame(run, ['a', 'right'], ['a'])
      pumped = run.hero.vy < 0
    }
  }
  assert.ok(fastest > SAIL_FALL, 'soaked fins do not glide')
  assert.equal(pumped, false, 'soaked bellows do not pump')
  assert.equal(run.bellowsPressure, 1)
  for (let i = 0; i < BELLOWS_SOAK && run.bellowsSoaked; i++) frame(run)
  assert.equal(run.bellowsSoaked, 0, 'dry within three seconds')
  assert.ok(glideOff(run).fastest <= SAIL_FALL, 'dry fins glide again')
  // The Sailwing has no canvas to soak.
  const sail = labRun(def)
  sail.power = 'sailwing'
  place(sail, 30, FLOOR)
  for (let i = 0; i < 300; i++) frame(sail)
  assert.equal(sail.bellowsSoaked, 0, 'mite rain leaves the Sailwing alone')
}

// 6. Paper kites tangle the fins: the kite crumples, she is not hurt, and
// she falls until she lands. The same kite still costs a Sailwing.
{
  const def = lab((line, row) => {
    if (row === 8) line[20] = 'y'
  })
  let found = -1
  for (let wait = 0; wait < 240 && found < 0; wait += 4) {
    const run = labRun(def)
    run.power = 'bellows'
    for (let i = 0; i < wait; i++) frame(run)
    const { fastest } = glideOff(run, 120)
    if (run.bellowsTangled || (run.ground && fastest > SAIL_FALL)) found = wait
  }
  assert.ok(found >= 0, 'a glide meets the kite')
  const run = labRun(def)
  run.power = 'bellows'
  for (let i = 0; i < found; i++) frame(run)
  const hearts = run.hearts
  place(run, TOWER.to - 0.5, TOWER.row)
  frame(run, ['a', 'right'], ['a'])
  let fastest = 0
  let kite: PlumberRun['foes'][number] | undefined
  for (let i = 0; i < 120 && !run.ground; i++) {
    frame(run, ['a', 'right'])
    if (run.bellowsTangled) {
      kite ??= run.foes.find((f) => f.kind === 'paper-kite' && f.fade > 0)
      fastest = Math.max(fastest, run.hero.vy)
    }
  }
  assert.ok(kite, 'the kite crumples on her fins')
  assert.ok(fastest > SAIL_FALL, 'tangled fins do not glide')
  assert.equal(run.hearts, hearts, 'a tangle is not a hit')
  assert.equal(run.power, 'bellows', 'and keeps the glider')
  frame(run)
  assert.equal(run.bellowsTangled, false, 'landing frees the fins')

  const sail = labRun(def)
  sail.power = 'sailwing'
  for (let i = 0; i < found; i++) frame(sail)
  place(sail, TOWER.to - 0.5, TOWER.row)
  frame(sail, ['a', 'right'], ['a'])
  for (let i = 0; i < 120 && !sail.ground && sail.power; i++)
    frame(sail, ['a', 'right'])
  assert.equal(sail.power, null, 'the same kite still costs the Sailwing')
}

// 7. No carrying while gliding: full hands close the fins, and nothing is
// lifted while she glides.
{
  const def = lab((line, row) => {
    if (row === FLOOR - 1) line[30] = 'r'
  })
  const stun = (run: PlumberRun) => {
    const roller = run.foes.find((f) => f.kind === 'rivet-roller')!
    run.hero.x = roller.x
    run.hero.y = roller.y - 60 - HERO_TALL
    run.hero.vy = 2
    for (let i = 0; i < 40 && roller.state !== 'stunned'; i++) frame(run)
    assert.equal(roller.state, 'stunned', 'a stomp stuns the roller')
    run.hero.x = roller.x - 40
    for (let i = 0; i < 60 && !run.ground; i++) frame(run)
    return roller
  }
  const run = labRun(def)
  run.power = 'bellows'
  const roller = stun(run)
  run.hero.x = roller.x - 20
  run.facing = 1
  for (let i = 0; i < 30; i++) frame(run)
  frame(run, ['down'], ['x'])
  assert.equal(run.heldRoller, roller, 'she grabs the stunned roller')
  assert.equal(run.finsOpen, false, 'full hands close the fins')
  frame(run, ['a'], ['a'])
  let fastest = 0
  let tapped = false
  let pumped = false
  for (let i = 0; i < 60 && !run.ground; i++) {
    frame(run, ['a'])
    fastest = Math.max(fastest, run.hero.vy)
    if (run.hero.vy > 1 && !tapped) {
      tapped = true
      frame(run)
      frame(run, ['a'], ['a'])
      pumped = run.hero.vy < 0
    }
  }
  assert.ok(tapped)
  assert.ok(fastest > SAIL_FALL, 'no glide while she carries')
  assert.equal(pumped, false, 'no pump while she carries')

  // Gliding down beside a stunned roller, a grab lifts nothing; falling
  // with jump released, the same grab lifts it.
  const grab = (power: PlumberPower, glide: boolean) => {
    const r = labRun(def)
    r.power = power
    const foe = stun(r)
    for (let i = 0; i < 40; i++) frame(r)
    r.facing = 1
    r.hero.x = foe.x - 24
    r.hero.y = foe.y - HERO_TALL - 18
    r.hero.vy = 1.5
    r.ground = false
    frame(r, glide ? ['a'] : [])
    if (glide) assert.equal(r.bellowsGliding, true, 'gliding beside it')
    frame(r, glide ? ['a', 'down'] : ['down'], ['x'])
    return r.heldRoller !== null
  }
  assert.equal(grab('bellows', true), false, 'nothing is lifted mid-glide')
  assert.equal(grab('bellows', false), true, 'a plain fall still grabs')
}

// 8. The Sailwing keeps its rules: a tap while it glides is not a pump.
{
  const run = labRun(lab())
  run.power = 'sailwing'
  place(run, TOWER.to - 0.5, TOWER.row)
  frame(run, ['a', 'right'], ['a'])
  for (let i = 0; i < 60 && run.hero.vy <= 1; i++) frame(run, ['a', 'right'])
  frame(run, ['right'])
  frame(run, ['a', 'right'], ['a'])
  assert.ok(run.hero.vy > 0, 'the Sailwing never pumps')
}

console.log('Save the Plumber Bellows Glider: ok')
