import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  DRYDOCK_APPROACH_LENGTH,
  DRYDOCK_APPROACH_START,
  DRYDOCK_DECKS,
  DRYDOCK_DECK_WIDTH,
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
import { measureClearTime } from './reportSavePlumberClearTimes'

const index = CAMPAIGN.findIndex((stage) => stage.code === '2-4')
const def = CAMPAIGN[index]!
const keel = DRYDOCK_KEEL
const roll = DRYDOCK_ROLL
const stage = parseStage(def)
assert.equal(def.name, 'Tidal Drydock')
assert.equal(def.gurgleWaits, true)
assert.equal(stage.cols, 441 + DRYDOCK_APPROACH_LENGTH)
assert.equal(DRYDOCK_DECKS.length, 8)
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

const approach = new PlumberRun(options, { customLevel: def })
approach.mode = 'play'
approach.hero.x = center(DRYDOCK_APPROACH_START - 1)
approach.hero.y = 21 * TILE - HERO_TALL
approach.hero.vx = approach.hero.vy = 0
frame(approach)
let approachTicks = 1
function advanceDeck(col: number) {
  const target = center(col)
  let last = approach.hero.x
  let still = 0
  for (let i = 0; i < 3000 && approach.hero.x < target; i++) {
    still = Math.abs(approach.hero.x - last) < 0.5 ? still + 1 : 0
    last = approach.hero.x
    if (still > 2 && approach.ground) {
      frame(approach, ['right', 'a'], ['a'])
      approachTicks++
      for (let f = 0; f < 16; f++) {
        frame(approach, ['right', 'a'])
        approachTicks++
      }
      still = 0
    } else {
      frame(approach, ['right'])
      approachTicks++
    }
    assert.equal(approach.mode, 'play')
  }
  assert.ok(approach.hero.x >= target, `reached deck column ${col}`)
}
for (const [index, deck] of DRYDOCK_DECKS.entries()) {
  const start = DRYDOCK_APPROACH_START + index * DRYDOCK_DECK_WIDTH
  if (deck.crawl) {
    advanceDeck(start + 62)
    for (let i = 0; i < 500 && approach.hero.x < center(start + 84); i++) {
      frame(approach, ['right', 'down'])
      approachTicks++
    }
    assert.ok(approach.hero.x >= center(start + 84), deck.name)
  }
  advanceDeck(start + DRYDOCK_DECK_WIDTH - 3)
}
assert.equal(approach.deaths, 0)
assert.ok(approach.checkpoints.at(-1)?.reached, 'captain gangway checkpoint')
console.log(
  `Tidal Drydock actual-input deck approach: ${(approachTicks / 60).toFixed(1)}s`,
)

const time = measureClearTime(index)
console.log(
  `Tidal Drydock expert pilot: ${time.seconds}s, ${time.deaths} deaths`,
)
assert.ok(time.cleared, 'expanded castle clears from spawn')
assert.ok(time.seconds >= 180, 'castle has a substantial expert route')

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
assert.equal(captain.solidAt(arena.ramp, arena.floorRow - 1), SOLID_SLOPE_UP)
assert.equal(captain.solidAt(arena.ramp + 1, arena.floorRow - 1), SOLID_GROUND)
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
assert.equal(captain.solidAt(arena.floodFrom, arena.floorRow - 1), SOLID_WATER)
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
assert.equal(captain.solidAt(arena.floodFrom, arena.floorRow - 1), SOLID_EMPTY)
assert.equal(captain.seaCurrents.length, 0)
for (let i = 0; i < 300 && String(captain.mode) === 'play'; i++) frame(captain)
assert.equal(captain.mode, 'clear')
assert.equal(captain.deaths, 0)
console.log('Tidal Drydock captain: anchor, tilted deck and flood phases OK')

// Continuous first-visit acceptance. Start at the normal campaign spawn
// with the travelling companion, not a checkpoint or a custom Maker stage.
// The predictive pilot is used solely as an input generator on the approach;
// all collisions, deaths, pickups and phase mechanics run with autopilot off.
const first = new PlumberRun({
  ...options,
  resume: readPlumberFile({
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
  }),
})
first.loadStage(index)
first.mode = 'play'
assert.equal(first.autopilot, false)
assert.equal(first.demo, false)
assert.equal(Math.floor(first.hero.x / TILE), stage.start.col)
assert.ok(first.gurgleWaiting)
const routePilot = first as unknown as {
  pilotInput(): ReturnType<typeof emptyInput>
}
const phases = new Set<number>()
let firstTicks = 0
let furthest = first.hero.x
let tidecoatInFlood = false
// Stay on the west side of the anchor. Retreat during its attack, hop
// the outgoing wave, then close for a wrench strike during recovery.
// Fetch the renewable oilskin from the dry shelf in phase three.
function captainInput() {
  const input = emptyInput()
  const boss = first.boss!
  if (boss.hp <= 0) return input
  const hero = first.hero
  const dx = boss.x - hero.x
  const needCoat = first.captainPhase === 3 && first.power !== 'tidecoat'
  const recover = boss.state === 'recover' && !needCoat
  const target = needCoat
    ? center(arena.refill)
    : boss.x - (recover ? 54 : 148)
  if (hero.x < target - 4) input.held.right = true
  else if (hero.x > target + 4) input.held.left = true
  const wave = first.waves.some(
    (w) =>
      Math.abs(w.x - hero.x) < 52 &&
      Math.sign(hero.x - w.x) === w.dir,
  )
  if (wave && first.ground) {
    input.pressed.a = true
    input.held.a = true
  } else if (!first.ground && hero.vy < 0) input.held.a = true
  if (recover && dx >= 36 && dx <= 65 && !first.cooldown) {
    input.held.left = false
    input.held.right = true
    input.pressed.x = true
  }
  return input
}
for (; firstTicks < 36000 && !first.cleared.includes(def.code); firstTicks++) {
  if (String(first.mode) === 'over') break
  if (String(first.mode) !== 'play') first.update(emptyInput())
  else
    first.update(
      first.locked && first.boss ? captainInput() : routePilot.pilotInput(),
    )
  furthest = Math.max(furthest, first.hero.x)
  if (first.captainPhase > 0) phases.add(first.captainPhase)
  if (first.captainPhase === 3 && first.power === 'tidecoat')
    tidecoatInFlood = true
}
console.log(
  'Tidal Drydock continuous actual-input first visit',
  JSON.stringify({
    seconds: Number((firstTicks / 60).toFixed(1)),
    deaths: first.deaths,
    furthestCol: Math.floor(furthest / TILE),
    finalCol: Math.floor(first.hero.x / TILE),
    finalRow: Math.floor(first.hero.y / TILE),
    mode: first.mode,
    phases: [...phases],
    bossHp: first.boss?.hp,
    tidecoatInFlood,
  }),
)
assert.ok(first.cleared.includes(def.code), 'continuous campaign clear')
assert.deepEqual([...phases], [1, 2, 3, 4])
assert.ok(tidecoatInFlood, 'collected the Tidecoat during the flood phase')
assert.ok(first.checkpoints.at(-1)?.reached, 'reached the final gangway')
