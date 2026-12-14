// Real-input drivers for Save the Plumber 5-2 Windmill Platform in the
// connected World 5 replay (conductor save-the-plumber t-064): the same
// controllers verifyCabinetSavePlumberWindmill.test.ts plays its connected
// clear with. The predictive pilot walks the Gen-1 street; she takes the
// Bellows Glider, glides the seven wind corridors in their lulls, turns up
// through the gear room, rides a sail to the east gallery and glides the
// crosswind Test. The secret route rides a sail to the top instead, rises on
// the updraft into the cloud bank and turns the Bypass Valve to sky-3.
// Nothing teleports, injects a clear or edits inventory.
import assert from 'node:assert/strict'
import { TILE, WINDMILL } from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  MITE_RAIN_DEPTH,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import type { ArcadeButton, InputFrame } from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const { stilt } = WINDMILL
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void

/** Walk (no jump) to x = `col` tiles, then settle. */
function walk(run: PlumberRun, go: Step, col: number) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (modeOf(run) !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 8 && modeOf(run) === 'play'; i++) go()
}

/**
 * A jump with A held (so the Sailwing glides on the way down), steered by
 * where she will come down: toward x = `col` tiles on row `row`. Runs up to
 * x = `launch` tiles first when given. With `swing`, the wrench swats paper
 * kites in reach. True once she stands on `row`.
 */
