import { IDENTITY_ARCS, identityFor } from '../cometAcademy/identityArcs'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
  signatureById,
  strongestStat,
  type PowerAffinityId,
  type PowerOriginId,
  type SignaturePowerId,
  type StatId,
} from '../cometAcademy/specialPowers'
import { promArt } from '../cometAcademy/artManifest'
import { sfRoleText } from './effects'
import { SF_BIOGRAPHIES } from './biographies'

export type SfAttributeId =
  'strength' | 'psychic' | 'magic' | 'intellect' | 'agility' | 'rizz'

export const SF_ATTRIBUTES: {
  id: SfAttributeId
  name: string
  hint: string
}[] = [
  {
    id: 'strength',
    name: 'Strength',
    hint: 'Combat, resilience and feats of strength',
  },
  {
    id: 'psychic',
    name: 'Psychic',
    hint: 'Telepathy, foresight and mental manipulation',
  },
  {
    id: 'magic',
    name: 'Magic',
    hint: 'Occult knowledge and transformations',
  },
  {
    id: 'intellect',
    name: 'Intellect',
    hint: 'Science, invention and strategy',
  },
  { id: 'agility', name: 'Agility', hint: 'Speed, stealth and precision' },
  {
    id: 'rizz',
    name: 'Rizz',
    hint: 'Charisma, intimidation and celebrity influence',
  },
]

export type SfRoleId =
  'sidekick' | 'love' | 'nemesis' | 'nemesis-partner' | 'team' | 'grand-villain'

type SfPortraitRole = 'hero' | 'villain' | 'partner'

export interface SfRole {
  id: SfRoleId
  name: string
  villainName?: string
  purpose: string
  standard: boolean
  portrait: SfPortraitRole
}

export const SF_ROLES: SfRole[] = [
  {
    id: 'sidekick',
    name: 'Sidekick',
    villainName: 'Henchman',
    purpose: 'Personal assistance, attribute bonuses and special actions',
    standard: true,
    portrait: 'hero',
  },
  {
    id: 'love',
    name: 'Love Interest',
    purpose: 'Power combinations, transformations and relationship benefits',
    standard: true,
    portrait: 'partner',
  },
  {
    id: 'nemesis',
    name: 'Personal Nemesis',
    purpose: 'Major disruptions and game-altering abilities',
    standard: true,
    portrait: 'villain',
  },
  {
    id: 'nemesis-partner',
    name: "Nemesis's Partner",
    purpose: 'Smaller disruptions and tactical interference',
    standard: false,
    portrait: 'villain',
  },
  {
    id: 'team',
    name: 'Super Team',
    villainName: 'Syndicate',
    purpose: 'Passive benefits, resource generation and strategic synergies',
    standard: false,
    portrait: 'hero',
  },
  {
    id: 'grand-villain',
    name: 'Grand Villain',
    purpose: 'A master plan that changes the whole game',
    standard: true,
    portrait: 'villain',
  },
]

export const SF_ATTRIBUTE_BY_STAT: Record<StatId, SfAttributeId> = {
  might: 'strength',
  speed: 'agility',
  smarts: 'intellect',
  heart: 'rizz',
  control: 'psychic',
  grit: 'strength',
}

type SfLegacyRoleId = 'nemesis-partner' | 'team'

const DRAFT_EFFECTS: Record<SfAttributeId, Record<SfLegacyRoleId, string>> = {
  strength: {
    'nemesis-partner': "Shove one rival token off a card you're both on.",
    team: 'Heavy lifting: Training cards cost you one token less.',
  },
  psychic: {
    'nemesis-partner':
      'Plant a doubt: one rival re-seals a bid one token short.',
    team: 'Early warning: learn which card the grand villain adds next round.',
  },
  magic: {
    'nemesis-partner': "Curse one rival's support card for a round.",
    team: 'Coven dues: gain a Credit whenever anyone discovers a power.',
  },
  intellect: {
    'nemesis-partner': "Disable one rival's support card for a round.",
    team: 'Patent income: gain a Credit at the start of each round.',
  },
  agility: {
    'nemesis-partner': "Pick a rival's pocket: take one Credit when you tie.",
    team: 'Couriers: place one token after everyone else has revealed.',
  },
  rizz: {
    'nemesis-partner': "Leak a rumor: one rival's next headline pays one less.",
    team: 'Fan club: gain a Credit for every headline you earn.',
  },
}

