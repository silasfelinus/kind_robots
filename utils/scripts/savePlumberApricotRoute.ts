// Real-input route pieces for Apricot Slope (3-1), shared by its tests.
import {
  APRICOT_HARE_CLIFF as CLIFF,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

/** Past this a basin hare sits too near the doorway to walk around. */
const DOOR_EDGE = (CLIFF.wall.col - 1.6) * TILE
const FLOOR = CLIFF.shaft.floor * TILE
const LEDGE = CLIFF.ledge.row * TILE
const TOP = CLIFF.cliff.top * TILE
const feet = (run: PlumberRun) => run.hero.y + HERO_TALL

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

/** The two hutch hares between the Test step and the cliff. */
export function shaftHares(run: PlumberRun) {
  return run.foes.filter(
    (foe) =>
      foe.kind === 'spring-hare' &&
      foe.x > CLIFF.step.to * TILE &&
      foe.x < CLIFF.cliff.from * TILE,
  )
}

/**
 * Real-input chain from the Test checkpoint: walk into the shaft, jump and steer
 * onto the hare of her tier, ride each bounce straight up through the ledge
 * and, from the second, steer onto the cliff top.
 */
export function climbApricotHareChain(run: PlumberRun) {
  const hares = shaftHares(run)
  if (hares.length !== 2) throw new Error('the hare shaft needs both hares')
  let bounces = 0
  let sprung = false
  let t = 0
  for (; t < 3000; t++) {
    const hero = run.hero
    if (run.ground && feet(run) === TOP) break
    const tierFeet = feet(run) <= LEDGE ? LEDGE : FLOOR
    const hare = hares.find(
      (foe) => foe.state !== 'gone' && Math.abs(foe.y - tierFeet) < 72,
    )
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const inBasin = hero.x < CLIFF.shaft.from * TILE
    const entering = hero.x < (CLIFF.shaft.from + 0.6) * TILE
    const doorX = (CLIFF.shaft.from + 1) * TILE
    // A hare tucked against the doorway is jumped from its left; one behind
    // her is left behind (it follows her into the shaft).
    const blocking = hare && hare.x > hero.x - 4 && hare.x > DOOR_EDGE
    const gap = hare ? Math.abs(hare.x - hero.x) : Infinity
    // Jump just after her hare lands: it rests a full second, longer than
    // she is airborne, so she comes down on it.
    const rested = hare && hare.vy === 0 && hare.timer > 48
    if (run.ground && entering && !blocking) held.push('right')
    else if (run.ground) {
      // About to hop at her: step back so it lands short.
      const winding = hare && hare.vy === 0 && hare.timer < 24 && gap < 64
      if (rested && gap < 26) {
        pressed.push('a')
        held.push('a')
      } else if (rested && gap > 22)
        held.push(hare.x > hero.x ? 'right' : 'left')
      else if (winding && !inBasin)
        held.push(hare.x > hero.x ? 'left' : 'right')
    } else {
      held.push('a')
      let target: number
      if (sprung)
        target =
          feet(run) < LEDGE - 4
            ? (CLIFF.cliff.from + 2) * TILE
            : inBasin && blocking
              ? hare.x - 30
              : (CLIFF.shaft.from + 2) * TILE
      else if (inBasin && blocking) target = hare.x - 30
      else if (inBasin) target = doorX
      else target = hare?.x ?? hero.x
      if (Math.abs(target - hero.x) > 3)
        held.push(target > hero.x ? 'right' : 'left')
    }
    const before = hero.vy
    frame(run, held, pressed)
    if (run.hero.vy < -10.5 && before >= 0) {
      bounces++
      sprung = true
    }
    if (run.ground) sprung = false
  }
  return { bounces, frames: t }
}

/**
 * The connected 3-1 route with real input frames only: the autopilot's own
 * input frames drive her to the Test checkpoint (its pilot-only staircase is
 * absent in a real run), the hare chain takes her up the cliff, and the
 * autopilot's frames finish the course. Returns the ticks played.
 */
export function driveApricotSlope(
  run: PlumberRun,
  onTick: (tick: number) => void = () => {},
  limit = 60 * 300,
) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  let ticks = 0
  let climbed = false
  const step = (input: InputFrame) => {
    run.update(input)
    onTick(ticks++)
  }
  while (!run.cleared.length && ticks < limit) {
    if (run.mode !== 'play') {
      step(emptyInput())
      continue
    }
    const atTest =
      !climbed &&
      run.ground &&
      run.hero.x >= (CLIFF.checkpoint.col + 0.3) * TILE &&
      run.hero.x < CLIFF.wall.col * TILE
    if (atTest) {
      ticks += climbApricotHareChain(run).frames
      climbed = run.ground && feet(run) === TOP
      continue
    }
    step(pilot.pilotInput())
  }
  return ticks
}
