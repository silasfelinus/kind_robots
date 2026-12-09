// Save the Plumber Gen-2 4-3 Cottongear Coaster (conductor save-the-plumber
// t-050), first slice: the coaster yard east of the Gen-1 spine (stage code
// 4-2, map node 4-3). Ballast Boots wait on a prize shelf. The Cotton Line's
// fork is weighed: a booted rider sends the car down the lower track through
// the roofed maintenance tunnel, a light car climbs to the broken loop, and a
// jump at the apex reaches the snapped rail holding the Golden Gear.
// Cottongear Station is the mid checkpoint, and the Sugar Line runs on to the
// goal valve. Every beat is driven by real held inputs through run.update();
// the map entry is a real A press.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  COTTONGEAR_GOAL,
  COTTONGEAR_LINE,
  COTTONGEAR_LOOP,
  COTTONGEAR_SHELF,
  COTTONGEAR_SPINE,
  COTTONGEAR_STATION,
  COTTONGEAR_SUGAR_LINE,
  COTTONGEAR_TUNNEL,
  SOLID_LEDGE,
  TILE,
  optionalCourseAtNode,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { stageNode } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  feetRow,
  frame,
  heroCol,
  jumpTo,
  walkTo,
} from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const def = CAMPAIGN.find((course) => course.code === '4-2')!
const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

// Wiring: the Gen-1 code 4-2 is the spine of node 4-3, and no separate
// node course replaces it.
assert.equal(def.name, 'Cottongear Coaster')
assert.equal(stageNode('4-2')?.id, '4-3')
assert.equal(optionalCourseAtNode('4-3'), undefined)
assert.deepEqual(def.autoScroll, { from: 310, to: 364, speed: 1.15 })
assert.deepEqual(def.cartLines, [COTTONGEAR_LINE, COTTONGEAR_SUGAR_LINE])
assert.equal(COTTONGEAR_LINE.switch?.weighed, true)
assert.equal(COTTONGEAR_LINE.switch?.lever, undefined, 'no lever: weight')

// Layout: one Gear (moved to the broken loop), one goal past the yard, the
// Gen-1 pennants kept and the station's pennant added.
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
const spawns = (kind: string) =>
  stage.spawns.filter((spawn) => spawn.kind === kind)
assert.equal(def.rows[0]!.length, COTTONGEAR_SPINE + 330)
assert.deepEqual(
  spawns('gear').map((s) => [s.col, s.row]),
  [[COTTONGEAR_LOOP.gear.col, COTTONGEAR_LOOP.gear.row]],
)
assert.deepEqual(
  spawns('goal').map((s) => [s.col, s.row]),
  [[COTTONGEAR_GOAL.col, COTTONGEAR_GOAL.row]],
)
assert.deepEqual(
  spawns('checkpoint')
    .map((s) => s.col)
    .sort((a, b) => a - b),
  [99, 309, COTTONGEAR_STATION.checkpoint.col],
)
assert.deepEqual(
  spawns('power-ballast').map((s) => [s.col, s.row]),
  [[COTTONGEAR_SHELF.boots.col, COTTONGEAR_SHELF.boots.row]],
)
assert.equal(at(COTTONGEAR_SHELF.from, COTTONGEAR_SHELF.row), SOLID_LEDGE)
for (const row of COTTONGEAR_TUNNEL.roof)
  assert.ok(at(COTTONGEAR_TUNNEL.from + 10, row), 'the tunnel has a roof')
assert.equal(
  at(COTTONGEAR_LOOP.ledge.from, COTTONGEAR_LOOP.ledge.row),
  SOLID_LEDGE,
)
assert.equal(at(COTTONGEAR_LINE.rails[0]!.col + 20, 22), 0, 'open air')

// Real-input runs start at the yard gate; the Gen-1 spine is unchanged.
const yard: StageDef = {
  ...def,
  autoScroll: undefined,
  rows: def.rows.map((line, row) => {
    const cleared = line.replace('@', '.')
    if (row !== 20) return cleared
    const col = COTTONGEAR_SPINE + 2
    return cleared.slice(0, col) + '@' + cleared.slice(col + 1)
  }),
}

function freshRun() {
  const run = new PlumberRun(options, { customLevel: yard })
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  assert.ok(Math.abs(heroCol(run) - (COTTONGEAR_SPINE + 2.5)) < 1)
  return run
}

/**
 * Board line `index`'s waiting cart and ride it to its end station, keeping
 * to the deck's middle; `leap` may press A once on the way.
 */
