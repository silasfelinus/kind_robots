import {
  TILE,
  WINDFALL_FLIGHT,
  WINDFALL_TRESTLE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

// Windfall Ridge (map node 3-4, course 3-windfall) real-input drivers. The
// predictive pilot walks the on-foot stretches; a cart controller boards each
// orchard cart and rides it with real buttons: it keeps her over the deck,
// jumps each storm bough and ducks each hanging one as it comes, jumps the
// diving gulls, and, by plan, bonks the switch lever onto the lower track,
// leaps from the cart onto the broken trestle for the Gear, or steers a seed-
// sailed cart around the storm clouds to the Pearl. No teleport, fixture or
// clear injection; deaths respawn normally and the route resumes.

const HALF = 9

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

export type WindfallPlan = {
  /** Bonk the switch lever so the second cart takes the lower track. */
  lower?: boolean
  /** Leap from the first cart onto the broken trestle for the Gear. */
  gear?: boolean
  /** Turn the depot's Wild Tap before boarding the second cart. */
  flight?: boolean
}

export type WindfallStats = {
  boughsJumped: number
  hangingDucked: number
  gullJumps: number
  bonks: number
  rodeLower: boolean
  trestleLanded: boolean
  rideTicks: number
  darkRideTicks: number
  flightTicks: number
  tapped: boolean
}

/**
 * Real cart controls. Returns false while no cart needs her (the pilot walks
 * then): before a waiting cart, after a cart has stopped, or off the rails.
 */
export function windfallCartController(run: PlumberRun, plan: WindfallPlan) {
  const stats: WindfallStats = {
    boughsJumped: 0,
    hangingDucked: 0,
    gullJumps: 0,
    bonks: 0,
    rodeLower: false,
    trestleLanded: false,
    rideTicks: 0,
    darkRideTicks: 0,
    flightTicks: 0,
    tapped: false,
  }
  const passed = new Set<object>()
  const gulls = new Set<object>()
  let hold = 0
  let leaping = false
  let onTrestle = false
  function step(): boolean {
    const hero = run.hero
    const { ledge } = WINDFALL_TRESTLE
    // The broken trestle: walk east along the high track and drop off its
    // end to the depot.
    if (onTrestle) {
      if (run.ground && hero.x > (ledge.to + 2) * TILE) {
        onTrestle = false
        return false
      }
      frame(run, ['right'])
      return true
    }
    const tap = WINDFALL_FLIGHT.tap
    if (
      plan.flight &&
      !stats.tapped &&
      !run.wildwaterActive &&
      run.ground &&
      hero.x > (tap.col - 8) * TILE &&
      hero.x < (tap.col + 3) * TILE &&
      Math.abs(hero.y + HERO_TALL - tap.row * TILE) < 4
    ) {
      const x = tap.col * TILE + TILE / 2
      if (Math.abs(hero.x - x) > 2) frame(run, [hero.x < x ? 'right' : 'left'])
      else if (Math.abs(hero.vx) > 0.05) frame(run)
      else {
        frame(run, [], ['x'])
        stats.tapped = run.wildwaterActive
      }
      return true
    }
    const riding = run.orchardCarts.find((cart) => run.riding === cart.deck)
    const near = run.orchardCarts.find(
      (cart) =>
        !cart.launched &&
        hero.x > cart.deck.x - 6 * TILE &&
        hero.x < cart.deck.x + cart.deck.w &&
        Math.abs(hero.y + HERO_TALL - cart.deck.y) < 4,
    )
    const aloft = run.orchardCarts.find(
      (cart) =>
        cart.launched &&
        cart.deck.x < cart.endX &&
        !run.ground &&
        hero.x > cart.deck.x - 2 * TILE &&
        hero.x < cart.deck.x + cart.deck.w + 2 * TILE &&
        hero.y + HERO_TALL < cart.deck.y + 2,
    )
    const cart = riding ?? aloft ?? near
    if (!cart) return false
    const deck = cart.deck
    if (riding && deck.x >= cart.endX) return false
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const center = deck.x + deck.w / 2
    if (!cart.launched) {
      // Board: step onto the waiting cart.
      if (hero.x < center - 3) held.push('right')
      frame(run, held)
      return true
    }
    if (riding) {
      stats.rideTicks++
      if (run.darknessActive) stats.darkRideTicks++
      if (cart.flying) stats.flightTicks++
      if (cart.lower) stats.rodeLower = true
    }
    // Keep pace with the deck, a little behind its middle; in the air, match
    // its speed rather than braking.
    const error = center - 4 - hero.x
    const speed = cart.line.speed
    if (riding) {
      if (error > 3) held.push('right')
      else if (error < -3) held.push('left')
    } else if (error > 2 && hero.vx < speed + 0.8) held.push('right')
    else if (error < -14 && hero.vx > speed - 0.5) held.push('left')
    const line = run.orchardCarts.indexOf(cart)
    const route = cart.lower ?? cart.switched
    if (riding && !leaping) {
      const lever = cart.line.switch?.lever
      if (
        plan.lower &&
        lever &&
        cart.lower === null &&
        !cart.switched &&
        !cart.leverRest
      ) {
        const dx = (lever.col + 0.5) * TILE - hero.x
        if (dx > 0 && dx < 14) {
          pressed.push('a')
          hold = 18
          stats.bonks++
        }
      }
      if (
        plan.gear &&
        line === 0 &&
        hero.x >= (WINDFALL_TRESTLE.window.from + 2) * TILE &&
        hero.x < WINDFALL_TRESTLE.window.to * TILE
      ) {
        pressed.push('a')
        hold = 18
        leaping = true
      }
    }
    let duck = false
    if (!leaping && !cart.flying)
      for (const snag of run.cartSnags) {
        if (snag.line !== line || passed.has(snag)) continue
        if (!!snag.lower !== !!route && cart.line.switch) {
          const fork = cart.line.switch.rails
          if (snag.col > fork[0]!.col && snag.col < fork[fork.length - 1]!.col)
            continue
        }
        const box = run.snagBox(snag)
        if (hero.x - HALF > box.x1 + 1) {
          passed.add(snag)
          if (snag.kind === 'bough') stats.boughsJumped++
          else stats.hangingDucked++
          continue
        }
        const dist = box.x0 - (hero.x + HALF)
        if (snag.kind === 'hanging' && dist < 28) duck = true
        if (snag.kind === 'bough' && riding && dist < 5 && dist > -6) {
          pressed.push('a')
          hold = 18
        }
      }
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !gulls.has(foe),
    )
    if (diver && riding && !duck) {
      gulls.add(diver)
      pressed.push('a')
      hold = 14
      stats.gullJumps++
    }
    if (riding && cart.flying) {
      const col = hero.x / TILE
      const sails = WINDFALL_FLIGHT.sails
      const cloud = sails.clouds.find(
        (c) => c.col + 2 > col - 1 && c.col < col + 14,
      )
      const pearl = WINDFALL_FLIGHT.pearl
      const wantLow =
        (cloud && cloud.top <= sails.top + 1) ||
        (!cloud &&
          run.wildwaterActive &&
          pearl.col > col - 1 &&
          pearl.col < col + 18)
      if (wantLow) duck = true
    }
    if (duck && riding) held.push('down')
    if (hold > 0) {
      held.push('a')
      hold--
    }
    if (leaping) {
      held.length = 0
      held.push('right')
      if (hold > 0) held.push('a')
    }
    frame(run, held, pressed)
    if (
      leaping &&
      run.ground &&
      Math.round((hero.y + HERO_TALL) / TILE) === ledge.row &&
      hero.x > ledge.from * TILE
    ) {
      leaping = false
      onTrestle = true
      stats.trestleLanded = true
    }
    return true
  }
  return Object.assign(step, { stats })
}

/**
 * Drive Windfall Ridge from wherever she stands until the goal (or the run
 * ends): the pilot on foot, real cart controls aboard.
 */
export function driveWindfallRoute(
  run: PlumberRun,
  plan: WindfallPlan = {},
  limit = 30000,
) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const carts = windfallCartController(run, plan)
  for (let i = 0; i < limit; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (!carts()) run.update(pilot.pilotInput())
  }
  return carts.stats
}

/** Drive until a condition holds (pilot on foot, real cart controls). */
export function driveWindfallUntil(
  run: PlumberRun,
  done: () => boolean,
  plan: WindfallPlan = {},
  limit = 30000,
) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const carts = windfallCartController(run, plan)
  for (let i = 0; i < limit && !done(); i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (!carts()) run.update(pilot.pilotInput())
  }
  return carts.stats
}
