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

export type SfAttributeId =
  | 'strength'
  | 'psychic'
  | 'magic'
  | 'intellect'
  | 'agility'
  | 'rizz'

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
  | 'sidekick'
  | 'love'
  | 'nemesis'
  | 'nemesis-partner'
  | 'team'
  | 'grand-villain'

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

const ATTRIBUTE_BY_STAT: Record<StatId, SfAttributeId> = {
  might: 'strength',
  speed: 'agility',
  smarts: 'intellect',
  heart: 'rizz',
  control: 'psychic',
  grit: 'strength',
}

const DRAFT_EFFECTS: Record<
  SfAttributeId,
  Record<Exclude<SfRoleId, 'grand-villain'>, string>
> = {
  strength: {
    sidekick: 'Once a round, win a tied Strength showdown.',
    love: 'Carries you out: lose a showdown and keep one committed token.',
    nemesis:
      'Rampage: next round every Patrol needs one more token and pays one more Renown.',
    'nemesis-partner': "Shove one rival token off a card you're both on.",
    team: 'Heavy lifting: Training cards cost you one token less.',
  },
  psychic: {
    sidekick: 'Before you bid, learn how many players are on one card.',
    love: 'Shared thoughts: your psychic reads also show Plot Armor.',
    nemesis: 'Static: next round nobody may use a read or a reveal.',
    'nemesis-partner':
      'Plant a doubt: one rival re-seals a bid one token short.',
    team: 'Early warning: learn which card the grand villain adds next round.',
  },
  magic: {
    sidekick: 'Once a game, turn one committed token into Plot Armor.',
    love: 'Bound together: discover Magic powers one level early.',
    nemesis:
      'Hex: next round every showdown uses Magic in place of its printed attribute.',
    'nemesis-partner': "Curse one rival's support card for a round.",
    team: 'Coven dues: gain a Credit whenever anyone discovers a power.',
  },
  intellect: {
    sidekick: 'Support cards cost you one Credit less.',
    love: 'Lab partners: unlocks a collaborative invention power.',
    nemesis: "Blackout: next round nobody's support cards work.",
    'nemesis-partner': "Disable one rival's support card for a round.",
    team: 'Patent income: gain a Credit at the start of each round.',
  },
  agility: {
    sidekick: 'After the reveal, move one of your tokens to an empty card.',
    love: 'Getaway driver: Plot Armor you spend on a win comes back.',
    nemesis: 'Heist: next round one opportunity card vanishes before bids.',
    'nemesis-partner': "Pick a rival's pocket: take one Credit when you tie.",
    team: 'Couriers: place one token after everyone else has revealed.',
  },
  rizz: {
    sidekick: 'Your publicist: Media cards pay you one more Renown.',
    love: 'Power couple: gain Renown whenever either of you makes a headline.',
    nemesis: 'Scandal: next round all publicity rewards are doubled.',
    'nemesis-partner': "Leak a rumor: one rival's next headline pays one less.",
    team: 'Fan club: gain a Credit for every headline you earn.',
  },
}

export interface SfScheme {
  id: string
  name: string
  plan: string
}

export const SF_SCHEMES: Record<string, SfScheme> = {
  outbreak: {
    id: 'outbreak',
    name: 'Supernatural Outbreak',
    plan: 'Corruption spreads: each round one NPC in the draft row is turned and removed.',
  },
  occupation: {
    id: 'occupation',
    name: 'Machine Occupation',
    plan: 'Robots occupy opportunity slots: the board shrinks until someone fights back.',
  },
  spectacle: {
    id: 'spectacle',
    name: 'Televised Catastrophe',
    plan: 'Every disaster is a broadcast: Renown is doubled on one card and Doom rises when it is claimed.',
  },
  manipulation: {
    id: 'manipulation',
    name: 'Mind Games',
    plan: 'Each round one power per player is switched off, chosen by the villain.',
  },
  chaos: {
    id: 'chaos',
    name: 'Chaos Engine',
    plan: 'A basic rule changes every second round, announced one round ahead.',
  },
  conspiracy: {
    id: 'conspiracy',
    name: 'City Hall Conspiracy',
    plan: 'Influence and blackmail: Credits can buy showdown strength, and unspent Credits feed Doom.',
  },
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
  return ATTRIBUTE_BY_STAT[strongestStat(identityFor(signature).hero.stats)]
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
    realName: arc.realName,
    pronouns: arc.pronouns,
    power: signatureById(signature)?.name ?? arc.hero.alias,
    origin: POWER_ORIGINS.find((entry) => entry.id === origin)?.name ?? origin,
    affinity:
      POWER_AFFINITIES.find((entry) => entry.id === affinity)?.name ?? affinity,
    attribute,
    backstory: arc.backstory,
    sidekickLine: arc.sidekick,
    romanceLine: arc.romance,
    scheme,
    roles: SF_ROLES.map((role) => ({
      role,
      effect:
        role.id === 'grand-villain'
          ? `${scheme.name}. ${scheme.plan}`
          : DRAFT_EFFECTS[attribute][role.id],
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
