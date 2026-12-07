import { CAMPAIGN, TILE } from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

// Glassboat Boneyard (map node 2-3, Gen-1 stage code 2-2) ends on a moving
// raft. The generic predictive pilot cannot wait aboard a drifting deck (cold
// autopilot runs swap in fixed piers instead), so a live player route hands
// over to real raft controls at the west dock.
const def = CAMPAIGN.find((stage) => stage.code === '2-2')!
const ride = def.raftRide!

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

/**
 * Real raft controls: stay near the middle of the deck while it drifts, jump
 * once as each glass gull starts its dive so she lands on it, and walk on from
 * the far dock. Returns false while she is not yet at the raft crossing.
 */
export function raftController(run: PlumberRun) {
  const seen = new Set<object>()
  let hold = 0
  return function step(): boolean {
    const state = run.raftRide
    if (!state || run.hero.x < (ride.from - 4) * TILE) return false
    const raft = state.raft
    const mid = raft.x + raft.w / 2
    const ashore = state.launched && raft.x >= state.endX
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (ashore || run.hero.x < mid - 4) held.push('right')
    else if (run.hero.x > mid + 4 && run.riding === raft) held.push('left')
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !seen.has(foe),
    )
    if (diver && run.riding === raft && !ashore) {
      seen.add(diver)
      pressed.push('a')
      hold = 14
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    return true
  }
}

/**
 * Play the whole course from its spawn with live physics: the predictive
 * pilot supplies buttons up to the west dock, then real raft controls carry
 * her across the gull channel to the goal. No teleport, fixture or clear
 * injection; deaths respawn normally and the route resumes from there.
 */
export function driveBoneyardMainRoute(run: PlumberRun, limit = 36000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const raft = raftController(run)
  for (let i = 0; i < limit; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (!raft()) run.update(pilot.pilotInput())
  }
}
