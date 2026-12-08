import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  sfDraftRoleLevel,
  sfDraftTokens,
  type SfDraftMatch,
} from './draftMatch'
import {
  SF_DRAFT_ROLES,
  sfDraftRoleLabel,
  sfDraftRomanticPair,
  type SfDraftRole,
} from './draftCast'
import { sfActivity, type SfActivityId } from './locations'
import { sfNpc } from './deck'

type Trigger =
  | 'armor-loss'
  | 'loss'
  | 'contest-win'
  | 'ordinary'
  | 'cleared'
  | 'two-wins'
  | 'unused'
  | 'uncontested'
  | 'armor-win'
  | 'two-ordinary'
  | 'mixed-wins'
  | 'three-wins'
type Resource = 'armor' | 'credits' | 'renown'
type Support = {
  title: string
  trigger: Trigger
  lane: SfActivityId | 'any'
  gain: Resource
}
interface Profile {
  npc: SignaturePowerId
  sidekick: Support
  love: Support
  nemesis: { title: string; lane: SfActivityId }
}
export const SF_RELATIONSHIPS: readonly Profile[] = [
  {
    npc: 'magic-earth',
    sidekick: {
      title: 'Reckless rescue',
      trigger: 'armor-loss',
      lane: 'any',
      gain: 'armor',
    },
    love: {
      title: 'Quiet courage',
      trigger: 'ordinary',
      lane: 'training',
      gain: 'credits',
    },
    nemesis: {
      title: 'The impossible stunt',
      lane: 'training',
    },
  },
  {
    npc: 'alien-discipline',
    sidekick: {
      title: 'Blade at your back',
      trigger: 'contest-win',
      lane: 'patrol',
      gain: 'armor',
    },
    love: {
      title: 'A place to belong',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'renown',
    },
    nemesis: {
      title: 'The oath challenged',
      lane: 'patrol',
    },
  },
  {
    npc: 'alien-social',
    sidekick: {
      title: 'Many hands',
      trigger: 'two-wins',
      lane: 'any',
      gain: 'credits',
    },
    love: {
      title: 'Room for everyone',
      trigger: 'ordinary',
      lane: 'networking',
      gain: 'armor',
    },
    nemesis: {
      title: 'The assembly divides',
      lane: 'networking',
    },
  },
  {
    npc: 'accident-fire',
    sidekick: {
      title: 'Emergency heat',
      trigger: 'cleared',
      lane: 'any',
      gain: 'armor',
    },
    love: {
      title: 'A warm refuge',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'credits',
    },
    nemesis: {
      title: 'Flashpoint',
      lane: 'villain',
    },
  },
  {
    npc: 'mutant-earth',
    sidekick: {
      title: 'Hold the line',
      trigger: 'contest-win',
      lane: 'villain',
      gain: 'armor',
    },
    love: {
      title: 'Solid ground',
      trigger: 'loss',
      lane: 'any',
      gain: 'credits',
    },
    nemesis: {
      title: 'Fault zone',
      lane: 'villain',
    },
  },
  {
    npc: 'tech-genius',
    sidekick: {
      title: 'Field repairs',
      trigger: 'ordinary',
      lane: 'research',
      gain: 'armor',
    },
    love: {
      title: 'Shared experiment',
      trigger: 'ordinary',
      lane: 'training',
      gain: 'credits',
    },
    nemesis: {
      title: 'Lab accident',
      lane: 'research',
    },
  },
  {
    npc: 'magic-social',
    sidekick: {
      title: 'Stage partner',
      trigger: 'contest-win',
      lane: 'networking',
      gain: 'renown',
    },
    love: {
      title: 'Unmasked',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'armor',
    },
    nemesis: {
      title: 'The fourth wall cracks',
      lane: 'unknown',
    },
  },
  {
    npc: 'psychic-genius',
    sidekick: {
      title: 'Second opinion',
      trigger: 'loss',
      lane: 'research',
      gain: 'credits',
    },
    love: {
      title: 'Shared memory',
      trigger: 'two-wins',
      lane: 'any',
      gain: 'armor',
    },
    nemesis: {
      title: 'Memory duel',
      lane: 'research',
    },
  },
  {
    npc: 'alien-fire',
    sidekick: {
      title: 'Stored sunlight',
      trigger: 'unused',
      lane: 'any',
      gain: 'armor',
    },
    love: {
      title: 'Home among stars',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'credits',
    },
    nemesis: {
      title: 'Solar flare',
      lane: 'unknown',
    },
  },
  {
    npc: 'mutant-water',
    sidekick: {
      title: 'Deep rescue',
      trigger: 'cleared',
      lane: 'patrol',
      gain: 'armor',
    },
    love: {
      title: 'Still waters',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'armor',
    },
    nemesis: {
      title: 'Pressure breach',
      lane: 'patrol',
    },
  },
  {
    npc: 'tech-air',
    sidekick: {
      title: 'Air cover',
      trigger: 'uncontested',
      lane: 'patrol',
      gain: 'credits',
    },
    love: {
      title: 'Safe landing',
      trigger: 'armor-loss',
      lane: 'any',
      gain: 'armor',
    },
    nemesis: {
      title: 'Airspace emergency',
      lane: 'training',
    },
  },
  {
    npc: 'psychic-discipline',
    sidekick: {
      title: 'A measured response',
      trigger: 'loss',
      lane: 'training',
      gain: 'armor',
    },
    love: {
      title: 'Shared study',
      trigger: 'ordinary',
      lane: 'training',
      gain: 'renown',
    },
    nemesis: {
      title: 'The library closes',
      lane: 'last-call',
    },
  },
  {
    npc: 'accident-air',
    sidekick: {
      title: 'Formation flight',
      trigger: 'uncontested',
      lane: 'patrol',
      gain: 'armor',
    },
    love: {
      title: 'A softer landing',
      trigger: 'armor-loss',
      lane: 'patrol',
      gain: 'credits',
    },
    nemesis: {
      title: 'The falling sky',
      lane: 'patrol',
    },
  },
  {
    npc: 'accident-earth',
    sidekick: {
      title: 'Tunnel brace',
      trigger: 'cleared',
      lane: 'research',
      gain: 'armor',
    },
    love: {
      title: 'Someone to lean on',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'renown',
    },
    nemesis: {
      title: 'The city subsides',
      lane: 'research',
    },
  },
  {
    npc: 'accident-water',
    sidekick: {
      title: "Lifeguard's watch",
      trigger: 'cleared',
      lane: 'patrol',
      gain: 'credits',
    },
    love: {
      title: 'Below the surface',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'armor',
    },
    nemesis: {
      title: 'The reservoir rises',
      lane: 'patrol',
    },
  },
  {
    npc: 'accident-discipline',
    sidekick: {
      title: 'A second to spare',
      trigger: 'armor-win',
      lane: 'training',
      gain: 'armor',
    },
    love: {
      title: 'Time together',
      trigger: 'unused',
      lane: 'any',
      gain: 'renown',
    },
    nemesis: {
      title: 'The missing minute',
      lane: 'training',
    },
  },
  {
    npc: 'accident-genius',
    sidekick: {
      title: 'Useful catastrophe',
      trigger: 'loss',
      lane: 'research',
      gain: 'armor',
    },
    love: {
      title: 'Lab partners',
      trigger: 'two-ordinary',
      lane: 'any',
      gain: 'credits',
    },
    nemesis: {
      title: 'The runaway reaction',
      lane: 'research',
    },
  },
  {
    npc: 'accident-birthright',
    sidekick: {
      title: 'Pass the mantle',
      trigger: 'cleared',
      lane: 'villain',
      gain: 'credits',
    },
    love: {
      title: 'Out of the shadow',
      trigger: 'ordinary',
      lane: 'networking',
      gain: 'renown',
    },
    nemesis: {
      title: 'The family name',
      lane: 'villain',
    },
  },
  {
    npc: 'accident-social',
    sidekick: {
      title: 'Harmonize',
      trigger: 'two-ordinary',
      lane: 'any',
      gain: 'renown',
    },
    love: {
      title: 'Quiet duet',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'armor',
    },
    nemesis: {
      title: 'The broadcast takeover',
      lane: 'networking',
    },
  },
  {
    npc: 'mutant-fire',
    sidekick: {
      title: 'Ember guard',
      trigger: 'armor-loss',
      lane: 'villain',
      gain: 'armor',
    },
    love: {
      title: 'Remember us',
      trigger: 'loss',
      lane: 'patrol',
      gain: 'renown',
    },
    nemesis: {
      title: 'The ash eclipse',
      lane: 'villain',
    },
  },
  {
    npc: 'mutant-air',
    sidekick: {
      title: 'Eyes overhead',
      trigger: 'uncontested',
      lane: 'unknown',
      gain: 'credits',
    },
    love: {
      title: 'A nest of our own',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'credits',
    },
    nemesis: {
      title: 'The migration',
      lane: 'patrol',
    },
  },
  {
    npc: 'mutant-discipline',
    sidekick: {
      title: 'Four-handed assist',
      trigger: 'armor-win',
      lane: 'patrol',
      gain: 'armor',
    },
    love: {
      title: 'Shared tempo',
      trigger: 'mixed-wins',
      lane: 'any',
      gain: 'credits',
    },
    nemesis: {
      title: 'The dance of blades',
      lane: 'training',
    },
  },
  {
    npc: 'mutant-genius',
    sidekick: {
      title: 'Contingency plan',
      trigger: 'loss',
      lane: 'unknown',
      gain: 'credits',
    },
    love: {
      title: 'Let me surprise you',
      trigger: 'two-wins',
      lane: 'any',
      gain: 'renown',
    },
    nemesis: {
      title: 'The prediction fails',
      lane: 'research',
    },
  },
  {
    npc: 'mutant-birthright',
    sidekick: {
      title: 'Shelter under wings',
      trigger: 'cleared',
      lane: 'any',
      gain: 'armor',
    },
    love: {
      title: 'Unconditional refuge',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'renown',
    },
    nemesis: {
      title: "The guardian's judgment",
      lane: 'villain',
    },
  },
  {
    npc: 'mutant-social',
    sidekick: {
      title: 'Earned trust',
      trigger: 'ordinary',
      lane: 'networking',
      gain: 'credits',
    },
    love: {
      title: 'No influence needed',
      trigger: 'loss',
      lane: 'networking',
      gain: 'armor',
    },
    nemesis: {
      title: 'The trust crisis',
      lane: 'networking',
    },
  },
  {
    npc: 'tech-fire',
    sidekick: {
      title: 'Cut an exit',
      trigger: 'cleared',
      lane: 'training',
      gain: 'armor',
    },
    love: {
      title: 'Make a home',
      trigger: 'ordinary',
      lane: 'research',
      gain: 'credits',
    },
    nemesis: {
      title: 'The foundry lockdown',
      lane: 'research',
    },
  },
  {
    npc: 'tech-earth',
    sidekick: {
      title: 'Second pilot',
      trigger: 'armor-win',
      lane: 'villain',
      gain: 'credits',
    },
    love: {
      title: 'Building something lasting',
      trigger: 'ordinary',
      lane: 'training',
      gain: 'armor',
    },
    nemesis: {
      title: 'The walking demolition',
      lane: 'training',
    },
  },
  {
    npc: 'tech-water',
    sidekick: {
      title: 'Buddy line',
      trigger: 'armor-loss',
      lane: 'unknown',
      gain: 'armor',
    },
    love: {
      title: 'The safe harbor',
      trigger: 'ordinary',
      lane: 'patrol',
      gain: 'credits',
    },
    nemesis: {
      title: 'The undertow',
      lane: 'patrol',
    },
  },
  {
    npc: 'tech-discipline',
    sidekick: {
      title: "Coach's eye",
      trigger: 'ordinary',
      lane: 'training',
      gain: 'credits',
    },
    love: {
      title: 'Recovery day',
      trigger: 'unused',
      lane: 'any',
      gain: 'armor',
    },
    nemesis: {
      title: 'The final hurdle',
      lane: 'training',
    },
  },
  {
    npc: 'tech-birthright',
    sidekick: {
      title: 'Loaner suit',
      trigger: 'ordinary',
      lane: 'research',
      gain: 'armor',
    },
    love: {
      title: 'Beyond the inheritance',
      trigger: 'loss',
      lane: 'networking',
      gain: 'credits',
    },
    nemesis: {
      title: 'Hostile takeover',
      lane: 'networking',
    },
  },
  {
    npc: 'tech-social',
    sidekick: {
      title: 'Document the rescue',
      trigger: 'cleared',
      lane: 'patrol',
      gain: 'renown',
    },
    love: {
      title: 'Off the record',
      trigger: 'uncontested',
      lane: 'last-call',
      gain: 'armor',
    },
    nemesis: {
      title: 'The viral reckoning',
      lane: 'networking',
    },
  },
  {
    npc: 'magic-fire',
    sidekick: {
      title: "Familiar's favor",
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'armor',
    },
    love: {
      title: 'Shared hearth',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'credits',
    },
    nemesis: {
      title: 'The spirit collects',
      lane: 'unknown',
    },
  },
  {
    npc: 'magic-air',
    sidekick: {
      title: 'Weather chorus',
      trigger: 'two-wins',
      lane: 'any',
      gain: 'credits',
    },
    love: {
      title: 'Shelter from the storm',
      trigger: 'armor-loss',
      lane: 'patrol',
      gain: 'armor',
    },
    nemesis: {
      title: "The storm's eye",
      lane: 'patrol',
    },
  },
  {
    npc: 'magic-water',
    sidekick: {
      title: 'Reflect the danger',
      trigger: 'loss',
      lane: 'unknown',
      gain: 'armor',
    },
    love: {
      title: 'A future together',
      trigger: 'two-ordinary',
      lane: 'any',
      gain: 'renown',
    },
    nemesis: {
      title: 'The mirror flood',
      lane: 'unknown',
    },
  },
  {
    npc: 'magic-discipline',
    sidekick: {
      title: 'Open the gate',
      trigger: 'cleared',
      lane: 'villain',
      gain: 'armor',
    },
    love: {
      title: 'A pupil teaches',
      trigger: 'armor-win',
      lane: 'training',
      gain: 'credits',
    },
    nemesis: {
      title: 'The order returns',
      lane: 'training',
    },
  },
  {
    npc: 'magic-genius',
    sidekick: {
      title: 'Check the proof',
      trigger: 'loss',
      lane: 'research',
      gain: 'credits',
    },
    love: {
      title: 'Beautiful contradiction',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'credits',
    },
    nemesis: {
      title: 'The impossible theorem',
      lane: 'research',
    },
  },
  {
    npc: 'magic-birthright',
    sidekick: {
      title: 'Protective ward',
      trigger: 'cleared',
      lane: 'unknown',
      gain: 'armor',
    },
    love: {
      title: 'A tradition of our own',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'renown',
    },
    nemesis: {
      title: 'The ancestral debt',
      lane: 'unknown',
    },
  },
  {
    npc: 'alien-air',
    sidekick: {
      title: 'Diplomatic cover',
      trigger: 'uncontested',
      lane: 'networking',
      gain: 'armor',
    },
    love: {
      title: 'Solid ground together',
      trigger: 'ordinary',
      lane: 'training',
      gain: 'credits',
    },
    nemesis: {
      title: 'Treaty suspended',
      lane: 'networking',
    },
  },
  {
    npc: 'alien-earth',
    sidekick: {
      title: 'Crystal buttress',
      trigger: 'armor-win',
      lane: 'villain',
      gain: 'armor',
    },
    love: {
      title: 'Ancient patience',
      trigger: 'unused',
      lane: 'any',
      gain: 'credits',
    },
    nemesis: {
      title: 'The museum awakens',
      lane: 'unknown',
    },
  },
  {
    npc: 'alien-water',
    sidekick: {
      title: 'Voices below',
      trigger: 'ordinary',
      lane: 'patrol',
      gain: 'armor',
    },
    love: {
      title: 'A remembered tide',
      trigger: 'cleared',
      lane: 'unknown',
      gain: 'renown',
    },
    nemesis: {
      title: 'The drowned city',
      lane: 'unknown',
    },
  },
  {
    npc: 'alien-genius',
    sidekick: {
      title: 'Share the tools',
      trigger: 'ordinary',
      lane: 'research',
      gain: 'credits',
    },
    love: {
      title: 'Teach each other',
      trigger: 'two-ordinary',
      lane: 'any',
      gain: 'armor',
    },
    nemesis: {
      title: 'The forbidden invention',
      lane: 'research',
    },
  },
  {
    npc: 'alien-birthright',
    sidekick: {
      title: 'Rally the exiles',
      trigger: 'contest-win',
      lane: 'networking',
      gain: 'credits',
    },
    love: {
      title: 'A home without a throne',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'armor',
    },
    nemesis: {
      title: 'The disputed crown',
      lane: 'networking',
    },
  },
  {
    npc: 'psychic-fire',
    sidekick: {
      title: 'Mental firebreak',
      trigger: 'armor-loss',
      lane: 'any',
      gain: 'armor',
    },
    love: {
      title: 'Rest without fear',
      trigger: 'unused',
      lane: 'any',
      gain: 'credits',
    },
    nemesis: {
      title: 'The waking nightmare',
      lane: 'villain',
    },
  },
  {
    npc: 'psychic-air',
    sidekick: {
      title: 'Lift together',
      trigger: 'uncontested',
      lane: 'training',
      gain: 'armor',
    },
    love: {
      title: 'No weight between us',
      trigger: 'mixed-wins',
      lane: 'any',
      gain: 'armor',
    },
    nemesis: {
      title: 'Gravity reversed',
      lane: 'patrol',
    },
  },
  {
    npc: 'psychic-earth',
    sidekick: {
      title: 'Read the cornerstone',
      trigger: 'cleared',
      lane: 'research',
      gain: 'renown',
    },
    love: {
      title: 'Stories held gently',
      trigger: 'ordinary',
      lane: 'unknown',
      gain: 'armor',
    },
    nemesis: {
      title: 'The buried secret',
      lane: 'research',
    },
  },
  {
    npc: 'psychic-water',
    sidekick: {
      title: 'Steady the tide',
      trigger: 'loss',
      lane: 'networking',
      gain: 'armor',
    },
    love: {
      title: 'An evening of calm',
      trigger: 'ordinary',
      lane: 'last-call',
      gain: 'credits',
    },
    nemesis: {
      title: 'The emotional flood',
      lane: 'last-call',
    },
  },
  {
    npc: 'psychic-birthright',
    sidekick: {
      title: 'Warning ahead',
      trigger: 'loss',
      lane: 'villain',
      gain: 'armor',
    },
    love: {
      title: 'Unwritten tomorrow',
      trigger: 'three-wins',
      lane: 'any',
      gain: 'renown',
    },
    nemesis: {
      title: 'The prophecy comes due',
      lane: 'unknown',
    },
  },
  {
    npc: 'psychic-social',
    sidekick: {
      title: 'Keep the confidence',
      trigger: 'ordinary',
      lane: 'networking',
      gain: 'armor',
    },
    love: {
      title: 'Without the headlines',
      trigger: 'uncontested',
      lane: 'last-call',
      gain: 'renown',
    },
    nemesis: {
      title: 'The secret goes public',
      lane: 'networking',
    },
  },
]
export type SfRelationshipCommand =
  { type: 'relationship'; role: SfDraftRole } | { type: 'relationship-pass' }
