import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_OCCUPIED_AT,
  sfActivity,
  type SfActivityId,
  type SfActivityOutcome,
} from './locations'

type SfTwistTrigger =
  | 'neglected'
  | 'occupied'
  | 'denied'
  | 'unresolved'
  | 'contested'
  | 'distracted'
type SfTwistTarget = SfActivityId | 'city'
type SfTwist = readonly [string, SfTwistTarget, SfTwistTrigger]

export const SF_BOSS_TWISTS = {
  'accident-fire': ['Flashover', 'patrol', 'neglected'],
  'accident-air': ['Jet Wash', 'networking', 'neglected'],
  'accident-earth': ['Foundation', 'training', 'neglected'],
  'accident-water': ['Floodgate', 'unknown', 'neglected'],
  'accident-discipline': ['Time Out', 'villain', 'neglected'],
  'accident-genius': ['Science Fair Disaster', 'research', 'neglected'],
  'accident-birthright': ['Cape Takes Over', 'last-call', 'neglected'],
  'accident-social': ['Standing Ovation', 'city', 'neglected'],
  'mutant-fire': ['Second Life', 'patrol', 'occupied'],
  'mutant-air': ['A Thousand Wings', 'networking', 'occupied'],
  'mutant-earth': ['Continental Drift', 'training', 'occupied'],
  'mutant-water': ['Abyssal Form', 'unknown', 'occupied'],
  'mutant-discipline': ['Perfect Choreography', 'villain', 'occupied'],
  'mutant-genius': ['Calculated Risk', 'research', 'occupied'],
  'mutant-birthright': ['Judgment', 'last-call', 'occupied'],
  'mutant-social': ['Perfect Stranger', 'city', 'occupied'],
  'tech-fire': ['Foundry', 'patrol', 'denied'],
  'tech-air': ['Air Traffic Control', 'networking', 'denied'],
  'tech-earth': ['Urban Renewal', 'training', 'denied'],
  'tech-water': ['Pressure Lock', 'unknown', 'denied'],
  'tech-discipline': ['Finish Line', 'villain', 'denied'],
  'tech-genius': ['Mad Science', 'research', 'denied'],
  'tech-birthright': ['Corporate Takeover', 'last-call', 'denied'],
  'tech-social': ['Breaking News', 'city', 'denied'],
  'magic-fire': ['Wildfire Covenant', 'patrol', 'unresolved'],
  'magic-air': ['Stormfront', 'networking', 'unresolved'],
  'magic-earth': ["Grandmother's House", 'training', 'unresolved'],
  'magic-water': ['Mirror World', 'unknown', 'unresolved'],
  'magic-discipline': ['Sacred Geometry', 'villain', 'unresolved'],
  'magic-genius': ['Proof by Contradiction', 'research', 'unresolved'],
  'magic-birthright': ['Blood Legacy', 'last-call', 'unresolved'],
  'magic-social': ['Reality Manipulation', 'city', 'unresolved'],
  'alien-fire': ['Supernova', 'patrol', 'contested'],
  'alien-air': ['Weather Body', 'networking', 'contested'],
  'alien-earth': ['Crystal City', 'training', 'contested'],
  'alien-water': ['Leviathan', 'unknown', 'contested'],
  'alien-discipline': ['Oathbreaker', 'villain', 'contested'],
  'alien-genius': ['Impossible Machine', 'research', 'contested'],
  'alien-birthright': ['Royal Decree', 'last-call', 'contested'],
  'alien-social': ['Collective', 'city', 'contested'],
  'psychic-fire': ['Mind Inferno', 'patrol', 'distracted'],
  'psychic-air': ['Zero Gravity', 'networking', 'distracted'],
  'psychic-earth': ['City Remembers', 'training', 'distracted'],
  'psychic-water': ['Undertow of Feeling', 'unknown', 'distracted'],
  'psychic-discipline': ['Checkmate', 'villain', 'distracted'],
  'psychic-genius': ['Mind Palace', 'research', 'distracted'],
  'psychic-birthright': ['Fateweaver', 'last-call', 'distracted'],
  'psychic-social': ['Mind Control', 'city', 'distracted'],
} satisfies Record<SignaturePowerId, SfTwist>

const TRIGGERS: Record<
  SfTwistTrigger,
  { text: string; matches: (outcome: SfActivityOutcome) => boolean }
> = {
  neglected: {
    text: 'goes unvisited',
    matches: (outcome) => !outcome.visited,
  },
  occupied: {
    text: 'remains occupied or destroyed',
    matches: (outcome) => outcome.threat.count >= SF_OCCUPIED_AT,
  },
  denied: {
    text: 'is visited but grants no ordinary reward',
    matches: (outcome) =>
      outcome.visited && !outcome.grants.some((grant) => grant.ordinary),
  },
  unresolved: {
    text: 'ends threatened without any threat clearance',
    matches: (outcome) =>
      outcome.threat.count > 0 &&
      !outcome.grants.some((grant) => grant.cleared > 0),
  },
  contested: {
    text: 'is contested',
    matches: (outcome) => outcome.contested,
  },
  distracted: {
    text: 'grants an ordinary reward without clearing any threat',
    matches: (outcome) =>
      outcome.grants.some((grant) => grant.ordinary) &&
      !outcome.grants.some((grant) => grant.cleared > 0),
  },
}

export function sfBossTwist(identity: SignaturePowerId) {
  const [name, target, trigger] = SF_BOSS_TWISTS[identity]
  const condition = TRIGGERS[trigger].text
  const subject =
    target === 'city'
      ? 'at least three locations each satisfy this condition: a location'
      : sfActivity(target).title
  return {
    name,
    target,
    trigger,
    plan: `${name}: add 1 extra Doom pressure when ${subject} ${condition}.`,
  }
}

export function sfBossTwistPressure(
  identity: SignaturePowerId,
  outcomes: readonly SfActivityOutcome[],
): number {
  const [, target, trigger] = SF_BOSS_TWISTS[identity]
  const matches = outcomes.filter(
    (outcome) =>
      (target === 'city' || outcome.id === target) &&
      TRIGGERS[trigger].matches(outcome),
  ).length
  return matches >= (target === 'city' ? 3 : 1) ? 1 : 0
}
