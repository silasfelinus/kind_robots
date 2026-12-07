// Save the Plumber carryable moss lantern (conductor save-the-plumber t-040,
// GEN2-WORLDS.md 3-2 Rootcellar: "Combine carrying with light: a moss lantern
// lights a short radius, and scale plates need fruit or Gurgle's weight").
// Played through the real update loop: the lantern glows where it rests, X
// lifts it and its wider light follows her, she never bounces on it, Down+X
// sets it down, a toss carries its light ahead, a resting lantern weighs a
// scale plate, a hit drops it, and one lost down a pit relights at home. In
// the real 3-2 she picks the lantern up beside the start and carries it down
// the weight-gated root tunnel, where it holds the plate and lights the room.
import assert from 'node:assert/strict'
import {
  CARRY_LANTERN_GLOW,
  PlumberRun,
  RESTING_LANTERN_GLOW,
} from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  parseStage,
  SOLID_SLUICE,
  STAGE_GLYPHS,
  TILE,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { MAKER_TILES } from '../arcade/games/savePlumberMaker'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
const COLS = 60
const FLOOR = 21 * TILE
const SLUICE = 30

function lab(
  lantern: number,
  extra: (line: string[], row: number) => void = () => {},
): StageDef {
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: COLS }, () => '.')
    if (row >= 21) line.fill('#')
    if (row === 20) {
      line[3] = '@'
      line[lantern] = '{'
      line[COLS - 3] = 'G'
    }
    extra(line, row)
    rows.push(line.join(''))
  }
  return { code: '3-2', name: 'Lantern lab', rows, dark: true }
}

function labRun(def: StageDef) {
  const run = new PlumberRun(options, { customLevel: def })
  run.heroineSeed = 2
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
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
function walkTo(run: PlumberRun, col: number, frames = 400) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < frames; i++) {
    if (Math.abs(run.hero.x - centre) < 3) break
    frame(run, [run.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 10; i++) frame(run)
}
function settle(run: PlumberRun, frames = 60) {
  for (let i = 0; i < frames; i++) frame(run)
}
const lantern = (run: PlumberRun) => run.fruits.find((f) => f.lantern)!

// 1. The glyph is parsed, offered in the Maker and kept apart from springfruit.
assert.ok(STAGE_GLYPHS.includes('{'), 'the parser accepts { as a lantern')
assert.ok(MAKER_TILES.has('{'), 'the Maker palette offers the lantern')
assert.ok(CARRY_LANTERN_GLOW > RESTING_LANTERN_GLOW)
{
  const run = labRun(lab(10, (line, row) => row === 20 && (line[20] = 'x')))
  assert.equal(run.fruits.length, 2)
  assert.equal(run.fruits.filter((f) => f.lantern).length, 1)
}

// 2. At rest it glows a short radius; walking past does nothing.
{
  const run = labRun(lab(10))
  const glow = lantern(run)
  assert.equal(glow.state, 'resting')
  assert.ok(run.lanternLit(10 * TILE + 8, FLOOR - 16), 'lit beside it')
  assert.ok(!run.lanternLit(30 * TILE, FLOOR - 16), 'dark far away')
  walkTo(run, 16)
  assert.equal(glow.state, 'resting', 'walking past does not lift it')
  assert.equal(glow.x, 10 * TILE + 8)
}

// 3. Landing on it never bounces her the way springfruit does.
{
  const run = labRun(lab(10))
  walkTo(run, 10)
  frame(run, ['a'], ['a'])
  let landed = false
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    assert.ok(run.hero.y > 12 * TILE, 'no spring off the lantern')
    if (run.ground && i > 10) landed = true
  }
  assert.ok(landed)
  assert.equal(run.sprung, false)
}

// 4. X lifts it; its wider light follows her; Down+X sets it at her feet.
{
  const run = labRun(lab(8))
  walkTo(run, 7)
  frame(run, [], ['x'])
  const held = lantern(run)
  assert.equal(held.state, 'held')
  assert.equal(run.heldFruit, held)
  walkTo(run, 30)
  assert.equal(held.x, run.hero.x, 'the lantern travels with her')
  const far = run.hero.x + CARRY_LANTERN_GLOW - 20
  assert.ok(run.lanternLit(far, run.hero.y), 'carried light reaches far')
  assert.ok(
    !run.lanternLit(30 * TILE + 8 - CARRY_LANTERN_GLOW - 40, run.hero.y),
  )
  frame(run, ['down'], ['x'])
  settle(run, 30)
  assert.equal(held.state, 'resting')
  assert.equal(run.heldFruit, null)
  assert.ok(Math.abs(held.x - run.hero.x) < TILE)
  assert.equal(held.y, FLOOR)
  assert.ok(
    !run.lanternLit(held.x + CARRY_LANTERN_GLOW - 20, held.y - 10),
    'set down, it shrinks back to a short radius',
  )
}

