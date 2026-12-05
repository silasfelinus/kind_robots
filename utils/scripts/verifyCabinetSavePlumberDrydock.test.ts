import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  DRYDOCK_KEEL,
  DRYDOCK_ROLL,
  enclosedPipeRooms,
  parseStage,
  SOLID_EMPTY,
  SOLID_GROUND,
  SOLID_SLOPE_UP,
  SOLID_WATER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  CAPTAIN_ARENA,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const index = CAMPAIGN.findIndex((stage) => stage.code === '2-4')
const def = CAMPAIGN[index]!
const keel = DRYDOCK_KEEL
const roll = DRYDOCK_ROLL
const stage = parseStage(def)
assert.equal(def.name, 'Tidal Drydock')
assert.equal(def.gurgleWaits, true)
assert.deepEqual(stage.doors, [
  { ...keel.entry, to: 1 },
  { ...keel.exit, to: 0 },
  { ...roll.entry, to: 3 },
  { ...roll.exit, to: 2 },
])
assert.deepEqual(enclosedPipeRooms(stage), [
  {
    left: keel.left * TILE,
    top: keel.roof * TILE,
    right: (keel.right + 1) * TILE,
    bottom: (keel.bottom + 1) * TILE,
  },
  {
    left: roll.left * TILE,
    top: roll.roof * TILE,
    right: (roll.right + 1) * TILE,
    bottom: (roll.bottom + 1) * TILE,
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

// Hull Roll is isolated below the raised deck, with paired entry and exit.
// Start on the deck as a local fixture; the entire transformation uses inputs.
const hull = new PlumberRun(options, { customLevel: def })
hull.mode = 'play'
hull.hero.x = center(roll.entry.col)
hull.hero.y = roll.entry.row * TILE - HERO_TALL
hull.hero.vx = hull.hero.vy = 0
frame(hull)
assert.equal(hull.ground, true)
frame(hull, [], ['down'])
assert.equal(hull.hero.x, center(roll.exit.col))
assert.ok(hull.activePipeRoom)
walkTo(hull, roll.tap.col)
frame(hull, [], ['x'])
assert.equal(hull.wildwaterActive, true)
for (let i = 0; i < 100 && !hull.ground; i++) frame(hull)
assert.equal(hull.hero.y, (roll.roof + 1) * TILE)
assert.equal(hull.ground, true)
// Taking the Pearl rights the hull mid-stride and the hero keeps her
// momentum as she drops, so walk the ceiling until the Pearl is taken
// instead of expecting her to come to rest on its column.
for (let i = 0; i < 200 && !hull.pearls.has(def.code); i++) {
  frame(hull, ['right'])
  assert.equal(hull.mode, 'play')
}
assert.ok(hull.pearls.has(def.code))
assert.ok(
  Math.abs(hull.hero.x - center(roll.pearl.col)) < TILE,
  'took the Pearl at its column',
)
assert.ok(
  hull.hero.y < (roll.roof + 2) * TILE,
  'took the Pearl from the ceiling',
)
assert.equal(hull.wildwaterActive, false)
for (let i = 0; i < 100 && !hull.ground; i++) frame(hull)
assert.equal(feet(hull), roll.exit.row * TILE)
walkTo(hull, roll.exit.col)
frame(hull, [], ['down'])
assert.equal(hull.hero.x, center(roll.entry.col))
assert.equal(hull.activePipeRoom, undefined)
assert.equal(hull.deaths, 0)
assert.deepEqual(
  readPlumberFile({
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
        pearls: ['2-4'],
      },
    ],
  }).slots[0]?.pearls,
  ['2-4'],
)
console.log('Tidal Drydock Hull Roll: ceiling walk, Pearl and safe return OK')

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

const captain = new PlumberRun(options, { customLevel: def })
const arena = CAPTAIN_ARENA
const floor = arena.floorRow * TILE
const boss = captain.boss!
assert.equal(boss.kind, 'anchor')
captain.mode = 'play'
captain.hero.x = center(arena.refill)
captain.hero.y = floor - HERO_TALL
captain.hero.vx = captain.hero.vy = 0
frame(captain)
assert.ok(captain.locked)
assert.equal(captain.captainPhase, 1)
const waitRecovery = () => {
  // Each attack starts from the safe western shelf; wait for the actual tell
  // and swing, rather than setting health or invoking the damage method.
  for (let i = 0; i < 360 && boss.state !== 'recover'; i++) frame(captain)
  assert.equal(boss.state, 'recover')
}
const strike = () => {
  // Local phase fixture positions the hero at the western edge of wrench
  // reach; input, collision, health and phase changes are real.
  captain.hero.x = boss.x - 60
  captain.hero.y = floor - HERO_TALL
  captain.hero.vx = captain.hero.vy = 0
  captain.facing = 1
  frame(captain, [], ['x'])
}
waitRecovery()
strike()
assert.equal(boss.hp, 2)
assert.equal(captain.captainPhase, 2)
assert.equal(
  captain.solidAt(arena.ramp, arena.floorRow - 1),
  SOLID_SLOPE_UP,
)
assert.equal(
  captain.solidAt(arena.ramp + 1, arena.floorRow - 1),
  SOLID_GROUND,
)
captain.hero.x = center(arena.refill)
captain.hero.y = floor - HERO_TALL
captain.hero.vx = captain.hero.vy = 0
frame(captain)
const beforeDrift = captain.hero.x
for (let i = 0; i < 8; i++) frame(captain)
assert.ok(captain.hero.x < beforeDrift, 'tilt pushes west')
waitRecovery()
strike()
assert.equal(boss.hp, 1)
assert.equal(captain.captainPhase, 3)
assert.equal(captain.solidAt(arena.ramp, arena.floorRow - 1), SOLID_EMPTY)
assert.equal(
  captain.solidAt(arena.floodFrom, arena.floorRow - 1),
  SOLID_WATER,
)
assert.equal(
  captain.seaCurrentAt(center(arena.floodFrom), floor - 8),
  arena.push,
)
captain.hero.x = center(arena.refill)
captain.hero.y = floor - HERO_TALL
captain.hero.vx = captain.hero.vy = 0
frame(captain)
assert.equal(captain.power, 'tidecoat')
waitRecovery()
strike()
assert.equal(boss.hp, 0)
assert.equal(captain.captainPhase, 4)
assert.equal(
  captain.solidAt(arena.floodFrom, arena.floorRow - 1),
  SOLID_EMPTY,
)
assert.equal(captain.seaCurrents.length, 0)
for (let i = 0; i < 300 && String(captain.mode) === 'play'; i++)
  frame(captain)
assert.equal(captain.mode, 'clear')
assert.equal(captain.deaths, 0)
console.log('Tidal Drydock captain: anchor, tilted deck and flood phases OK')
