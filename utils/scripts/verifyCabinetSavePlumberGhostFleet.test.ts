// Save the Plumber Glassboat Boneyard 2-3 (Gen-1 stage 2-2) Wildwater,
// "Ghost Fleet Sails" (conductor save-the-plumber t-033, GEN2-WORLDS.md 2-3):
// the Wild Tap sits in the crow's nest. Turned, the boneyard's wrecks refloat
// as ghost ships beside the nest and sail east together in a ship-to-ship
// auto-scroll; each ship sinks in turn, so she must hop forward and up to the
// flagship, which carries her under the Wild Pearl. Every route below is
// driven by real held inputs; the only written state is her starting spot on
// the shore below the nest (the waterspout ride itself is the same real-input
// route verifyCabinetSavePlumberWaterspout drives).
import assert from 'node:assert/strict'
import { PLUMBER_WILDWATER_MUSIC } from '../arcade/games/savePlumberMusic'
import {
  CAMPAIGN,
  SOLID_EMPTY,
  SOLID_LEDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const def = CAMPAIGN.find((stage) => stage.code === '2-2')!
assert.equal(def.name, 'Glassboat Boneyard')
const wild = def.wildwater!
const fleet = wild.fleet!
const spout = def.waterspout!
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]

// Definition: the tap stands in the crow's nest, and the fleet sails from
// beside it through open sky.
assert.equal(wild.name, 'Ghost Fleet Sails')
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(wild.tap.row, spout.nest.row, 'the tap is on the nest floor')
assert.ok(wild.tap.col >= spout.nest.from && wild.tap.col <= spout.nest.to)
assert.equal(at(wild.tap.col, wild.tap.row), SOLID_LEDGE)
assert.equal(at(wild.tap.col, wild.tap.row - 1), SOLID_EMPTY)
assert.equal(fleet.ships.length, 4)
for (let i = 1; i < fleet.ships.length; i++) {
  assert.ok(fleet.ships[i]!.col > fleet.ships[i - 1]!.col, 'ships lie ahead')
  assert.ok(fleet.ships[i]!.sinks > fleet.ships[i - 1]!.sinks, 'sink in turn')
}
// Every cell any deck or her body sweeps through on the voyage is open sky.
for (const ship of fleet.ships) {
  const travel = Math.ceil(((ship.sinks - fleet.refloat) * fleet.speed) / TILE)
  for (let col = ship.col; col <= ship.col + ship.width + travel; col++)
    for (let row = ship.row - 3; row <= ship.row; row++)
      assert.equal(at(col, row), SOLID_EMPTY, `open sky at ${col},${row}`)
}
// The Pearl hangs far above anything she can stand on without the fleet.
for (let col = wild.pearl.col - 8; col <= wild.pearl.col + 8; col++)
  for (let row = 0; row < 14; row++)
    assert.equal(at(col, row), SOLID_EMPTY, 'nothing to stand on near it')

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
let run = new PlumberRun(options, { customLevel: def })

function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}
function rest(frames: number) {
  for (let i = 0; i < frames; i++) frame()
}
function walkTo(col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 400 && Math.abs(run.hero.x - x) > 3; i++)
    frame([run.hero.x < x ? 'right' : 'left'])
  assert.ok(Math.abs(run.hero.x - x) <= 3, `reaches col ${col}`)
  rest(20)
  assert.equal(run.ground, true)
}
const ghosts = () => run.platforms.filter((p) => p.kind === 'ghost')
const nestFeet = spout.nest.row * TILE

/** Throw the shore log into the spout, ride it up and stand on the tap. */
function toNest() {
  run = new PlumberRun(options, { customLevel: def })
  frame()
  run.foes.length = 0
  run.hero.x = 100 * TILE + TILE / 2
  run.hero.y = 19 * TILE - HERO_TALL
  run.ground = true
  rest(10)
  walkTo(spout.log.col)
  frame([], ['x'])
  assert.equal(run.waterspout!.log.state, 'carried')
  walkTo(101)
  frame(['right'])
  rest(20)
  frame([], ['x'])
  for (let i = 0; i < 60 && !run.waterspout!.deck; i++) frame()
  const deck = run.waterspout!.deck!
  assert.ok(deck, 'the thrown log splashes into the spout')
  walkTo(107)
  for (let i = 0; i < 60 && run.riding !== deck; i++)
    frame(run.hero.x < deck.x + deck.w / 2 ? ['right'] : [])
  for (let i = 0; i < 400 && run.waterspout!.phase !== 'hold'; i++) frame()
  assert.equal(run.waterspout!.phase, 'hold')
  for (let i = 0; i < 40; i++) frame(['a', 'right'], i === 0 ? ['a'] : [])
  walkTo(wild.tap.col)
  assert.equal(run.hero.y + HERO_TALL, nestFeet, 'she stands in the nest')
  assert.equal(run.wildwaterActive, false)
}

/**
 * Jump from the deck she stands on to the ship `index`, steering toward its
 * moving center with A held; returns once she is riding it.
 */
function hopTo(index: number) {
  const target = ghosts().find((p) => p.phase === index)
  assert.ok(target, `ship ${index} is afloat`)
  const deaths = run.deaths
  // Run to the bow of the deck she stands on before leaping.
  const deck = run.riding
  if (deck?.kind === 'ghost')
    for (let i = 0; i < 60 && run.hero.x < deck.x + deck.w - 12; i++)
      frame(['right'])
  let since = 0
  for (let i = 0; i < 240; i++) {
    const center = target.x + target.w / 2
    const steer: ArcadeButton[] =
      run.hero.x < center - 4
        ? ['right']
        : run.hero.x > center + 4
          ? ['left']
          : []
    // A fresh jump whenever she stands on anything but the target deck.
    const jump = run.ground && since > 2
    if (jump) since = 0
    else since++
    frame(since < 14 ? ['a', ...steer] : steer, jump ? ['a'] : [])
    assert.equal(run.deaths, deaths, `no deaths hopping to ship ${index}`)
    if (run.riding === target && run.ground) return
  }
  assert.fail(`never boarded ship ${index}`)
}

