import assert from 'node:assert/strict'
import { MAKER_TILES } from '../arcade/games/savePlumberMaker'
import {
  DRIP_PARLOUR,
  HOLLOW_CIDER_HOUSE,
  CIDER_GUIDE_CROSSING,
  CIDER_DECOY_CROSSING,
  enclosedPipeRooms,
  HUSH_FLOOR_ROW,
  parseStage,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// World 1's teacup haunts: a formation of floating cups in the Drip Parlour's
// Music Room that drifts toward the nearest open tap (an opened valve: here
// the room's tea urn) while keeping its spacing.

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

type Run = PlumberRun
type Cup = Run['foes'][number]

function frame(
  run: Run,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}

function walkTo(run: Run, col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 3; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  assert.ok(Math.abs(run.hero.x - x) <= 3, 'walk reaches its destination')
  for (let i = 0; i < 20; i++) frame(run)
}

const cupsOf = (run: Run): Cup[] => run.foes.filter((foe) => foe.teacup)
const live = (run: Run) =>
  cupsOf(run).filter((cup) => cup.state !== 'gone' && !cup.fade)

function spacing(cups: Cup[]) {
  const pairs: number[] = []
  for (let i = 0; i < cups.length; i++)
    for (let j = i + 1; j < cups.length; j++)
      pairs.push(
        cups[j]!.homeX - cups[i]!.homeX,
        cups[j]!.homeY - cups[i]!.homeY,
      )
  return pairs
}

function assertSpacing(cups: Cup[], expected: number[], message: string) {
  const now = spacing(cups)
  now.forEach((value, i) =>
    assert.ok(Math.abs(value - expected[i]!) < 0.01, message),
  )
}

const urn = { x: 45 * TILE + TILE / 2, y: HUSH_FLOOR_ROW * TILE }

// The glyph is a real parser symbol, exposed in the Maker.
assert.ok(MAKER_TILES.has('('), 'the Maker offers the teacup haunt')
const stage = parseStage(DRIP_PARLOUR)
const cupSpawns = stage.spawns.filter((s) => s.kind === 'teacup-haunt')
assert.deepEqual(
  cupSpawns.map((s) => [s.col, s.row]),
  [
    [33, 16],
    [31, 17],
    [35, 17],
  ],
)
for (const spawn of cupSpawns)
  assert.ok(
    spawn.col >= 24 && spawn.col < 48,
    'the formation hangs in the Music Room',
  )
assert.ok(
  stage.spawns.some((s) => s.kind === 'valve' && s.col === 45),
  'the Music Room tea urn is a valve tap',
)

/** Walk into the Music Room and wrench the tea urn open. */
function openUrn(run: Run) {
  walkTo(run, 18)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, 36 * TILE + TILE / 2, 'the true door: Music Room')
  walkTo(run, 43)
  assert.ok(run.ground)
  if (run.facing < 0) frame(run, ['right'])
  frame(run, [], ['x'])
  for (let i = 0; i < 4; i++) frame(run)
}

/** A fresh parlour run whose formation has settled over the opened urn. */
function settledRun() {
  const run = new PlumberRun(options, { customLevel: DRIP_PARLOUR })
  for (let i = 0; i < 8; i++) frame(run)
  openUrn(run)
  for (let i = 0; i < 900; i++) frame(run)
  return run
}

{
  const run = new PlumberRun(options, { customLevel: DRIP_PARLOUR })
  for (let i = 0; i < 8; i++) frame(run)
  const cups = cupsOf(run).sort((a, b) => a.homeX - b.homeX)
  assert.equal(cups.length, 3, 'three teacups spawn')
  // Formation: offsets from a shared centre (a shallow V with a raised middle).
  const offsets = cups.map((cup) => [cup.teacup!.dx, cup.teacup!.dy])
  assert.deepEqual(
    offsets.map(([dx]) => dx),
    [-2 * TILE, 0, 2 * TILE],
  )
  assert.ok(offsets[1]![1]! < offsets[0]![1]!, 'the middle cup rides high')
  assert.ok(Math.abs(offsets.reduce((sum, [, dy]) => sum + dy!, 0)) < 1e-9)
  const formed = spacing(cups)
  const homes = cups.map((cup) => [cup.homeX, cup.homeY])

  // With every tap shut they only bob in place, even while she walks below.
  for (let i = 0; i < 120; i++) frame(run)
  assert.deepEqual(
    cups.map((cup) => [cup.homeX, cup.homeY]),
    homes,
    'no open tap: the cups hover',
  )
  assert.ok(cups.every((cup) => run.teacupTap(cup) === null))
  assert.ok(
    cups.every((cup) => Math.abs(cup.y - cup.homeY) <= 2),
    'a gentle bob',
  )
  assert.ok(cups.every((cup) => cup.x === cup.homeX))

  openUrn(run)
  const hearts = run.hearts
  for (const cup of cups) {
    const tap = run.teacupTap(cup)
    assert.ok(tap, 'the opened urn is the open tap')
    assert.equal(tap.x, urn.x)
    assert.equal(tap.y, urn.y)
  }
  // They drift toward it slowly, all in step, keeping their spacing.
  const previous = cups.map((cup) =>
    Math.hypot(urn.x - cup.homeX, urn.y - cup.homeY),
  )
  for (let t = 0; t < 120; t++) {
    frame(run)
    assertSpacing(cups, formed, 'the formation keeps its spacing en route')
    cups.forEach((cup) => assert.ok(cup.vx > 0, 'drifting toward the urn'))
  }
  const after = cups.map((cup) =>
    Math.hypot(urn.x - cup.homeX, urn.y - cup.homeY),
  )
  after.forEach((distance, i) =>
    assert.ok(distance < previous[i]! - 30, 'each cup closes on the tap'),
  )
  for (let i = 0; i < 800; i++) frame(run)
  const middle = cups[1]!
  assert.ok(
    Math.abs(middle.homeX - urn.x) < 0.01,
    'the formation centres on the tap',
  )
  assert.ok(middle.homeY < urn.y - 30, 'and hovers above it')
  assertSpacing(cups, formed, 'the formation arrives intact')
  // She stands under the left cup at the urn and is never touched.
  assert.equal(run.hearts, hearts, 'the hovering cups clear her head')
  assert.equal(live(run).length, 3)
}

