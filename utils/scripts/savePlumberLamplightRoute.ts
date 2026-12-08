import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type InputFrame } from '../arcade/types'
import { raftController } from './savePlumberBoneyardRoute'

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
