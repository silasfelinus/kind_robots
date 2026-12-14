// Neon Tiles (7-1, Conductor t-074): real input witnesses for the new
// rooftop materials and blinking letter signs. The legacy spine is retained;
// connected timing, the attic high road, and Neon Rush are later slices.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  NEON_ROOF_END,
  NEON_ROOF_ROW,
  NEON_ROOF_START,
  NEON_SIGNS,
  SOLID_BRIDGE,
  SOLID_GROUND,
  SOLID_ICE,
  TILE,
  neonSignLetter,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-1')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
const floor = NEON_ROOF_ROW
const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
assert.equal(stage.cols, NEON_ROOF_END)
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'goal').map((s) => [s.col, s.row]),
  [[NEON_ROOF_END - 5, floor - 1]],
)
for (const sign of NEON_SIGNS) {
  assert.equal(tile(sign.from - 1, floor), SOLID_GROUND)
  assert.equal(tile(sign.to + 1, floor), SOLID_GROUND)
  assert.equal(
    Array.from({ length: sign.word.length }, (_, i) =>
      neonSignLetter(sign.from + i, floor),
    ).join(''),
    sign.word,
  )
  for (let col = sign.from; col <= sign.to; col++) {
    assert.equal(tile(col, floor), SOLID_BRIDGE)
    for (let row = floor + 1; row < stage.rows; row++)
      assert.equal(tile(col, row), 0)
  }
}
assert.equal(tile(NEON_ROOF_START + 3, floor), SOLID_ICE)

function fromMap(heroine = 3) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-1', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.stage.code, def.code)
  return run
}

/** Localized starting position only; every crossing is real input. */
function stand(run: PlumberRun, col: number) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = floor * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  assert.equal(feetRow(run), floor)
}

// The glazed roof holds momentum after releasing a direction. Compare a
// plain roof and the glazed tile with the same initial walking input.
function drift(col: number) {
  const run = fromMap()
  stand(run, col)
  for (let i = 0; i < 20; i++) frame(run, ['right'])
  const x = run.hero.x
  for (let i = 0; i < 12; i++) frame(run)
  return run.hero.x - x
}
const glazed = drift(NEON_ROOF_START + 2)
const plain = drift(NEON_ROOF_START - 12)
assert.ok(glazed > plain + 5, `glazed momentum ${glazed} vs plain ${plain}`)

// A lit sign supports a walking heroine, while the identical unlit
// crossing falls. Wait for a new phase on the bank, not on the sign.
for (const lit of [false, true]) {
  const run = fromMap(lit ? 0 : 3)
  const sign = NEON_SIGNS[0]!
  stand(run, sign.from - 2)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick) === lit; i++) frame(run)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick) !== lit; i++) frame(run)
  assert.equal(run.bridgeLit(run.tick), lit)
  assert.equal(run.solidAt(sign.from, floor), lit ? SOLID_BRIDGE : 0)
  for (
    let i = 0;
    i < 100 && modeOf(run) === 'play' && run.hero.x < (sign.to + 2.5) * TILE;
    i++
  )
    frame(run, ['right'])
  if (lit) {
    assert.equal(modeOf(run), 'play')
    assert.ok(run.hero.x >= (sign.to + 2.5) * TILE)
    assert.equal(feetRow(run), floor)
    assert.equal(run.deaths, 0)
  } else {
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying')
  }
}

// Play the whole new rooftop extension. Wait on each near bank until a
// fresh lit phase, then run across. Every sign remains optional to timing
// with a sufficiently long jump; this witness deliberately uses the pulse.
{
  const run = fromMap()
  stand(run, NEON_ROOF_START + 1)
  let ticks = 0
  for (const sign of NEON_SIGNS) {
    for (let i = 0; i < 500 && run.hero.x < (sign.from - 4) * TILE; i++) {
      assert.equal(modeOf(run), 'play')
      frame(run, ['right'])
      ticks++
    }
    for (let i = 0; i < 30; i++) {
      frame(run)
      ticks++
    }
    assert.ok(run.hero.x < sign.from * TILE, 'waiting on the bank')
    for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) {
      frame(run)
      ticks++
    }
    for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++) {
      frame(run)
      ticks++
    }
    for (let i = 0; i < 140 && run.hero.x < (sign.to + 3) * TILE; i++) {
      assert.equal(modeOf(run), 'play')
      frame(run, ['right', 'b'])
      ticks++
    }
    assert.ok(run.hero.x >= (sign.to + 3) * TILE)
    assert.equal(feetRow(run), floor)
  }
  for (let i = 0; i < 400 && modeOf(run) === 'play'; i++) {
    frame(run, ['right'])
    ticks++
  }
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 0)
  console.log(
    `Neon Tiles rooftop strip: ${(ticks / 60).toFixed(2)} s, zero deaths; glazed drift ${glazed.toFixed(1)} px vs ${plain.toFixed(1)} px`,
  )
}