// 5. A toss throws its light ahead; it lands and keeps glowing there.
{
  const run = labRun(lab(8))
  walkTo(run, 7)
  frame(run, [], ['x'])
  walkTo(run, 12)
  frame(run, [], ['x'])
  settle(run, 80)
  const tossed = lantern(run)
  assert.equal(tossed.state, 'resting')
  assert.ok(tossed.x > run.hero.x + TILE * 2, 'it flies ahead')
  assert.ok(run.lanternLit(tossed.x, tossed.y - 10))
}

// 6. Set on a scale plate it holds the sluice open; lifting it drops the gate.
{
  const run = labRun(
    lab(8, (line, row) => {
      if (row === 20) line[20] = '_'
      if (row >= 15 && row <= 20) line[SLUICE] = 'Z'
    }),
  )
  assert.equal(run.solidAt(SLUICE, 18), SOLID_SLUICE)
  walkTo(run, 7)
  frame(run, [], ['x'])
  walkTo(run, 19)
  settle(run, 25)
  frame(run, ['down'], ['x'])
  settle(run, 20)
  assert.equal(run.plates[0]!.down, true, 'the lantern weighs the plate')
  assert.equal(run.sluiceOpen, true)
  frame(run, [], ['x'])
  settle(run, 10)
  assert.equal(run.heldFruit, lantern(run))
  assert.equal(run.sluiceOpen, false, 'lifting it drops the gate')
}

// 7. A hit drops it where she stands; one lost down a pit relights at home.
{
  const run = labRun(
    lab(8, (line, row) => {
      if (row === 20) line[16] = 'p'
    }),
  )
  walkTo(run, 7)
  frame(run, [], ['x'])
  for (let i = 0; i < 200 && run.heldFruit; i++) frame(run, ['right'])
  assert.equal(run.heldFruit, null, 'the pumpbug knocks it loose')
  settle(run, 40)
  assert.equal(lantern(run).state, 'resting')
}
{
  const run = labRun(
    lab(8, (line, row) => {
      if (row >= 21) for (let col = 14; col <= 17; col++) line[col] = '.'
    }),
  )
  walkTo(run, 7)
  frame(run, [], ['x'])
  walkTo(run, 12)
  frame(run, [], ['x'])
  settle(run, 120)
  const lost = lantern(run)
  assert.equal(lost.state, 'resting')
  assert.equal(lost.x, 8 * TILE + 8, 'it relights back home')
  assert.equal(lost.y, FLOOR)
}

// 8. Rootcellar (3-2): the lantern waits beside the start, and she can carry
// it down the weight-gated root tunnel, where it lights the dark room and
// holds the plate so the sluice lifts. Her own springfruit stays in place.
{
  const rootcellar = CAMPAIGN.find((stage) => stage.code === '3-2')!
  assert.equal(rootcellar.dark, true)
  const homes = parseStage(rootcellar).spawns.filter(
    (spawn) => spawn.kind === 'carry-lantern',
  )
  assert.deepEqual(
    homes.map((spawn) => [spawn.col, spawn.row]),
    [[6, 20]],
  )
  const run = labRun(rootcellar)
  assert.equal(run.fruits.filter((f) => !f.lantern).length, 1)
  walkTo(run, 5)
  frame(run, [], ['x'])
  const carried = lantern(run)
  assert.equal(run.heldFruit, carried, 'she lifts the lantern at the start')
  walkTo(run, 9)
  frame(run, [], ['down'])
  assert.ok(run.activePipeRoom, 'the lantern goes down the root tunnel')
  assert.equal(run.heldFruit, carried)
  assert.equal(run.solidAt(78, 7), SOLID_SLUICE)
  assert.ok(run.lanternLit(run.hero.x + 100, run.hero.y), 'it lights the room')
  walkTo(run, 69)
  settle(run, 25)
  frame(run, ['down'], ['x'])
  settle(run, 20)
  assert.equal(run.plates[0]!.down, true, 'the lantern holds the plate')
  assert.equal(run.sluiceOpen, true)
  const before = run.tokens
  walkTo(run, 84)
  assert.equal(run.tokens, before + 2, 'the opened route reaches both tokens')
  walkTo(run, 65)
  frame(run, [], ['down'])
  assert.equal(run.activePipeRoom, undefined, 'she leaves safely')
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3)
}

console.log('save-the-plumber carryable moss lantern and Rootcellar tunnel ok')