export const SF_REINFORCE_COST = 2

const REINFORCED_EFFECTS: Record<
  SfAttributeId,
  Record<SfLegacyRoleId, string>
> = {
  strength: {
    'nemesis-partner': "Shove two rival tokens off a card you're both on.",
    team: 'Training cards cost you one token less, and tied Training goes to you.',
  },
  psychic: {
    'nemesis-partner': 'One rival re-seals a bid two tokens short.',
    team: 'Learn the next two cards the grand villain adds.',
  },
  magic: {
    'nemesis-partner': "Curse one rival's support card for two rounds.",
    team: 'Gain two Credits whenever anyone gains a power.',
  },
  intellect: {
    'nemesis-partner': "Disable two of a rival's support cards for a round.",
    team: 'Gain two Credits at the start of each round.',
  },
  agility: {
    'nemesis-partner': 'Take two Credits from a rival when you tie.',
    team: 'Place two tokens after everyone else has revealed.',
  },
  rizz: {
    'nemesis-partner': "One rival's next headline pays two less.",
    team: 'Gain two Credits for every headline you earn.',
  },
}

export interface SfScheme {
  id: string
  name: string
  plan: string
}

export interface SfSchemeContext {
  round: number
  occupied: number
  destroyed: number
  unattended: number
  contested: number
  cleared: number
}

const SCHEME_RULES = {
  outbreak: {
    name: 'Supernatural Outbreak',
    plan: 'Add 1 extra Doom pressure when at least three locations are occupied.',
    triggered: ({ occupied }) => occupied >= 3,
  },
  occupation: {
    name: 'Machine Occupation',
    plan: 'Add 1 extra Doom pressure when any location is destroyed.',
    triggered: ({ destroyed }) => destroyed > 0,
  },
  spectacle: {
    name: 'Televised Catastrophe',
    plan: 'Add 1 extra Doom pressure when at least four locations go unvisited.',
    triggered: ({ unattended }) => unattended >= 4,
  },
  manipulation: {
    name: 'Mind Games',
    plan: 'Add 1 extra Doom pressure when at least three locations are contested.',
    triggered: ({ contested }) => contested >= 3,
  },
  chaos: {
    name: 'Chaos Engine',
    plan: 'Add 1 extra Doom pressure on even rounds with an occupied location.',
    triggered: ({ round, occupied }) => round % 2 === 0 && occupied > 0,
  },
  conspiracy: {
    name: 'City Hall Conspiracy',
    plan: 'Add 1 extra Doom pressure when at least three locations go unvisited and no threats are cleared.',
    triggered: ({ unattended, cleared }) => unattended >= 3 && cleared === 0,
  },
} satisfies Record<
  string,
  {
    name: string
    plan: string
    triggered: (context: SfSchemeContext) => boolean
  }
>

export type SfSchemeId = keyof typeof SCHEME_RULES

export const SF_SCHEMES: Record<string, SfScheme> = Object.fromEntries(
  Object.entries(SCHEME_RULES).map(([id, { name, plan }]) => [
    id,
    { id, name, plan },
  ]),
)

export function sfSchemeExtraPressure(
  scheme: SfSchemeId,
  context: SfSchemeContext,
): number {
  return SCHEME_RULES[scheme].triggered(context) ? 1 : 0
}

const SCHEME_BY_ORIGIN: Record<PowerOriginId, string> = {
  accident: 'chaos',
  mutant: 'outbreak',
  tech: 'occupation',
  magic: 'outbreak',
  alien: 'chaos',
  psychic: 'manipulation',
}

export interface SfNpcRole {
  role: SfRole
  effect: string
  reinforced: string | null
  art: string | null
}

export interface SfNpc {
  signature: SignaturePowerId
  alias: string
  villainAlias: string
  realName: string
  pronouns: string
  power: string
  origin: string
  affinity: string
  attribute: SfAttributeId
  backstory: string
  sidekickLine: string
  romanceLine: string
  scheme: SfScheme
  roles: SfNpcRole[]
}