function ride(run: PlumberRun, index: number, leap?: (col: number) => boolean) {
  const cart = run.orchardCarts[index]!
  walkTo(run, cart.deck.x / TILE + 1.5)
  assert.equal(run.riding, cart.deck, `aboard cart ${index}`)
  const stats = { minFeet: 99, lowestCol: 0, leapt: false, ticks: 0 }
  let hold = 0
  for (let i = 0; i < 4000 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (run.riding !== cart.deck && run.ground) break
    if (run.riding === cart.deck && cart.deck.x >= cart.endX) break
    if (run.riding === cart.deck) {
      const center = cart.deck.x + cart.deck.w / 2
      if (run.hero.x < center - 3) held.push('right')
      else if (run.hero.x > center + 3) held.push('left')
      if (!stats.leapt && leap?.(heroCol(run))) {
        pressed.push('a')
        hold = 18
        stats.leapt = true
      }
    } else if (stats.leapt) held.push('right')
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    stats.ticks++
    if (run.riding === cart.deck)
      stats.minFeet = Math.min(stats.minFeet, feetRow(run))
  }
  // Step off the stopped car onto its end platform.
  if (run.riding === cart.deck) walkTo(run, cart.endX / TILE + 5)
  return { cart, ...stats }
}

const station = COTTONGEAR_STATION

// 1. Heavy: the shelf boots weigh the car onto the lower track, through the
//    maintenance tunnel and into Cottongear Station.
{
  const run = freshRun()
  walkTo(run, COTTONGEAR_SHELF.from - 3)
  assert.ok(
    jumpTo(run, COTTONGEAR_SHELF.boots.col + 0.5, COTTONGEAR_SHELF.row),
    'up onto the prize shelf',
  )
  assert.equal(run.power, 'ballast', 'Ballast Boots from the prize shelf')
  const tokens = run.tokens
  const lives = run.lives
  const trip = ride(run, 0)
  assert.equal(run.mode, 'play')
  assert.equal(trip.cart.lower, true, 'the booted car takes the lower track')
  assert.ok(run.tokens - tokens >= COTTONGEAR_TUNNEL.tokens.length)
  assert.ok(run.lives >= lives)
  assert.ok(trip.minFeet >= 15, 'never climbs to the broken loop')
  assert.ok(heroCol(run) >= station.from && heroCol(run) <= station.to)
  assert.ok(!run.gears.has(def.code), 'no Gear on the lower track')
  walkTo(run, station.checkpoint.col + 2)
  assert.ok(
    Math.abs(run.checkpoint.x - station.checkpoint.col * TILE) < 2 * TILE,
    'Cottongear Station pennant reached',
  )
}

// 2. Light: without the boots the car climbs to the apex; staying aboard
//    misses the Gear but still arrives at the station.
{
  const run = freshRun()
  const trip = ride(run, 0)
  assert.equal(run.mode, 'play')
  assert.equal(run.power, null, 'walked under the shelf')
  assert.equal(trip.cart.lower, false, 'the light car stays on the line')
  assert.ok(trip.minFeet <= 8, 'rides over the broken loop apex')
  assert.ok(heroCol(run) >= station.from)
  assert.ok(!run.gears.has(def.code))
}

// 3. The Gear: a jump from the light car at the apex lands on the broken
//    rail, which runs past the Golden Gear and drops her at the station.
//    Then the Sugar Line and a walk to the goal valve clear the course.
{
  const run = freshRun()
  const window = COTTONGEAR_LOOP.window
  const trip = ride(run, 0, (col) => col >= window.from + 2 && col < window.to)
  assert.ok(trip.leapt)
  assert.equal(feetRow(run), COTTONGEAR_LOOP.ledge.row, 'on the broken rail')
  for (let i = 0; i < 30; i++) frame(run, ['right'])
  assert.ok(run.gears.has(def.code), 'the Golden Gear at the loop apex')
  walkTo(run, COTTONGEAR_LOOP.ledge.to + 3)
  for (let i = 0; i < 90 && !run.ground; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(feetRow(run), 21, 'dropped onto the station platform')
  walkTo(run, station.checkpoint.col - 2)
  const sugar = ride(run, 1)
  assert.equal(run.mode, 'play')
  assert.ok(sugar.minFeet <= 9, 'the Sugar Line climbs')
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.ok(run.cleared.includes(def.code), 'Cottongear Coaster cleared')
}

// 4. Map entry: A on node 4-3 opens the extended Gen-1 course.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '4-2'),
        node: '4-3',
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const run = new PlumberRun({ ...options, resume: file })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let t = 0; t < 240 && modeOf(run) !== 'play'; t++) frame(run)
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, def.code, 'node 4-3 plays Cottongear Coaster')
  assert.equal(run.orchardCarts.length, 2, 'both coaster cars wait')
}

console.log('Save the Plumber Cottongear Coaster: all checks passed')
