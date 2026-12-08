import type { SfSchemeId } from './deck'
import {
  SF_ACTIVITY_BOARD,
  sfActivity,
  type SfActivityId,
  type SfActivityOutcome,
  type SfThreatBoard,
} from './locations'

type Stage = 0 | 1 | 2
type Incident = { title: string; target: SfActivityId; text: string }
const INCIDENTS: Record<SfSchemeId, readonly [Incident, Incident, Incident]> = {
  outbreak: [
    {
      title: 'Unnatural Fever',
      target: 'unknown',
      text: 'An impossible illness spreads through the district.',
    },
    {
      title: 'The Walking Buildings',
      target: 'patrol',
      text: 'Entire streets begin moving of their own accord.',
    },
    {
      title: 'The City Wakes',
      target: 'unknown',
      text: 'A vast intelligence awakens beneath the pavement.',
    },
  ],
  occupation: [
    {
      title: 'Unauthorized Upgrade',
      target: 'research',
      text: 'A device begins rewriting municipal machinery.',
    },
    {
      title: 'Automated Curfew',
      target: 'networking',
      text: 'An autonomous patrol takes control of public space.',
    },
    {
      title: 'The Perfect Machine',
      target: 'research',
      text: 'The city grid is being commandeered as a single engine.',
    },
  ],
  spectacle: [
    {
      title: 'Exclusive Footage',
      target: 'networking',
      text: 'A manufactured crisis draws the cameras.',
    },
    {
      title: 'Prime-Time Panic',
      target: 'patrol',
      text: 'A live broadcast turns a district into a stage.',
    },
    {
      title: 'The Last Broadcast',
      target: 'networking',
      text: 'Every screen carries the villain’s ultimatum.',
    },
  ],
  manipulation: [
    {
      title: 'Borrowed Thoughts',
      target: 'last-call',
      text: 'Regulars remember conversations that never happened.',
    },
    {
      title: 'False Friends',
      target: 'networking',
      text: 'Conflicting memories turn allies against one another.',
    },
    {
      title: 'The Shared Nightmare',
      target: 'unknown',
      text: 'A single hostile dream reaches the waking city.',
    },
  ],
  chaos: [
    {
      title: 'The First Domino',
      target: 'patrol',
      text: 'A small disruption threatens to become a chain reaction.',
    },
    {
      title: 'Gravity Takes a Holiday',
      target: 'training',
      text: 'A bizarre physical anomaly upends daily life.',
    },
    {
      title: 'Everything at Once',
      target: 'patrol',
      text: 'The villain brings several disasters to a simultaneous climax.',
    },
  ],
  conspiracy: [
    {
      title: 'Missing Minutes',
      target: 'last-call',
      text: 'Evidence of a clandestine meeting has vanished.',
    },
    {
      title: 'The Bought Council',
      target: 'networking',
      text: 'An invisible hand steers the city’s institutions.',
    },
    {
      title: 'The Silent Coup',
      target: 'villain',
      text: 'The conspiracy moves openly to claim the city.',
    },
  ],
}

export interface SfDoomEvent {
  round: number
  stage: Stage
  title: string
  lane: SfActivityId
  text: string
  relief: 1 | 2
  failurePressure: 0 | 1
}

export interface SfDoomReceipt {
  event: SfDoomEvent
  cleared: boolean
  pressureDelta: number
}

export function sfDoomEvent(
  scheme: SfSchemeId,
  pressure: number,
  round: number,
  threats: Readonly<SfThreatBoard>,
): SfDoomEvent | null {
  const stage: Stage = pressure >= 6 ? 2 : pressure >= 3 ? 1 : 0
  const incident = INCIDENTS[scheme][stage]
  // Never target an inaccessible or threat-free location. A public incident
  // relocates to the recovery lane or another threatened, accessible lane.
  const eligible = (id: SfActivityId) =>
    !threats[id].destroyed && threats[id].count > 0
  const lane = [
    incident.target,
    'villain' as const,
    ...SF_ACTIVITY_BOARD.map(({ id }) => id),
  ].find(eligible)
  if (!lane) return null
  const relief = stage === 2 ? 2 : 1
  const failurePressure = stage === 0 ? 0 : 1
  const penalty = failurePressure
    ? ' If nobody clears any threat anywhere, add 1 Doom.'
    : ''
  return {
    round,
    stage,
    title: incident.title,
    lane,
    relief,
    failurePressure,
    text: `${incident.text} Clear a threat at ${sfActivity(lane).title} to reduce Doom by ${relief}.${penalty}`,
  }
}

export function sfResolveDoomEvent(
  event: SfDoomEvent,
  outcomes: readonly SfActivityOutcome[],
): SfDoomReceipt {
  const cleared = outcomes.some(
    (outcome) =>
      outcome.id === event.lane &&
      outcome.grants.some((grant) => grant.cleared > 0),
  )
  const anyClear = outcomes.some((outcome) =>
    outcome.grants.some((grant) => grant.cleared > 0),
  )
  return {
    event: { ...event },
    cleared,
    pressureDelta: cleared
      ? -event.relief
      : anyClear
        ? 0
        : event.failurePressure,
  }
}