function partsOf(signature: SignaturePowerId) {
  const [origin, affinity] = signature.split('-') as [
    PowerOriginId,
    PowerAffinityId,
  ]
  return { origin, affinity }
}

export function sfPortrait(
  signature: SignaturePowerId,
  role: SfPortraitRole,
): string | null {
  const order: Record<SfPortraitRole, string[]> = {
    hero: ['outcomes/hero', 'hero', 'student'],
    villain: ['outcomes/villain', 'villain', 'outcomes/betrayal', 'student'],
    partner: ['outcomes/partner', 'student'],
  }
  for (const variant of order[role]) {
    const url = promArt(`identities/${signature}/${variant}`)
    if (url) return url
  }
  return null
}

export function sfAttributeFor(signature: SignaturePowerId): SfAttributeId {
  const { origin } = partsOf(signature)
  if (origin === 'magic') return 'magic'
  if (origin === 'psychic') return 'psychic'
  return SF_ATTRIBUTE_BY_STAT[strongestStat(identityFor(signature).hero.stats)]
}

export function sfSchemeFor(signature: SignaturePowerId): SfScheme {
  const { origin, affinity } = partsOf(signature)
  const id =
    affinity === 'social'
      ? 'spectacle'
      : affinity === 'birthright'
        ? 'conspiracy'
        : SCHEME_BY_ORIGIN[origin]
  return SF_SCHEMES[id]!
}

export function sfNpc(signature: SignaturePowerId): SfNpc {
  const arc = identityFor(signature)
  const { origin, affinity } = partsOf(signature)
  const attribute = sfAttributeFor(signature)
  const scheme = sfSchemeFor(signature)
  return {
    signature,
    alias: arc.hero.alias,
    villainAlias: arc.villain.alias,
    realName: SF_BIOGRAPHIES[signature]?.realName ?? arc.realName,
    pronouns: arc.pronouns,
    power: signatureById(signature)?.name ?? arc.hero.alias,
    origin: POWER_ORIGINS.find((entry) => entry.id === origin)?.name ?? origin,
    affinity:
      POWER_AFFINITIES.find((entry) => entry.id === affinity)?.name ?? affinity,
    attribute,
    backstory: SF_BIOGRAPHIES[signature]?.base ?? arc.backstory,
    sidekickLine: arc.sidekick,
    romanceLine: arc.romance,
    scheme,
    roles: SF_ROLES.map((role) => ({
      role,
      effect:
        role.id === 'grand-villain'
          ? `${scheme.name}. ${scheme.plan}`
          : role.id === 'nemesis-partner' || role.id === 'team'
            ? DRAFT_EFFECTS[attribute][role.id]
            : sfRoleText(attribute, role.id, false),
      reinforced:
        role.id === 'grand-villain'
          ? null
          : role.id === 'nemesis-partner' || role.id === 'team'
            ? REINFORCED_EFFECTS[attribute][role.id]
            : sfRoleText(attribute, role.id, true),
      art: sfPortrait(signature, role.portrait),
    })),
  }
}

export const SF_NPC_DECK: SfNpc[] = IDENTITY_ARCS.map((arc) =>
  sfNpc(arc.signature),
)

export function sfAttributeName(id: SfAttributeId): string {
  return SF_ATTRIBUTES.find((entry) => entry.id === id)?.name ?? id
}

export function sfDeckCounts(): Record<SfAttributeId, number> {
  const counts = Object.fromEntries(
    SF_ATTRIBUTES.map((entry) => [entry.id, 0]),
  ) as Record<SfAttributeId, number>
  for (const npc of SF_NPC_DECK) counts[npc.attribute] += 1
  return counts
}

export function sfDrawHand(seed: number, size = 3): SfNpc[] {
  const pool = [...SF_NPC_DECK]
  let state = (Math.abs(Math.trunc(seed)) % 2147483646) + 1
  const hand: SfNpc[] = []
  while (hand.length < size && pool.length) {
    state = (state * 48271) % 2147483647
    hand.push(pool.splice(state % pool.length, 1)[0]!)
  }
  return hand
}