function glideTo(
  run: PlumberRun,
  go: Step,
  col: number,
  row: number,
  launch?: number,
  swing = false,
): boolean {
  if (launch !== undefined)
    for (let i = 0; i < 400 && run.hero.x < launch * TILE - 2; i++)
      go(['right', 'b'])
  const x = col * TILE
  for (let i = 0; i < 700; i++) {
    if (modeOf(run) !== 'play') return false
    const hero = run.hero
    const feet = hero.y + HERO_TALL
    const rise = hero.vy < 0 ? -hero.vy / 0.43 : 0
    const above = hero.vy < 0 ? (hero.vy * hero.vy) / 0.86 : 0
    const ticks = rise + Math.max(0, row * TILE - feet + above) / 1.8
    const drift = hero.vx + run.heroWindAt(hero.x, run.tick)
    const lands = hero.x + drift * ticks
    const held: ArcadeButton[] = ['a']
    if (lands < x - 6) held.push('right', 'b')
    else if (lands > x + 6) held.push('left')
    const kite =
      swing &&
      i % 2 === 0 &&
      run.foes.some(
        (f) =>
          f.kind === 'paper-kite' &&
          f.state !== 'gone' &&
          !f.fade &&
          Math.abs(f.x - hero.x) < 40 &&
          Math.abs(f.y - 9 - (hero.y + 13)) < 30,
      )
    go(held, i === 0 ? ['a'] : kite ? ['x'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Ticks of lull left in the wind corridors' cycle (0 during a gust). */
const lullLeft = (run: PlumberRun) =>
  run.tick % 300 < 150 ? 0 : 300 - (run.tick % 300)

/**
 * Mite rain she can see over the corridor ahead: an umbrella mite floating
 * down between her and x = `col` tiles whose rain column reaches the height
 * of her jump.
 */
const rainAhead = (run: PlumberRun, col: number) =>
  run.foes.some(
    (f) =>
      f.kind === 'umbrella-mite' &&
      f.state !== 'gone' &&
      !f.fade &&
      f.vy > 0 &&
      f.x >= run.hero.x - 8 &&
      f.x <= col * TILE &&
      f.y + MITE_RAIN_DEPTH >= run.hero.y - 6 * TILE &&
      f.y <= run.hero.y + HERO_TALL,
  )

/** Whether she can glide now: a long enough lull, dry fins, no rain ahead. */
const clearToGlide = (run: PlumberRun, col: number, need: number) =>
  lullLeft(run) >= need && !run.bellowsSoaked && !rainAhead(run, col)

/**
 * Glide a wind corridor the way a player reads it: if a gust would catch
 * the glide, or mite rain has soaked her fins or will cross her path, wait
 * at the edge for a dry lull, then run and glide.
 */
function glideCorridor(
  run: PlumberRun,
  go: Step,
  launch: number,
  col: number,
  row: number,
  need = 90,
) {
  walk(run, go, launch - 3)
  for (let i = 0; i < 1200 && !clearToGlide(run, col, need); i++) go()
  return glideTo(run, go, col, row, launch)
}

/** Stand on a door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

const sailDecks = (run: PlumberRun) =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' &&
      p.baseX === WINDMILL.sails.col * TILE &&
      p.baseY === WINDMILL.sails.row * TILE,
  )
const centre = (p: { x: number; w: number }) => p.x + p.w / 2

/**
 * Board a wheel deck from below: wait until one comes round the bottom
 * toward her from the west, then jump up onto it.
 */
function boardWheel(
  run: PlumberRun,
  go: Step,
  decks: () => PlumberRun['platforms'],
  bottomRow: number,
) {
  for (let i = 0; i < 2400 && modeOf(run) === 'play'; i++) {
    const next = decks().find(
      (p) =>
        p.dx > 0 &&
        Math.abs(p.y - bottomRow * TILE) < 6 &&
        centre(p) < run.hero.x - 6 &&
        centre(p) > run.hero.x - 20,
    )
    if (next) {
      go(['a'], ['a'])
      for (let k = 0; k < 80 && modeOf(run) === 'play'; k++) {
        if (run.riding === next) break
        const off = centre(next) - run.hero.x
        go([
          'a',
          ...(off > 4 ? ['right' as const] : off < -4 ? ['left' as const] : []),
        ])
      }
      for (let k = 0; k < 4; k++) go()
      if (run.riding === next) return next
    } else go()
  }
  assert.fail('she boards a turning deck')
}

/** Ride `deck`, keeping to its middle, until `done`. */
function rideUntil(
  run: PlumberRun,
  go: Step,
  deck: PlumberRun['platforms'][number],
  done: () => boolean,
) {
  for (let i = 0; i < 2400 && modeOf(run) === 'play' && !done(); i++) {
    const off = centre(deck) - run.hero.x
    go(off > 5 ? ['right'] : off < -5 ? ['left'] : [])
  }
  assert.ok(run.riding === deck, 'still aboard the deck')
}

/** From the tower cap: a sail carries her round to the east gallery. */
function sailToGallery(run: PlumberRun, go: Step) {
  const { tower, sails, gallery } = WINDMILL
  walk(run, go, tower.from + 2.5)
  assert.equal(feetRow(run), tower.top, 'on the tower cap')
  const deck = boardWheel(
    run,
    go,
    () => sailDecks(run),
    sails.row + sails.radius,
  )
  rideUntil(
    run,
    go,
    deck,
    () => deck.dy < 0 && deck.dx < 0 && deck.y < gallery.row * TILE - 2,
  )
  for (
    let i = 0;
    i < 120 && !(run.ground && run.hero.x > gallery.from * TILE + 8);
    i++
  )
    go(['right'])
  for (let i = 0; i < 6; i++) go()
  assert.equal(feetRow(run), gallery.row, 'set down on the east gallery')
}

const wheelDecks = (run: PlumberRun, col: number, row: number) => () =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' && p.baseX === col * TILE && p.baseY === row * TILE,
  )

/**
 * The mill door to the miller's deck through the gear room: the first gear
 * wheel turns her up to a shelf, she drops onto a tooth of the second as it
 * comes round, rides it up to the loft and takes the loft pipe out.
 */
function throughGearRoom(run: PlumberRun, go: Step) {
  const room = WINDMILL.rooms[0]
  const [low, high] = room.wheels
  const radius = WINDMILL.gearWheel.radius
  useDoor(run, go, WINDMILL.millDoor)
  assert.equal(feetRow(run), room.floor, 'inside the gear room')
  walk(run, go, low.col + 1)
  const first = boardWheel(
    run,
    go,
    wheelDecks(run, low.col, low.row),
    low.row + radius,
  )
  rideUntil(run, go, first, () => first.y <= (low.row - radius) * TILE + 3)
  assert.ok(
    glideTo(run, go, room.shelf.from + 1.5, room.shelf.row),
    'from the top of the first wheel onto the shelf',
  )
  walk(run, go, room.shelf.to + 0.2)
  const teeth = wheelDecks(run, high.col, high.row)
  let second: PlumberRun['platforms'][number] | undefined
  for (let i = 0; i < 900 && !second; i++) {
    const next = teeth().find(
      (p) =>
        p.dx > 0 &&
        p.y > (high.row + 2) * TILE &&
        centre(p) > (high.col - 1.2) * TILE &&
        centre(p) < (high.col - 0.4) * TILE,
    )
    if (!next) {
      go()
      continue
    }
    for (let k = 0; k < 60 && run.riding !== next; k++) {
      const off = centre(next) - run.hero.x
      go(
        run.ground ? ['right'] : off > 3 ? ['right'] : off < -3 ? ['left'] : [],
      )
    }
    if (run.riding === next) second = next
  }
  assert.ok(second, 'she drops onto a tooth of the second wheel')
  rideUntil(run, go, second, () => second.y <= (high.row - radius) * TILE + 3)
  assert.ok(
    glideTo(run, go, room.loft.from + 0.5, room.loft.row),
    'from the top of the second wheel up to the loft',
  )
  useDoor(run, go, room.loft.pipe)
  assert.equal(feetRow(run), WINDMILL.deck.row, "out on the miller's deck")
}

/** The miller's deck to the tower cap: checkpoint, ledge, cap. */
function climbTower(run: PlumberRun, go: Step) {
  const { deck, ledge, tower } = WINDMILL
  walk(run, go, deck.checkpoint + 0.5)
  assert.ok(glideTo(run, go, ledge.from + 1.5, ledge.row), 'up to the ledge')
  assert.ok(
    glideTo(run, go, tower.from + 1.5, tower.top),
    'up to the tower cap',
  )
}

/** The seven corridors from the street end to the mill yard. */
function glideCorridors(run: PlumberRun, go: Step) {
  const [a, b, c, d, e, f, g] = WINDMILL.corridors
  const [p1, p2, p3, p4, p5, p6] = WINDMILL.posts
  const legs = [
    { launch: a.from - 0.6, col: p1.from + 3, row: p1.row },
    { launch: b.from - 0.6, col: p2.from + 3, row: p2.row },
    { launch: c.from - 0.6, col: p3.from + 3, row: p3.row },
    { launch: d.from - 0.6, col: p4.from + 3, row: p4.row },
    { launch: e.from - 0.6, col: p5.from + 3, row: p5.row },
    { launch: f.from - 0.6, col: p6.from + 3, row: p6.row },
  ]
  for (const [k, leg] of legs.entries())
    assert.ok(
      glideCorridor(run, go, leg.launch, leg.col, leg.row),
      `glides wind corridor ${k + 1}`,
    )
  // The stilt corridor: hop onto the stilt, lean into any gust, hop on.
  walk(run, go, g.from - 1.5)
  assert.ok(glideTo(run, go, stilt.from + 1, stilt.row), 'onto the stilt')
  for (let i = 0; i < 300 && lullLeft(run) < 70; i++) {
    const drift = run.hero.x - (stilt.from + 1) * TILE
    go(drift < -2 ? ['right'] : drift > 2 ? ['left'] : [])
  }
  assert.equal(feetRow(run), stilt.row, 'she holds the stilt through the gust')
  assert.ok(
    glideTo(run, go, g.to + 4, WINDMILL.floor),
    'off the stilt into the mill yard',
  )
}

/** The Test: wait for a lull on the gallery, glide the gap, swat kites. */
function glideTest(run: PlumberRun, go: Step) {
  const { gallery, landing } = WINDMILL
  walk(run, go, gallery.to - 4)
  for (
    let i = 0;
    i < 300 && !(run.tick % 300 >= 140 && run.tick % 300 < 145);
    i++
  )
    go()
  return glideTo(run, go, landing.from + 3, landing.row, gallery.to + 0.4, true)
}

/** Off the landing post and home to the goal. */
function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 900 && modeOf(run) === 'play'; i++) go(['right'])
}

/** Board a sail from the tower cap and ride it to the top of its turn. */
function sailToTop(run: PlumberRun, go: Step) {
  const { tower, sails } = WINDMILL
  walk(run, go, tower.from + 2.5)
  const deck = boardWheel(
    run,
    go,
    () => sailDecks(run),
    sails.row + sails.radius,
  )
  rideUntil(
    run,
    go,
    deck,
    () => deck.y <= (sails.row - sails.radius) * TILE + 1,
  )
  return deck
}

/** The predictive pilot plays the Gen-1 street up to the glider. */
function playStreet(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 60 * 200; i++) {
    if (modeOf(run) !== 'play' || run.hero.x >= 404 * TILE) break
    run.update(pilot.pilotInput())
  }
  assert.equal(run.mode, 'play')
  const go: Step = (held, pressed) => frame(run, held, pressed)
  walk(run, go, WINDMILL.glider.col + 0.5)
  assert.equal(run.power, 'bellows', 'she picks up the Bellows Glider')
  return go
}