type ActiveRole = { npc: SignaturePowerId; level: 1 | 2 | 3 }
type ActiveRow = Partial<Record<SfDraftRole, ActiveRole>>
type Challenge = {
  owner: number
  npc: SignaturePowerId
  title: string
  lane: SfActivityId
  level: number
  round: number
  finale?: true
}
export interface SfRelationshipState {
  finalShowdown?: true
  active: ActiveRow[]
  used: Partial<Record<SfDraftRole, number>>[]
  passed: number[]
  challenges: Challenge[]
  receipts: { npc: SignaturePowerId; seat: number; renown: number }[]
}
export function sfNewRelationships(
  seats: number,
  finalShowdown = false,
): SfRelationshipState {
  return {
    ...(finalShowdown ? { finalShowdown: true as const } : {}),
    active: Array.from({ length: seats }, () => ({})),
    used: Array.from({ length: seats }, () => ({})),
    passed: Array.from({ length: seats }, () => 0),
    challenges: [],
    receipts: [],
  }
}
function profile(id: SignaturePowerId) {
  return SF_RELATIONSHIPS.find((entry) => entry.npc === id)
}
function condition(effect: Support) {
  const lane =
    effect.lane === 'any' ? 'any location' : sfActivity(effect.lane).title
  switch (effect.trigger) {
    case 'armor-loss':
      return 'lose a contested Armor-backed bid at ' + lane
    case 'loss':
      return 'lose a contested bid at ' + lane
    case 'contest-win':
      return 'win a contested bid at ' + lane
    case 'ordinary':
      return 'earn the ordinary reward at ' + lane
    case 'cleared':
      return 'clear a threat at ' + lane
    case 'two-wins':
      return 'win two distinct locations'
    case 'unused':
      return 'leave an Action Token unspent'
    case 'uncontested':
      return 'win an uncontested bid at ' + lane
    case 'armor-win':
      return 'win a contested Armor-backed bid at ' + lane
    case 'two-ordinary':
      return 'earn ordinary rewards at two distinct locations'
    case 'mixed-wins':
      return 'win Night Patrol and another location'
    case 'three-wins':
      return 'win three distinct locations'
  }
}
export function sfRelationshipText(
  npc: SignaturePowerId,
  role: SfDraftRole,
  level: 1 | 2 | 3,
  finalShowdown = false,
) {
  const def = profile(npc)
  if (!def) return null
  if (role === 'nemesis')
    return (
      def.nemesis.title +
      ': once per game, announce a challenge for the next round at ' +
      sfActivity(def.nemesis.lane).title +
      '. Every winner there gains ' +
      level +
      ' Renown (including rivals).' +
      (finalShowdown
        ? ' Save this single use until round seven to announce a final showdown: only contested winners receive the bounty, plus one extra Renown.'
        : ' In round eight, every winner gains one extra Renown.')
    )
  const effect = def[role]
  const resource = {
    armor: 'Plot Armor',
    credits: 'Credits',
    renown: 'Renown',
  }[effect.gain]
  return (
    effect.title +
    ': once per round, after rewards, if you ' +
    condition(effect) +
    ', gain ' +
    level +
    ' ' +
    resource +
    '.'
  )
}
function eligible(match: SfDraftMatch, seat: number, effect: Support) {
  const bids = match.bids[seat] ?? []
  const outcomes = match.outcomes.filter(
    (lane) => effect.lane === 'any' || lane.id === effect.lane,
  )
  const won = (lane: (typeof outcomes)[number]) => lane.winners.includes(seat)
  const entered = (lane: (typeof outcomes)[number]) =>
    bids.some((bid) => bid.id === lane.id)
  switch (effect.trigger) {
    case 'armor-loss':
      return outcomes.some(
        (lane) =>
          lane.contested &&
          !won(lane) &&
          bids.some((bid) => bid.id === lane.id && bid.armor > 0),
      )
    case 'loss':
      return outcomes.some(
        (lane) => lane.contested && entered(lane) && !won(lane),
      )
    case 'contest-win':
      return outcomes.some((lane) => lane.contested && won(lane))
    case 'ordinary':
      return outcomes.some((lane) =>
        lane.grants.some((grant) => grant.seat === seat && grant.ordinary),
      )
    case 'cleared':
      return outcomes.some((lane) =>
        lane.grants.some((grant) => grant.seat === seat && grant.cleared > 0),
      )
    case 'two-wins':
      return outcomes.filter(won).length >= 2
    case 'unused':
      return (
        bids.reduce((sum, bid) => sum + bid.tokens, 0) < sfDraftTokens(match)
      )
    case 'uncontested':
      return outcomes.some((lane) => !lane.contested && won(lane))
    case 'armor-win':
      return outcomes.some(
        (lane) =>
          lane.contested &&
          won(lane) &&
          bids.some((bid) => bid.id === lane.id && bid.armor > 0),
      )
    case 'two-ordinary':
      return (
        outcomes.filter((lane) =>
          lane.grants.some((grant) => grant.seat === seat && grant.ordinary),
        ).length >= 2
      )
    case 'mixed-wins':
      return (
        outcomes.filter(won).length >= 2 &&
        outcomes.some((lane) => lane.id === 'patrol' && won(lane))
      )
    case 'three-wins':
      return outcomes.filter(won).length >= 3
  }
}
export function sfRelationshipOptions(
  match: SfDraftMatch,
  state: SfRelationshipState,
  seat: number,
) {
  if (
    match.phase !== 'reward' ||
    !match.seats[seat] ||
    state.passed[seat] === match.round ||
    match.rewards.some((reward) => reward.seat === seat) ||
    match.lastCall.pending.some((visit) => visit.seat === seat) ||
    match.training[seat]
  )
    return []
  return (['sidekick', 'love', 'nemesis'] as const).flatMap((role) => {
    const active = state.active[seat]?.[role]
    const current = match.cast.roles[seat]?.[role]
    if (!active || active.npc !== current?.npc) return []
    const def = profile(active.npc)
    if (!def) return []
    const used = state.used[seat]?.[role]
    if (role === 'nemesis') {
      if (
        used !== undefined ||
        match.round >= 8 ||
        match.threats[def.nemesis.lane].destroyed
      )
        return []
    } else if (used === match.round || !eligible(match, seat, def[role]))
      return []
    const pair =
      role === 'love'
        ? sfDraftRomanticPair(match.cast, seat, active.npc)
        : undefined
    const bonus = pair?.bonus
    const extra = bonus
      ? ` ${pair.title}: gain 1 ${bonus === 'armor' ? 'Plot Armor' : bonus === 'credits' ? 'Credit' : 'Renown'} as well.`
      : ''
    const finale =
      role === 'nemesis' && state.finalShowdown && match.round === 7
    const command: SfRelationshipCommand = { type: 'relationship', role }
    return [
      {
        role,
        npc: active.npc,
        title: sfNpc(active.npc).alias + (finale ? ' · Final showdown' : ''),
        label: sfDraftRoleLabel(
          role,
          match.seats[seat]!.alignment === 'villain',
        ),
        text:
          sfRelationshipText(
            active.npc,
            role,
            active.level,
            state.finalShowdown,
          )! + extra,
        command,
      },
    ]
  })
}
export function sfUseRelationship(
  match: SfDraftMatch,
  state: SfRelationshipState,
  seat: number,
  command: SfRelationshipCommand,
) {
  const options = sfRelationshipOptions(match, state, seat)
  if (command.type === 'relationship-pass') {
    if (!options.length) return false
    state.passed[seat] = match.round
    return true
  }
  const option = options.find((entry) => entry.role === command.role)
  if (!option) return false
  const active = state.active[seat]![command.role]!
  const def = profile(active.npc)!
  if (command.role === 'nemesis') {
    state.challenges.push({
      owner: seat,
      npc: active.npc,
      ...def.nemesis,
      level: active.level,
      round: match.round + 1,
      ...(state.finalShowdown && match.round === 7
        ? { finale: true as const }
        : {}),
    })
  } else {
    match.seats[seat]![def[command.role].gain] += active.level
    const pair =
      command.role === 'love'
        ? sfDraftRomanticPair(match.cast, seat, active.npc)
        : undefined
    if (pair?.bonus) match.seats[seat]![pair.bonus] += 1
  }
  state.used[seat]![command.role] = match.round
  return true
}
export function sfAdvanceRelationships(
  match: SfDraftMatch,
  state: SfRelationshipState,
) {
  state.active = match.cast.roles.map((row) => {
    const active: ActiveRow = {}
    for (const role of SF_DRAFT_ROLES) {
      const relationship = row[role]
      if (relationship)
        active[role] = {
          npc: relationship.npc,
          level: sfDraftRoleLevel(relationship.points),
        }
    }
    return active
  })
  state.receipts = []
  state.challenges = state.challenges.filter(
    (challenge) => challenge.round >= match.round,
  )
}
// Explicitly scheduled challenges are public before any bids. All actual
// winners get the same bounty. The owner's sole edge is choosing the round.
export function sfResolveRelationships(
  match: SfDraftMatch,
  state: SfRelationshipState,
) {
  for (const challenge of state.challenges.filter(
    (entry) => entry.round === match.round,
  )) {
    const outcome = match.outcomes.find((lane) => lane.id === challenge.lane)
    // A cash-in must be a genuine final-round contest, not a free lane bonus.
    if (challenge.finale && !outcome?.contested) continue
    for (const seat of outcome?.winners ?? []) {
      const renown = challenge.level + (match.round === 8 ? 1 : 0)
      match.seats[seat]!.renown += renown
      state.receipts.push({ npc: challenge.npc, seat, renown })
    }
  }
}
export function sfRelationshipView(
  match: SfDraftMatch,
  state: SfRelationshipState,
  viewer: number | null,
) {
  return {
    options: viewer === null ? [] : sfRelationshipOptions(match, state, viewer),
    challenges: state.challenges
      .filter((entry) => entry.round === match.round)
      .map((entry) => ({ ...entry })),
    receipts: state.receipts.map((entry) => ({ ...entry })),
  }
}