// Turning the tap refloats the fleet beside the nest and starts the rail.
toNest()
frame([], ['x'])
assert.equal(run.wildwaterActive, true, 'X turns the nest tap')
assert.equal(run.music, PLUMBER_WILDWATER_MUSIC)
assert.equal(ghosts().length, fleet.ships.length, 'the wrecks refloat')
assert.equal(run.fleetRail, true, 'the camera sails with the fleet')
const homes = ghosts().map((p) => p.x)
// Ship to ship: hop from the nest onto the lead wreck while it refloats.
hopTo(0)
assert.ok(run.riding?.kind === 'ghost')
while (run.fleetTick < fleet.refloat - 2) frame()
assert.deepEqual(
  ghosts().map((p) => p.x),
  homes,
  'they hold while they refloat',
)
const camera = run.camera
const boardX = run.hero.x
rest(40)
assert.ok(ghosts()[0]!.x > homes[0]!, 'then they sail east')
assert.ok(run.camera > camera, 'and the screen scrolls with them')
assert.ok(run.hero.x > boardX + 30, 'the deck carries her east')
// Then hop forward to each ship in turn.
for (let index = 1; index < fleet.ships.length; index++) {
  hopTo(index)
  assert.equal(run.wildwaterActive, true)
}
// The first ship sinks on schedule behind her.
for (let i = 0; i < 400 && ghosts().some((p) => p.phase === 0); i++) frame()
assert.equal(
  ghosts().some((p) => p.phase === 0),
  false,
  'the lead wreck has sunk',
)
assert.equal(run.riding?.phase, fleet.ships.length - 1, 'still on the flagship')

// The flagship carries her under the Pearl; a jump takes it.
const pearlX = wild.pearl.col * TILE + TILE / 2
const flagship = ghosts().find((p) => p.phase === fleet.ships.length - 1)!
for (let i = 0; i < 1200 && flagship.x + flagship.w - 12 < pearlX; i++) {
  frame(run.hero.x < flagship.x + flagship.w - 14 ? ['right'] : [])
  assert.equal(run.riding, flagship, 'she stays aboard the flagship')
}
for (let i = 0; i < 60 && Math.abs(run.hero.x - pearlX) > 3; i++)
  frame([run.hero.x < pearlX ? 'right' : 'left'])
assert.equal(run.pearls.has(def.code), false, 'the deck alone is too low')
for (let i = 0; i < 40 && !run.pearls.has(def.code); i++)
  frame(['a'], i === 0 ? ['a'] : [])
assert.ok(run.pearls.has(def.code), 'the Wild Pearl is taken from the fleet')
assert.equal(run.wildwaterActive, false)
assert.equal(ghosts().length, 0, 'the fleet fades with the Pearl')
assert.equal(run.fleetRail, false, 'the camera is hers again')
assert.equal(run.deaths, 0)
let fallFrames = 0
while (!run.ground && fallFrames++ < 300) frame()
assert.equal(run.deaths, 0, 'she falls back to the beach unharmed')
walkTo(Math.round(run.hero.x / TILE - 0.5) + 1)

// Missing the fleet: stay in the nest and it sails off and sinks; Wildwater
// ends unspent, the camera returns and the tap turns again.
toNest()
frame([], ['x'])
assert.equal(run.wildwaterActive, true)
let frames = 0
while (run.wildwaterActive && frames++ < 1400) frame()
assert.equal(run.wildwaterActive, false, 'the whole fleet sinks')
assert.ok(frames > fleet.ships.at(-1)!.sinks - 10)
assert.equal(ghosts().length, 0)
assert.equal(run.fleetRail, false)
assert.equal(run.pearls.has(def.code), false)
assert.equal(run.deaths, 0)
frame([], ['x'])
assert.equal(run.wildwaterActive, true, 'an unspent tap turns again')

// Falling off a sinking deck lets the camera go without killing her.
toNest()
frame([], ['x'])
hopTo(0)
const deaths = run.deaths
frames = 0
while (ghosts().some((p) => p.phase === 0) && frames++ < 400) frame()
assert.equal(run.riding, null, 'the lead wreck sinks out from under her')
for (let i = 0; i < 200 && !run.ground; i++) frame()
assert.equal(run.ground, true, 'she lands on the beach')
assert.ok(run.hero.y + HERO_TALL >= 19 * TILE, 'down on the beach')
frame()
assert.equal(run.fleetRail, false, 'the rail lets her go')
assert.equal(run.deaths, deaths, 'a fall from the fleet is not a death')
assert.equal(run.wildwaterActive, true, 'the rest of the fleet sails on')

// The autopilot and attract demo never see the fleet.
const pilot = new PlumberRun(
  { ...options, demo: true },
  { customLevel: def, autopilot: true },
)
for (let t = 0; t < 60 * 150 && pilot.mode !== 'clear'; t++)
  pilot.update(emptyInput())
assert.equal(pilot.mode, 'clear')
assert.equal(pilot.wildwaterActive, false)

console.log('Save the Plumber Glassboat Boneyard Ghost Fleet Sails: OK')
