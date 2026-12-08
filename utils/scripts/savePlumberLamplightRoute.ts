import {
  LAMPLIGHT_FREEZE,
  LAMPLIGHT_GEAR,
  SOLID_ICE,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import { raftController } from './savePlumberBoneyardRoute'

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

function pilotUntil(run: PlumberRun, done: () => boolean, limit = 20000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && run.mode === 'play' && !done(); i++)
    run.update(pilot.pilotInput())
}

function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE
  for (let i = 0; i < 400 && Math.abs(run.hero.x - x) > 2; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  for (let i = 0; i < 20; i++) frame(run)
}

/** A full-height jump; returns the row her feet land on. */
function jump(run: PlumberRun, toward: ArcadeButton[] = []) {
  frame(run, toward, ['a'])
  for (let i = 0; i < 16; i++) frame(run, [...toward, 'a'])
  for (let i = 0; i < 80 && !run.ground; i++) frame(run, toward)
  for (let i = 0; i < 10; i++) frame(run)
  return Math.round((run.hero.y + HERO_TALL) / TILE)
}

/**
 * The summit Gear: the pilot climbs the cascades, then real jumps scale the
 * two one-way ledges above the top terrace and leap for the Gear. Returns the
 * feet row of each landing.
 */
export function climbLamplightGear(run: PlumberRun) {
  const [low] = LAMPLIGHT_GEAR.ledges
  pilotUntil(run, () => run.hero.x > (low.from + 1) * TILE && run.ground)
  walkTo(run, low.from + 0.9)
  const first = jump(run)
  walkTo(run, low.to + 0.6)
  const second = jump(run, ['right'])
  walkTo(run, LAMPLIGHT_GEAR.gear.col + 0.5)
  const top = jump(run)
  return { first, second, top }
}

/**
 * Rapids Freeze: the pilot reaches the west raft dock, X turns the tap, then
 * she runs the frozen reach on foot, hopping each gull as it starts its dive,
 * to the Pearl on the top dock.
 */
export function crossRapidsFreeze(run: PlumberRun) {
  const { tap, pearl } = LAMPLIGHT_FREEZE
  pilotUntil(run, () => run.hero.x > (tap.col - 2) * TILE && run.ground)
  walkTo(run, tap.col + 0.5)
  frame(run, [], ['x'])
  const seen = new Set<object>()
  let hold = 0
  let iceTicks = 0
  for (let i = 0; i < 3000 && run.mode === 'play'; i++) {
    if (run.hero.x > (pearl.col + 1) * TILE) break
    const held: ArcadeButton[] = ['right']
    const pressed: ArcadeButton[] = []
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !seen.has(foe),
    )
    if (diver) {
      seen.add(diver)
      pressed.push('a')
      hold = 14
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    const feetRow = Math.floor((run.hero.y + HERO_TALL + 2) / TILE)
    const col = Math.floor(run.hero.x / TILE)
    if (run.ground && run.solidAt(col, feetRow) === SOLID_ICE) iceTicks++
  }
  return { iceTicks }
}

// Upstream Sky sky-1 Lamplight Rapids: the predictive pilot climbs the
// cascades and crosses the sinking-pier room with live physics (current,
// sinking decks, minnows), then real raft controls ride the driftwood reach
// under the diving gulls to the top dock and the goal.
export function driveLamplightMainRoute(run: PlumberRun, limit = 36000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const raft = raftController(run)
  let rodeRaft = false
  let sankPier = false
  for (let i = 0; i < limit; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    const deck = run.riding
    if (deck?.kind === 'pier' && deck.y > deck.baseY) sankPier = true
    if (deck && deck === run.raftRide?.raft && run.raftRide.launched)
      rodeRaft = true
    if (!raft()) run.update(pilot.pilotInput())
  }
  return { rodeRaft, sankPier }
}
