// Real-input driver for Save the Plumber 5-castle Thunder Station in the
// connected World 5 replay (conductor save-the-plumber t-064): the same
// input verifyCabinetSavePlumberThunderStation.test.ts plays its connected
// clear with. The predictive pilot plays the approach, both galleries, the
// signal house and Admiral Gust's first two phases; in his third phase,
// fought weightless inside the eye, she steers with the X jets, hovers over
// him and drops on him while he recovers. Nothing teleports or injects a
// clear.
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'

const pilotOf = (run: PlumberRun) =>
  run as unknown as { pilotInput(): InputFrame }

/**
 * Weightless steering: hold a direction toward the speed she should have and
 * fire the X jets; A brakes. `dive` drops straight onto the target.
 */
function jetToward(run: PlumberRun, x: number, y: number, dive = false) {
  const input = emptyInput()
  const hero = run.hero
  const dx = x - hero.x
  const dy = y - (hero.y + HERO_TALL / 2)
  const dist = Math.hypot(dx, dy) || 1
  const want = dive ? 3 : Math.min(2.6, dist / 24)
  const ex = (dx / dist) * want - hero.vx
  const ey = (dy / dist) * want - hero.vy
  const speed = Math.hypot(hero.vx, hero.vy)
  if (
    !dive &&
    (speed > want + 0.6 || (hero.vx * dx + hero.vy * dy < 0 && speed > 0.4))
  )
    input.held.a = true
  const error = Math.hypot(ex, ey)
  if (error > 0.9) {
    input.held.right = ex > 0.38 * error
    input.held.left = ex < -0.38 * error
    input.held.down = ey > 0.38 * error
    input.held.up = ey < -0.38 * error
    input.held.x = true
    input.pressed.x = true
  }
  return input
}

/** Inside the eye: hover over the Admiral, drop on him while he recovers. */
function eyeInput(run: PlumberRun): InputFrame {
  const boss = run.boss!
  const top = boss.y - 66
  const dive =
    boss.state === 'recover' &&
    Math.abs(run.hero.x - boss.x) < 14 &&
    run.hero.y + HERO_TALL < top
  return jetToward(run, boss.x, dive ? boss.y : top - 34 - HERO_TALL / 2, dive)
}

/** The pilot's own frames, and eye steering once the fight is weightless. */
const fightInput = (run: PlumberRun): InputFrame =>
  run.weightless && run.locked ? eyeInput(run) : pilotOf(run).pilotInput()

/** 5-castle Thunder Station from the map, through Admiral Gust to the clear. */
export function driveThunderStation(run: PlumberRun) {
  for (let i = 0; i < 60 * 400 && run.mode === 'play'; i++)
    run.update(fightInput(run))
}
