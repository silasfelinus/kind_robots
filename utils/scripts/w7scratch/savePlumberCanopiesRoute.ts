// Real-input drivers for Save the Plumber 3-3 Firefly Canopies (conductor
// save-the-plumber t-043). Every helper presses buttons frame by frame through
// run.update(): the predictive pilot walks the groves, and small controllers
// take over where a beat needs a player's reading of the course: following
// swarms of three (or four) fireflies across the false-swarm crossing,
// dropping through the dark canopy to the moss lantern's ledge, and chasing
// the single blue firefly up to the treetop Bypass Valve.
import {
  CANOPY_DROP,
  CANOPY_TREETOP,
  FALSE_SWARM_CROSSING,
  TILE,
} from '../../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  type PlumberRun,
} from '../../arcade/games/savePlumberPreview'
import {
  emptyInput,
  type ArcadeButton,
  type InputFrame,
} from '../../arcade/types'

export function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

export const feetRow = (run: PlumberRun) =>
  Math.round((run.hero.y + HERO_TALL) / TILE)
export const heroCol = (run: PlumberRun) => run.hero.x / TILE

/** The predictive pilot's own button frames until `done` (or a death). */
export function pilotUntil(
  run: PlumberRun,
  done: () => boolean,
  limit = 30000,
) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && run.mode === 'play' && !done(); i++)
    run.update(pilot.pilotInput())
}

/** Walk (no jump) until her x is `col` tiles, then let her settle. */
export function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE
  for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 2; i++) {
    if (run.mode !== 'play') return
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 12 && run.mode === 'play'; i++) frame(run)
}

/**
 * A full-height jump steered toward x = `col` tiles. Returns true once she
 * stands with her feet on `row`; false if she lands elsewhere, falls out of
 * the world or the attempt times out.
 */
