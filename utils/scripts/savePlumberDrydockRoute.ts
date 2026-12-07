import assert from 'node:assert/strict'
import { TILE } from '../arcade/games/savePlumberLevels'
import {
  CAPTAIN_ARENA,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'

const arena = CAPTAIN_ARENA
const center = (col: number) => col * TILE + TILE / 2

/** Drive the actual-input captain route on an already-loaded campaign run. */
export function driveDrydockMainRoute(first: PlumberRun) {
  assert.equal(first.stage.code, '2-4')
  assert.equal(first.mode, 'play')
  assert.equal(first.autopilot, false)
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
      (w) => Math.abs(w.x - hero.x) < 52 && Math.sign(hero.x - w.x) === w.dir,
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
  for (; firstTicks < 36000 && !first.cleared.includes('2-4'); firstTicks++) {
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
  return { firstTicks, furthest, phases, tidecoatInFlood }
}
