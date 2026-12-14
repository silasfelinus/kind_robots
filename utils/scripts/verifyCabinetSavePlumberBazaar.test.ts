import assert from 'node:assert/strict'
import {
  BAZAAR_DRAIN,
  CAMPAIGN,
  SOLID_BLOCK,
  SOLID_LEDGE,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-3')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const { grate, tower, outlet, decks, valve } = BAZAAR_DRAIN
const modeOf = (run: PlumberRun): string => run.mode

assert.equal(stage.cols, tower.right + 1)
assert.deepEqual(def.secretExit, valve)
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
const entry = stage.doors.find(
  (door) => door.col === grate.col && door.row === grate.row,
)!
assert.ok(entry)
assert.equal(stage.doors[entry.to]!.col, outlet.col)
assert.equal(stage.doors[entry.to]!.row, outlet.row)
for (let row = 0; row < stage.rows; row++)
  assert.equal(stage.solid[row * stage.cols + tower.left], SOLID_BLOCK)
for (const deck of decks)
  for (let col = deck.from; col <= deck.to; col++)
    assert.equal(stage.solid[deck.row * stage.cols + col], SOLID_LEDGE)
assert.equal(valve.row + 1, decks.at(-1)!.row)

for (const heroine of [0, 3]) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-3', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.stage.code, '7-3')

  // Localized witness at the drain; the pipe and ascent use player input.
  run.hero.x = (grate.col + 0.5) * TILE
  run.hero.y = grate.row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), outlet.col)
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), outlet.row)
  for (const deck of decks)
    assert.ok(
      jumpTo(run, deck.from + 2.5, deck.row),
      `water tower deck ${deck.row}`,
    )
  walkTo(run, valve.col + 0.5)
  frame(run, [], ['down'])
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 0)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.secrets.has('7-3'))
}

console.log('Midnight Plumbing Bazaar: drain and tower secret input witnesses')
