// Real-input driver for Save the Plumber 5-3 Airship Sorting Yard in the
// connected World 5 replay (conductor save-the-plumber t-064): the same
// controllers verifyCabinetSavePlumberAirship.test.ts plays its connected
// clear with. The predictive pilot plays the Gen-1 yard; under the forced
// scroll she hops both airships' crate runs crate to crate, rides the
// sorting crane's hook and runs the final sorting chute to the bin. Nothing
// teleports, injects a clear or edits inventory.
import assert from 'node:assert/strict'
import { AIRSHIP, TILE } from '../arcade/games/savePlumberLevels'
import { HERO_HALF, type PlumberRun } from '../arcade/games/savePlumberPreview'
import type { ArcadeButton, InputFrame } from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void

/** The farthest x the forced scroll lets her reach right now. */
function reach(run: PlumberRun): number {
  if (run.scrollRail === null) return Infinity
  return run.scrollRail + 480 - HERO_HALF - 14
}

/** Walk (no jump) to x = `col` tiles through `go`, then settle. */
function walk(run: PlumberRun, col: number, go: Step) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (run.mode !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 4 && run.mode === 'play'; i++) go()
  for (let i = 0; i < 40 && run.mode === 'play' && !run.ground; i++) go()
}

/** A full-height jump through `go`, steered toward x = `col` tiles. */
function leap(run: PlumberRun, col: number, row: number, go: Step): boolean {
  const x = col * TILE
  for (let i = 0; i < 160; i++) {
    if (run.mode !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 3 && run.mode === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Wait (standing) until the scroll lets her reach x = `col` tiles. */
function waitForView(run: PlumberRun, col: number, go: Step) {
  for (let i = 0; i < 2400 && run.mode === 'play'; i++) {
    if (reach(run) >= col * TILE) return
    go()
  }
}

type Landing = { col: number; row: number }
/** Each crate of a run as a landing, west to east (her feet over its middle). */
function crateLandings(...lefts: number[]): Landing[] {
  return lefts.map((left) => {
    const run = AIRSHIP.crates.find((r) =>
      (r.cols as readonly number[]).includes(left),
    )!
    return { col: left + 1, row: run.row }
  })
}

/**
 * Cross one crate run to the island beyond: from the island's east edge she
 * waits until the scroll shows the far island, then hops crate to crate
 * without stopping (each holds her only a moment), landing on `island`.
 */
function crossRun(
  run: PlumberRun,
  crates: Landing[],
  island: { from: number; row: number },
  go: Step,
  ready: () => boolean = () => true,
) {
  waitForView(run, island.from + 2, go)
  for (let i = 0; i < 2400 && run.mode === 'play' && !ready(); i++) go()
  for (const crate of crates) {
    const ok = leap(run, crate.col, crate.row, go)
    assert.ok(ok, `onto the crate at ${crate.col - 1}, row ${crate.row}`)
  }
  assert.ok(
    leap(run, island.from + 1.5, island.row, go),
    `onto the island at ${island.from}`,
  )
}

const island = (from: number) => AIRSHIP.islands.find((i) => i.from === from)!

/** Ship one, from its bow to the stern, through `go`. */
function sailShipOne(run: PlumberRun, go: Step) {
  walk(run, 452.4, go)
  crossRun(run, crateLandings(454, 457, 460), island(467), go)
  walk(run, 473.4, go)
  crossRun(run, crateLandings(475, 478, 481, 484, 487), island(490), go)
  walk(run, 496.4, go)
  crossRun(run, crateLandings(499, 502, 505, 508, 511), island(514), go)
  walk(run, 519.4, go)
  crossRun(run, crateLandings(521, 524, 527, 530), island(533), go)
  walk(run, 539.4, go)
}

/** Up to the crane cab, then ride its hook over to ship two's bow. */
function crossCrane(run: PlumberRun, go: Step) {
  const { cab, hook } = AIRSHIP.crane
  assert.ok(leap(run, cab.from + 1.5, cab.row, go), 'up to the crane cab')
  walk(run, cab.to + 0.3, go)
  const hookDeck = run.platforms.find((p) => p.trapeze)!
  const bow = island(AIRSHIP.bay.from)
  waitForView(run, bow.from + 2, go)
  // Wait for the hook to swing back west, and jump as it nears its end.
  for (let i = 0; i < 400 && run.mode === 'play'; i++) {
    const phase = run.tick % hook.period
    if (phase === hook.period * 0.75 - 38) break
    go()
  }
  const west = hook.col + 0.5 - hook.radius * Math.sin(0.4)
  assert.ok(
    leap(run, west, hook.row + hook.radius - 1, go) || run.riding === hookDeck,
    'onto the crane hook',
  )
  assert.equal(run.riding, hookDeck, 'she rides the hook')
  for (let i = 0; i < 400 && run.mode === 'play'; i++) {
    const phase = run.tick % hook.period
    if (phase === hook.period * 0.25 - 14) break
    const centre = hookDeck.x + hookDeck.w / 2
    go(
      Math.abs(run.hero.x - centre) > 3
        ? [run.hero.x < centre ? 'right' : 'left']
        : [],
    )
  }
  assert.ok(
    leap(run, bow.from + 1.5, bow.row, go),
    'off the hook onto ship two',
  )
}

/** Every tick ahead until the cargo drop over column `col` next falls. */
function nextDrop(run: PlumberRun, col: number) {
  const cargo = run.cargo.find((c) => Math.abs(c.x - (col + 0.5) * TILE) < 1)!
  return (240 - run.cargoPhase(cargo)) % 240
}

/** Ship two's last runs and the final sorting chute, to the goal. */
function sailShipTwoAft(run: PlumberRun, go: Step) {
  crossRun(run, crateLandings(615, 618, 621, 624, 627), island(630), go)
  walk(run, 636.4, go)
  crossRun(run, crateLandings(638, 641, 644, 647), island(650), go)
  walk(run, 656.4, go)
}

/**
 * The Test: down the sorting chute in two legs, each set off just after the
 * hopper's drop over that leg has fallen past, crate to crate to the bin.
 */
function runChute(run: PlumberRun, go: Step) {
  const { drops, baffle } = AIRSHIP.chute
  crossRun(
    run,
    crateLandings(658, 661, 664, 667),
    { from: baffle.from, row: baffle.row },
    go,
    () => nextDrop(run, drops[0]) === 160,
  )
  walk(run, baffle.to + 0.4, go)
  waitForView(run, AIRSHIP.bin.goal, go)
  for (let i = 0; i < 300 && nextDrop(run, drops[1]) !== 170; i++) go()
  for (const crate of crateLandings(675, 678, 681))
    assert.ok(leap(run, crate.col, crate.row, go), `chute crate ${crate.col}`)
  assert.ok(leap(run, AIRSHIP.bin.from + 1.5, AIRSHIP.bin.row, go), 'the bin')
  for (let i = 0; i < 400 && run.mode === 'play'; i++) go(['right'])
}

/** Ship two from its bow to the goal, skipping the tap. */
function sailShipTwo(run: PlumberRun, go: Step) {
  walk(run, AIRSHIP.bay.to + 0.4, go)
  crossRun(run, crateLandings(573, 576, 579, 582), island(585), go)
  walk(run, 591.4, go)
  crossRun(run, crateLandings(594, 597, 600, 603), island(606), go)
  walk(run, 613.4, go)
  sailShipTwoAft(run, go)
  runChute(run, go)
}

/** 5-3 Airship Sorting Yard from the map: yard, both ships, the chute. */
export function driveAirshipYard(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 60 * 200; i++) {
    if (run.mode !== 'play' || run.hero.x >= 436 * TILE) break
    run.update(pilot.pilotInput())
  }
  assert.equal(run.mode, 'play')
  const go: Step = (held, pressed) => frame(run, held, pressed)
  walk(run, 444.5, go)
  assert.ok(leap(run, 448.5, AIRSHIP.hatch.row, go), 'up onto the bow')
  sailShipOne(run, go)
  crossCrane(run, go)
  sailShipTwo(run, go)
}
