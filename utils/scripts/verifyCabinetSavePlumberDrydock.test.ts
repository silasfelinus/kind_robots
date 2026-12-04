import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  DRYDOCK_KEEL,
  enclosedPipeRooms,
  parseStage,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const index = CAMPAIGN.findIndex((stage) => stage.code === '2-4')
const def = CAMPAIGN[index]!
const keel = DRYDOCK_KEEL
const stage = parseStage(def)
assert.equal(def.name, 'Tidal Drydock')
assert.equal(def.gurgleWaits, true)
assert.deepEqual(stage.doors, [
  { ...keel.entry, to: 1 },
  { ...keel.exit, to: 0 },
])
assert.deepEqual(enclosedPipeRooms(stage), [
  {
    left: keel.left * TILE,
    top: keel.roof * TILE,
    right: (keel.right + 1) * TILE,
    bottom: (keel.bottom + 1) * TILE,
  },
])
assert.deepEqual(
  stage.spawns.filter((spawn) => spawn.kind === 'gear'),
  [{ kind: 'gear', ...keel.gear }],
)

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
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
const feet = (run: PlumberRun) => Math.round(run.hero.y + HERO_TALL)
const center = (col: number) => col * TILE + TILE / 2
function walkTo(run: PlumberRun, col: number) {
  const x = center(col)
  for (let i = 0; i < 500 && Math.abs(run.hero.x - x) > 3; i++) {
    frame(run, [run.hero.x < x ? 'right' : 'left'])
    assert.equal(run.mode, 'play')
  }
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(Math.abs(run.hero.x - x) < 10, 'reached pipe or reward')
}

// Seed at the existing gangway checkpoint. All movements from here are
// actual d-pad and pipe inputs; this is a local secret-route regression.
const run = new PlumberRun(options, { customLevel: def })
run.mode = 'play'
run.hero.x = center(129)
run.hero.y = 19 * TILE - HERO_TALL
run.hero.vx = run.hero.vy = 0
frame(run)
assert.equal(feet(run), 19 * TILE)
walkTo(run, keel.entry.col)
assert.equal(run.ground, true)
frame(run, [], ['down'])
assert.equal(run.hero.x, center(keel.exit.col))
assert.ok(run.activePipeRoom)
assert.equal(feet(run), keel.exit.row * TILE)
const before = run.tokens
walkTo(run, keel.gear.col)
assert.ok(run.gear?.taken)
assert.ok(run.gears.has(def.code))
assert.equal(run.tokens, before + 2)
walkTo(run, keel.exit.col)
frame(run, [], ['down'])
assert.equal(run.hero.x, center(keel.entry.col))
assert.equal(run.activePipeRoom, undefined)
assert.equal(feet(run), keel.entry.row * TILE)
frame(run, [], ['down'])
walkTo(run, keel.gear.col)
assert.equal(run.tokens, before + 2, 'no repeat token farming')
walkTo(run, keel.exit.col)
frame(run, [], ['down'])
assert.equal(run.deaths, 0)
assert.equal(run.save, undefined)

// On a real campaign save, the travelling companion waits outside the dock.
const traveling = readPlumberFile({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: index,
      node: '2-castle',
      score: 0,
      lives: 3,
      tokens: 0,
      gurgle: true,
    },
  ],
})
const campaign = new PlumberRun({ ...options, resume: traveling })
campaign.loadStage(index)
campaign.mode = 'play'
assert.equal(campaign.gurgle, null)
assert.ok(campaign.gurgleWaiting)
walkTo(campaign, stage.start.col + 1)
frame(campaign, ['down'], ['x'])
assert.equal(campaign.gurgle, null)
assert.ok(campaign.gurgleWaiting)
const lives = campaign.lives
;(campaign as unknown as { die(): void }).die()
for (let i = 0; i < 400 && campaign.mode !== 'play'; i++) frame(campaign)
assert.equal(campaign.lives, lives - 1)
assert.equal(campaign.mode, 'play')
assert.equal(campaign.gurgle, null)
assert.ok(campaign.gurgleWaiting)

console.log('Tidal Drydock: under-keel pipe, Gear, return and Gurgle wait OK')