/** 5-2 Windmill Platform from the map, by its normal exit. */
export function driveWindmillPlatform(run: PlumberRun) {
  const go = playStreet(run)
  glideCorridors(run, go)
  throughGearRoom(run, go)
  climbTower(run, go)
  sailToGallery(run, go)
  assert.ok(glideTest(run, go), 'the Test glide lands')
  finish(run, go)
}

/**
 * 5-2 by its secret exit: up the mill to the tower cap, a sail to the top,
 * the updraft into the cloud bank, and Down on the Bypass Valve (sky-3).
 */
export function driveWindmillSecret(run: PlumberRun) {
  const go = playStreet(run)
  glideCorridors(run, go)
  throughGearRoom(run, go)
  climbTower(run, go)
  sailToTop(run, go)
  const { cloud } = WINDMILL
  go(['a'], ['a'])
  for (let i = 0; i < 500 && modeOf(run) === 'play'; i++) {
    const high = run.hero.y + HERO_TALL < (cloud.row - 1) * TILE
    const held: ArcadeButton[] = ['a']
    if (high || run.hero.vy > 0) held.push('right')
    go(held)
    if (i > 2 && run.ground) break
  }
  for (let i = 0; i < 6; i++) go()
  assert.equal(feetRow(run), cloud.row, 'onto the cloud island')
  walk(run, go, cloud.valve + 0.5)
  assert.equal(run.mode, 'play', 'no automatic clear')
  go([], ['down'])
}
