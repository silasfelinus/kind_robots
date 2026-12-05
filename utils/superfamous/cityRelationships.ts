import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  sfDraftRoleLevel,
  sfDraftTokens,
  type SfDraftMatch,
} from './draftMatch'
import { SF_DRAFT_ROLES, sfDraftRoleLabel, type SfDraftRole } from './draftCast'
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
}
export interface SfRelationshipState {
  active: ActiveRow[]
  used: Partial<Record<SfDraftRole, number>>[]
  passed: number[]
  challenges: Challenge[]
  receipts: { npc: SignaturePowerId; seat: number; renown: number }[]
}
export function sfNewRelationships(seats: number): SfRelationshipState {
  return {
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
  }
}
export function sfRelationshipText(
  npc: SignaturePowerId,
  role: SfDraftRole,
  level: 1 | 2 | 3,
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
      ' Renown (including rivals). In round eight, every winner gains one extra Renown.'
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
    const command: SfRelationshipCommand = { type: 'relationship', role }
    return [
      {
        role,
        npc: active.npc,
        title: sfNpc(active.npc).alias,
        label: sfDraftRoleLabel(
          role,
          match.seats[seat]!.alignment === 'villain',
        ),
        text: sfRelationshipText(active.npc, role, active.level)!,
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
    })
  } else {
    match.seats[seat]![def[command.role].gain] += active.level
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