export function jumpTo(run: PlumberRun, col: number, row: number): boolean {
  const x = col * TILE
  for (let i = 0; i < 160; i++) {
    if (run.mode !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(run, held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let settle = 0; settle < 6 && run.mode === 'play'; settle++)
        frame(run)
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Where a swarm hovers now, in pixels, with its firefly count. */
function swarmsNow(run: PlumberRun) {
  return run.fireflies.map((swarm, index) => {
    const at = run.fireflyCell(index)
    return {
      count: swarm.count,
      x: (at.col + 0.5) * TILE,
      col: at.col,
      row: at.row,
    }
  })
}

/** The first standing surface under a column, at or below `from` (24: none). */
function surfaceBelow(run: PlumberRun, col: number, from: number) {
  for (let row = from; row < 24; row++) if (run.solidAt(col, row)) return row
  return 24
}

/**
 * The false-swarm crossing, played by reading the fireflies. From the near
 * bank, each hop jumps for the nearest swarm ahead with `count` fireflies
 * (falling back on a swarm of three while no such swarm is in reach) and
 * aims at the stone its glow promises: the surface under a swarm of three,
 * or, for a swarm of four, the spot two rows under it where the stepping
 * rhythm says a stone should be. Returns the hops and whether she fell.
 */
export function followSwarms(run: PlumberRun, count: 3 | 4) {
  const crossing = FALSE_SWARM_CROSSING
  const hops: { col: number; row: number; count: number }[] = []
  for (let hop = 0; hop < 40 && run.mode === 'play'; hop++) {
    if (run.hero.x >= (crossing.farBank + 1) * TILE) break
    const ahead = swarmsNow(run).filter(
      (swarm) =>
        swarm.col >= crossing.from &&
        swarm.col < crossing.farBank &&
        swarm.x > run.hero.x + TILE &&
        swarm.x < run.hero.x + 9 * TILE,
    )
    const nearest = (want: number) =>
      ahead.filter((swarm) => swarm.count === want).sort((a, b) => a.x - b.x)[0]
    const target = nearest(count) ?? nearest(3)
    if (!target) {
      jumpTo(run, crossing.farBank + 2, crossing.bank)
      break
    }
    const row =
      target.count === 3
        ? surfaceBelow(run, target.col, target.row + 1)
        : target.row + 2
    hops.push({ col: target.col, row, count: target.count })
    const edge = run.hero.x
    // Step to the lip of the stone before leaping.
    for (let i = 0; i < 60 && run.ground; i++) {
      const lip = run.solidAt(
        Math.floor((run.hero.x + 10) / TILE),
        feetRow(run),
      )
      if (!lip) break
      frame(run, ['right'])
    }
    if (run.hero.x < edge) break
    if (!jumpTo(run, target.col + 0.5 + (target.count === 3 ? 0.5 : 0), row))
      break
  }
  for (let i = 0; i < 200 && run.mode === 'play' && !run.ground; i++) frame(run)
  return { hops, fell: run.mode !== 'play' }
}

/**
 * The dark canopy drop: the pilot climbs onto the leaf deck, she walks to the
 * lip of the first hole and steps off it holding right, steering for the moss
 * lantern's glow; the ledge under the deck catches her and the Golden Gear
 * waits beside the lantern. Walking on, the springstep bounces her up
 * through the second hole and she steers right onto the deck again. With
 * `steer` false she is nudged off the lip and drops blind: nothing catches
 * her.
 */
export function dropForCanopyGear(run: PlumberRun, steer = true) {
  const drop = CANOPY_DROP
  pilotUntil(
    run,
    () =>
      run.ground &&
      feetRow(run) === drop.deck.row &&
      run.hero.x > (drop.deck.from + 2) * TILE,
  )
  walkTo(run, drop.hole.from - 0.7)
  if (steer) {
    let airborne = false
    for (let i = 0; i < 160 && run.mode === 'play'; i++) {
      frame(run, ['right'])
      if (!run.ground) airborne = true
      else if (airborne) break
    }
  } else {
    // Nudged off the lip a tap at a time, she drops almost straight down.
    for (let i = 0; i < 120 && run.ground; i++)
      frame(run, i % 6 === 0 ? ['right'] : [])
    for (let i = 0; i < 120 && !run.ground && run.mode === 'play'; i++)
      frame(run)
  }
  for (let i = 0; i < 6 && run.mode === 'play'; i++) frame(run)
  const landed = run.mode === 'play' && run.ground ? feetRow(run) : null
  if (!steer || landed !== drop.ledge.row) return { landed, bounced: false }
  walkTo(run, drop.gear.col + 0.5)
  let bounced = false
  for (let i = 0; i < 240 && run.mode === 'play'; i++) {
    const rising = run.hero.vy < -6
    if (rising) bounced = true
    frame(run, run.hero.vy > -2 || run.ground ? ['right'] : [])
    if (bounced && run.ground) break
  }
  return { landed, bounced, back: run.ground ? feetRow(run) : null }
}

/**
 * The treetop secret by real controls, led by the blue firefly: as she walks
 * under it on the path it flits up to the first hidden branch; she jumps to
 * each branch it has moved over, then up through the gap in the leaf roof
 * onto the canopy and up to the crown, where it settles over the Bypass Valve.
 * Returns the firefly's trail step after each move, then turns the valve.
 */
export function followBlueFirefly(run: PlumberRun) {
  const top = CANOPY_TREETOP
  const blue = run.fireflies.findIndex((swarm) => swarm.blue)
  const steps: number[] = []
  const step = () => run.fireflySteps[blue] ?? 0
  pilotUntil(run, () => run.ground && run.hero.x > (top.firefly.col - 6) * TILE)
  walkTo(run, top.firefly.col + 0.5)
  for (let i = 0; i < 40; i++) frame(run)
  const pathCamera = run.cameraY
  steps.push(step())
  const [low, high] = top.branches
  const moves: [number, number][] = [
    [low.from + 1.5, low.row],
    [high.to + 0.5, high.row],
    [top.roof.gap.to + 2.5, top.roof.row],
    [top.valve.col + 0.5, top.crown.row],
  ]
  const landings: boolean[] = []
  for (const [col, row] of moves) {
    // Under the roof gap she steps beneath it before leaping up through.
    if (row === top.roof.row) walkTo(run, top.roof.gap.from + 1.5)
    landings.push(jumpTo(run, col, row))
    steps.push(step())
  }
  walkTo(run, top.valve.col + 0.5)
  frame(run, [], ['down'])
  return { blue, steps, landings, pathCamera }
}

/**
 * Lights On by real controls: with the lights up, she climbs the hidden steps
 * (`steps`, lowest first) to the Pearl past the woken spring hares, jumping
 * again from wherever a hare's kick leaves her; landing on a hare's back
 * springs her up. Returns the springs and hits she took.
 */
export function climbLightsOn(
  run: PlumberRun,
  steps: readonly { row: number; from: number; to: number }[],
  pearl: { col: number; row: number },
) {
  let springs = 0
  let hits = 0
  let hearts = run.hearts
  let flying = false
  const watch = () => {
    if (run.hero.vy < -9 && !flying) springs++
    flying = run.hero.vy < -9 || (flying && !run.ground)
    if (run.hearts < hearts) hits++
    hearts = run.hearts
  }
  for (let i = 0; i < 40 && run.mode === 'play' && run.wildwaterActive; i++) {
    if (!run.ground) {
      for (let k = 0; k < 120 && !run.ground && run.mode === 'play'; k++) {
        const x = (pearl.col + 0.5) * TILE
        frame(
          run,
          Math.abs(run.hero.x - x) > 3
            ? [run.hero.x < x ? 'right' : 'left']
            : [],
        )
        watch()
      }
      continue
    }
    const next = steps.find((step) => step.row < feetRow(run))
    if (!next) {
      walkTo(run, pearl.col + 0.5)
      watch()
      continue
    }
    jumpTo(run, next.from + 1.5, next.row)
    watch()
  }
  return { springs, hits }
}
