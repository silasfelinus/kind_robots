import { travelParty, type RunState } from './engine'

/** Called only from accepted gameplay transitions, not save loading or undo. */
export function ecotoneQuestProgress(before: RunState | null, after: RunState) {
  if (!before || before === after || before.seed !== after.seed) return null
  const metrics: string[] = []
  if (before.event === null && after.event) metrics.push('route-chosen')
  if (!before.pending && after.pending && before.phase === 'beat')
    metrics.push('choice-made')
  if (before.phase === 'fork' && after.phase === 'beat')
    metrics.push('detour-taken')
  if (travelParty(after).some((id) => !travelParty(before).includes(id)))
    metrics.push('guide-joined')
  if (before.phase !== 'end' && after.phase === 'end' && after.ending)
    metrics.push('weekend-finished')
  if (!metrics.length) return null

  const step =
    after.phase === 'end'
      ? 'finish'
      : before.phase + ':' + before.step + ':' + before.log.length
  return { receipt: 'ecotone:' + before.seed + ':' + step, metrics }
}
