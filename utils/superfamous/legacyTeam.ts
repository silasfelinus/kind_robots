import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  sfActivity,
  type SfActivityId,
  type SfActivityOutcome,
} from './locations'

type Resource = 'armor' | 'credits' | 'renown'
type TeamTrigger = 'ordinary' | 'clear' | 'contest'
type TeamProfile = readonly [string, SfActivityId, TeamTrigger, Resource]

// Authored team/syndicate support for the Legacy mode. No assumption about
// the final number of slots; Standard must not recruit from this role.
export const SF_LEGACY_TEAM = {
  'accident-fire': ['Firebreak crew', 'patrol', 'clear', 'armor'],
  'accident-air': ['Sky rescue formation', 'patrol', 'ordinary', 'credits'],
  'accident-earth': ['Street reinforcement', 'villain', 'clear', 'armor'],
  'accident-water': ['Flood relief flotilla', 'patrol', 'clear', 'renown'],
  'accident-discipline': [
    'Split-second coordination',
    'training',
    'contest',
    'armor',
  ],
  'accident-genius': [
    'Emergency fabrication',
    'research',
    'ordinary',
    'credits',
  ],
  'accident-birthright': ['Mantle relay', 'villain', 'ordinary', 'renown'],
  'accident-social': [
    'Neighborhood chorus',
    'networking',
    'ordinary',
    'credits',
  ],
  'mutant-fire': ['Rebirth brigade', 'villain', 'clear', 'armor'],
  'mutant-air': ['Eyes in the air', 'patrol', 'contest', 'credits'],
  'mutant-earth': ['Living barricade', 'training', 'ordinary', 'armor'],
  'mutant-water': ['Deepwater extraction', 'unknown', 'clear', 'armor'],
  'mutant-discipline': ['Synchronized blades', 'patrol', 'contest', 'renown'],
  'mutant-genius': ['Contingency network', 'research', 'contest', 'credits'],
  'mutant-birthright': ['Sanctuary guard', 'unknown', 'clear', 'renown'],
  'mutant-social': ['Trust circle', 'networking', 'contest', 'armor'],
  'tech-fire': ['Foundry relief shift', 'research', 'clear', 'armor'],
  'tech-air': ['Airspace relay', 'patrol', 'ordinary', 'armor'],
  'tech-earth': ['Walking repair shop', 'training', 'clear', 'credits'],
  'tech-water': ['Pressure hull crew', 'unknown', 'contest', 'armor'],
  'tech-discipline': ['Pit crew', 'training', 'ordinary', 'credits'],
  'tech-genius': ['Open workshop', 'research', 'ordinary', 'armor'],
  'tech-birthright': [
    'Independent contractors',
    'networking',
    'ordinary',
    'credits',
  ],
  'tech-social': ['Field correspondents', 'patrol', 'clear', 'renown'],
  'magic-fire': ['Coven of embers', 'unknown', 'ordinary', 'armor'],
  'magic-air': ['Storm shepherds', 'patrol', 'clear', 'credits'],
  'magic-earth': ['Stunt collective', 'training', 'contest', 'renown'],
  'magic-water': ['Mirror rescue', 'unknown', 'clear', 'credits'],
  'magic-discipline': ['Ward keepers', 'villain', 'contest', 'armor'],
  'magic-genius': ['Impossible seminar', 'research', 'ordinary', 'renown'],
  'magic-birthright': ['Ancestral circle', 'unknown', 'contest', 'credits'],
  'magic-social': ['Fourth-wall company', 'networking', 'contest', 'renown'],
  'alien-fire': ['Solar relief fleet', 'villain', 'clear', 'credits'],
  'alien-air': ['Embassy escort', 'networking', 'ordinary', 'armor'],
  'alien-earth': ['Crystal restoration', 'research', 'clear', 'armor'],
  'alien-water': ['Drowned-city divers', 'unknown', 'ordinary', 'credits'],
  'alien-discipline': ['Ronin company', 'patrol', 'contest', 'armor'],
  'alien-genius': ['Exchange laboratory', 'research', 'contest', 'renown'],
  'alien-birthright': ['Exile assembly', 'networking', 'clear', 'credits'],
  'alien-social': ['Many hands network', 'networking', 'ordinary', 'renown'],
  'psychic-fire': ['Nightmare response', 'villain', 'contest', 'credits'],
  'psychic-air': ['Gravity rescue', 'training', 'clear', 'armor'],
  'psychic-earth': ['Memory archivists', 'research', 'ordinary', 'credits'],
  'psychic-water': ['Safe harbor circle', 'last-call', 'ordinary', 'armor'],
  'psychic-discipline': [
    'Quiet strategy room',
    'training',
    'ordinary',
    'renown',
  ],
  'psychic-genius': ['Shared mind laboratory', 'research', 'contest', 'armor'],
  'psychic-birthright': ['Tomorrow watch', 'unknown', 'clear', 'renown'],
  'psychic-social': ['Confidence keepers', 'last-call', 'contest', 'credits'],
} as const satisfies Record<SignaturePowerId, TeamProfile>

const RESOURCE_NAME: Record<Resource, string> = {
  armor: 'Plot Armor',
  credits: 'Credits',
  renown: 'Renown',
}

export function sfLegacyTeamText(npc: SignaturePowerId, level: 1 | 2 | 3) {
  const [title, lane, trigger, resource] = SF_LEGACY_TEAM[npc]
  const condition = {
    ordinary: 'earn the ordinary reward',
    clear: 'actually clear threat tokens',
    contest: 'win a contested activity',
  }[trigger]
  return `${title}: once per round, after you ${condition} at ${sfActivity(lane).title}, gain ${level} ${RESOURCE_NAME[resource]}.`
}

export type SfLegacyTeamMember = { npc: SignaturePowerId; points: number }
export type SfLegacyTeamUsage = Partial<Record<SignaturePowerId, number>>

// Host supplies the current seat's reserved members and authoritative
// round outcomes. This helper returns a reward only once per member/round;
// the Legacy host owns roster exclusivity and applying the returned reward.
export function sfClaimLegacyTeamReward(
  roster: readonly SfLegacyTeamMember[],
  used: SfLegacyTeamUsage,
  npc: SignaturePowerId,
  round: number,
  seat: number,
  outcomes: readonly SfActivityOutcome[],
): { resource: Resource; amount: number } | null {
  const member = roster.find((entry) => entry.npc === npc)
  if (
    !member ||
    roster.filter((entry) => entry.npc === npc).length !== 1 ||
    !Number.isSafeInteger(round) ||
    round < 1 ||
    !Number.isSafeInteger(seat) ||
    seat < 0 ||
    !Number.isSafeInteger(member.points) ||
    member.points < 0 ||
    member.points > 6 ||
    (used[npc] ?? 0) >= round
  )
    return null
  const [, lane, trigger, resource] = SF_LEGACY_TEAM[npc]
  const outcome = outcomes.find((entry) => entry.id === lane)
  if (!outcome) return null
  const grant = outcome.grants.find((entry) => entry.seat === seat)
  const eligible =
    trigger === 'ordinary'
      ? grant?.ordinary
      : trigger === 'clear'
        ? (grant?.cleared ?? 0) > 0
        : outcome.contested && outcome.winners.includes(seat)
  if (!eligible) return null
  used[npc] = round
  return {
    resource,
    amount: member.points >= 6 ? 3 : member.points >= 3 ? 2 : 1,
  }
}
