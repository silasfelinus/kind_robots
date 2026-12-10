import type { DeedAction, DeedLedger } from './journeyDeeds'

// zuzu-shifting-lands t-054: what one played step of the journey reports to
// the shared quest board (utils/quests/books/shiftingLands.ts). Pure, like
// journeyDeedCodes: it compares the ledger before and after a single action
// the player took. The store calls it only from dispatch, so restoring a save,
// replaying its ledger or loading another device's copy reports nothing.
// Starting a new journey ('journey-begun') is reported by the store's fresh().

export type QuestLedger = DeedLedger & { prepared?: readonly string[] }
export type QuestMetric = { metric: string; amount: number }

const TERMINAL = ['complete', 'fallen', 'retired']

// V6 and later outcomes carry `success`; older ones only their roll.
const won = (outcome: DeedLedger['current']['outcomes'][number]): boolean =>
  'success' in outcome ? !!outcome.success : !!outcome.roll?.success
// V6 and later states keep moral marks; older journeys have none.
function mercy(ledger: DeedLedger): number {
  const current: object = ledger.current
  if (!('marks' in current)) return 0
  const marks = current.marks as { mercy?: number } | undefined
  return marks?.mercy ?? 0
}

export function journeyQuestMetrics(
  before: QuestLedger,
  after: QuestLedger,
  action: DeedAction,
): QuestMetric[] {
  const metrics: QuestMetric[] = []
  const add = (metric: string, amount: number) => {
    if (amount > 0) metrics.push({ metric, amount })
  }

  // Encounter cards turned and resolved by a choice, and the ones that went
  // the traveler's way.
  const newOutcomes = after.current.outcomes.slice(
    before.current.outcomes.length,
  )
  add('card-turned', newOutcomes.length)
  add('card-won', newOutcomes.filter(won).length)

  // Mercy marks the road wrote down on this step.
  add('mercy-shown', mercy(after) - mercy(before))

  // Paying a little strength to survey a trial before facing it.
  if (action.type === 'PREPARE')
    add(
      'route-scouted',
      (after.prepared?.length ?? 0) - (before.prepared?.length ?? 0),
    )

  // Major trials passed.
  const trialsBefore = before.trialResults?.length ?? 0
  add(
    'trial-won',
    (after.trialResults ?? [])
      .slice(trialsBefore)
      .filter((trial) => trial.roll.success).length,
  )

  // The journey reaching an end: any end, and the far side of the Verge.
  const was = before.current.journey.phase
  const now = after.current.journey.phase
  if (TERMINAL.includes(now) && !TERMINAL.includes(was)) {
    add('journey-ended', 1)
    if (now === 'complete') add('journey-finished', 1)
  }
  return metrics
}