// A stomp from above pops one cup; the rest keep formation.
{
  let stomped = false
  for (const runUp of [37, 38, 39, 40]) {
    for (const hold of [16, 14, 12, 10, 8, 6]) {
      const run = settledRun()
      walkTo(run, runUp)
      const hearts = run.hearts
      const target = cupsOf(run).sort((a, b) => a.homeX - b.homeX)[0]!
      for (let i = 0; i < 70 && !target.fade; i++) {
        const held: ArcadeButton[] = ['right']
        if (i < hold) held.push('a')
        frame(run, held, i === 0 ? ['a'] : [])
        if (run.hearts < hearts) break
      }
      if (!target.fade || run.hearts < hearts) continue
      assert.equal(run.hearts, hearts, 'a stomp costs no heart')
      assert.equal(live(run).length, 2, 'one cup popped')
      for (let i = 0; i < 40; i++) frame(run)
      assert.equal(target.state, 'gone')
      stomped = true
      break
    }
    if (stomped) break
  }
  assert.ok(stomped, 'a real-input jump stomps a teacup from above')
}

// Side contact hurts her.
{
  const run = settledRun()
  const cup = cupsOf(run).sort((a, b) => a.homeX - b.homeX)[2]!
  walkTo(run, 44)
  assert.equal(run.immune, 0)
  const hearts = run.hearts
  // Hop so her body is level with the cup, drifting sideways into it.
  run.hero.x = cup.x - 24
  run.hero.y = cup.y - 14
  run.hero.vx = 1.5
  run.hero.vy = 0
  let hit = false
  for (let i = 0; i < 20 && !hit; i++) {
    frame(run, ['right'])
    hit = run.hearts < hearts
  }
  assert.ok(hit, 'touching a teacup from the side hurts')
  assert.equal(cup.fade, 0, 'side contact does not pop the cup')
}

console.log(
  'Save the Plumber teacup haunts: formation drift, stomp and contact OK',
)

/** Follow the changing chipped-cup route through all six actual doors. */
{
  const house = HOLLOW_CIDER_HOUSE
  const rooms = house.mazeRooms!
  const run = new PlumberRun(options, { customLevel: house })
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(rooms.length, 6)
  assert.equal(enclosedPipeRooms(parseStage(house)).length, 1)
  assert.equal(run.hushDripNow(0), 'right')
  for (let i = 0; i < CIDER_GUIDE_CROSSING + 10; i++) frame(run)
  assert.equal(run.hushDripNow(0), 'left', 'the chipped cup changes the door')
  walkTo(run, 18)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, 12 * TILE + TILE / 2, 'the stale door loops back')
  for (let index = 0; index < rooms.length; index++) {
    const room = rooms[index]!
    assert.equal(run.hero.x, (room.col + 12) * TILE + TILE / 2)
    for (let i = 0; i < CIDER_DECOY_CROSSING + 2; i++) frame(run)
    assert.ok(run.ciderCue(index).decoyScrambled)
    const side = run.hushDripNow(index)
    walkTo(run, room.col + (side === 'left' ? 5 : 18))
    assert.equal(run.hushDripNow(index), side, 'the marked door stays live')
    const down = emptyInput()
    down.pressed.down = true
    run.update(down)
    if (index < rooms.length - 1) assert.equal(run.mode, 'play')
  }
  assert.equal(run.mode, 'clear')
  assert.ok(run.checkpoints[0]?.reached, 'the vat room is a midpoint')
  assert.equal(run.deaths, 0)
}

/** The decoy's later crossing changes the false door from one room back to two. */
{
  const run = new PlumberRun(options, { customLevel: HOLLOW_CIDER_HOUSE })
  for (let i = 0; i < 8; i++) frame(run)
  for (let index = 0; index < 2; index++) {
    for (let i = 0; i < CIDER_DECOY_CROSSING + 2; i++) frame(run)
    const side = run.hushDripNow(index)
    walkTo(run, index * 24 + (side === 'left' ? 5 : 18))
    frame(run, [], ['down'])
  }
  assert.equal(run.hero.x, 60 * TILE + TILE / 2)
  for (let i = 0; i < CIDER_DECOY_CROSSING + 2; i++) frame(run)
  const wrong = run.hushDripNow(2) === 'left' ? 18 : 5
  walkTo(run, 48 + wrong)
  frame(run, [], ['down'])
  assert.equal(
    run.hero.x,
    12 * TILE + TILE / 2,
    'the decoy rewires the false door',
  )
}
