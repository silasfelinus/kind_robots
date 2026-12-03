// Villain Tactics card pools (Silas, 2026-12-02 PT): "generic cards: those
// should come from a pool of their power and affinity sets. If the
// hero/sidekick or villain/henchman shares a trait, it should unlock special
// versions and or a thinner deck." Agreed plan (2026-12-03 PT): one pool of
// four simple cards per origin and per affinity; a shared affinity unlocks
// "kindred" special versions, a shared origin thins the deck to 18 cards and
// adds a joint origin card.
import type {
  PowerAffinityId,
  PowerOriginId,
} from '../cometAcademy/specialPowers'
import { vtArtId } from './artManifest'
import type { VtBonus, VtCard, VtRole, VtStage, VtTeam } from './types'

type Stages = [VtStage, VtStage, VtStage]
type PoolRole = Exclude<VtRole, never>

const draw = (n: number): VtBonus => ({ do: 'draw', n })
const evolve = (n: number): VtBonus => ({ do: 'evolve', n })
const trim = (n: number): VtBonus => ({ do: 'trim', n })
const renown = (n: number): VtBonus => ({ do: 'renown', n })
const steal = (n: number): VtBonus => ({ do: 'steal', n })

/** Simple per-role curves, the same strength as the old shared basics. */
const BASE: Record<PoolRole, Stages> = {
  raid: [
    { power: 2, bonus: [] },
    { power: 3, bonus: [] },
    { power: 4, bonus: [steal(1)] },
  ],
  guard: [
    { power: 2, bonus: [draw(1)] },
    { power: 3, bonus: [draw(1)] },
    { power: 4, bonus: [draw(1), evolve(1)] },
  ],
  scheme: [
    { power: 2, bonus: [] },
    { power: 3, bonus: [] },
    { power: 4, bonus: [renown(1)] },
  ],
  monster: [
    { power: 2, bonus: [] },
    { power: 3, bonus: [] },
    { power: 4, bonus: [renown(1)] },
  ],
  trick: [
    { power: 0, bonus: [draw(1)] },
    { power: 0, bonus: [draw(1), evolve(1)] },
    { power: 0, bonus: [trim(1), evolve(1)] },
  ],
}

/** The pool's signature lean: one role is a little stronger at L2 and L3. */
function leaned(role: PoolRole): Stages {
  const base = BASE[role]
  if (role === 'trick')
    return [
      { power: 0, bonus: [draw(1)] },
      { power: 0, bonus: [draw(1), evolve(1)] },
      { power: 0, bonus: [trim(1), evolve(2)] },
    ]
  return [
    base[0],
    { ...base[1], power: base[1].power + 1 },
    { ...base[2], power: base[2].power + 1 },
  ]
}

interface PoolSpec {
  name: string
  lean: PoolRole
  cards: Record<'raid' | 'guard' | 'scheme' | 'trick', string>
  monster?: string
}

export const VT_ORIGIN_POOLS: Record<PowerOriginId, PoolSpec> = {
  accident: {
    name: 'Freak Accident',
    lean: 'trick',
    cards: {
      raid: 'Chain Reaction',
      guard: 'Lucky Dodge',
      scheme: 'Happy Accident',
      trick: 'Lab Mishap',
    },
  },
  mutant: {
    name: 'Mutant',
    lean: 'guard',
    cards: {
      raid: 'Feral Lunge',
      guard: 'Thick Hide',
      scheme: 'Adapt',
      trick: 'Molt',
    },
  },
  tech: {
    name: 'Tech',
    lean: 'scheme',
    cards: {
      raid: 'Taser Net',
      guard: 'Force Field',
      scheme: 'Hack the Grid',
      trick: 'Upgrade Patch',
    },
  },
  magic: {
    name: 'Magic',
    lean: 'trick',
    cards: {
      raid: 'Hex Bolt',
      guard: 'Ward',
      scheme: 'Scrying',
      trick: 'Ritual',
    },
  },
  alien: {
    name: 'Alien',
    lean: 'raid',
    cards: {
      raid: 'Plasma Volley',
      guard: 'Shield Generator',
      scheme: 'First Contact',
      trick: 'Beam Up',
    },
  },
  psychic: {
    name: 'Psychic',
    lean: 'scheme',
    cards: {
      raid: 'Psychic Spike',
      guard: 'Precognition',
      scheme: 'Read the Room',
      trick: 'Mind Palace',
    },
  },
}

export const VT_AFFINITY_POOLS: Record<PowerAffinityId, PoolSpec> = {
  fire: {
    name: 'Fire',
    lean: 'raid',
    cards: {
      raid: 'Flare',
      guard: 'Heat Shield',
      scheme: 'Spark of Hope',
      trick: 'Kindle',
    },
  },
  air: {
    name: 'Air',
    lean: 'scheme',
    cards: {
      raid: 'Gust',
      guard: 'Updraft',
      scheme: 'Tailwind',
      trick: 'Second Breath',
    },
  },
  earth: {
    name: 'Earth',
    lean: 'guard',
    cards: {
      raid: 'Rockslide',
      guard: 'Stone Wall',
      scheme: 'Lay Foundations',
      trick: 'Bedrock',
    },
  },
  water: {
    name: 'Water',
    lean: 'monster',
    cards: {
      raid: 'Undertow',
      guard: 'Ice Wall',
      scheme: 'Go with the Flow',
      trick: 'Wellspring',
    },
    monster: 'Riptide',
  },
  discipline: {
    name: 'Discipline',
    lean: 'raid',
    cards: {
      raid: 'Precise Strike',
      guard: 'Parry',
      scheme: 'Drill',
      trick: 'Meditate',
    },
  },
  genius: {
    name: 'Genius',
    lean: 'trick',
    cards: {
      raid: 'Calculated Shot',
      guard: 'Countermeasure',
      scheme: 'Blueprint',
      trick: 'Eureka',
    },
  },
  birthright: {
    name: 'Birthright',
    lean: 'guard',
    cards: {
      raid: 'Royal Decree',
      guard: 'Heirloom Shield',
      scheme: 'Old Money',
      trick: 'Lineage',
    },
  },
  social: {
    name: 'Social',
    lean: 'scheme',
    cards: {
      raid: 'Rabble Rouse',
      guard: 'Crowd Cover',
      scheme: 'Networking',
      trick: 'Pep Talk',
    },
  },
}

export type VtPoolKind = 'origin' | 'affinity'

function poolSpec(kind: VtPoolKind, id: string): PoolSpec {
  const spec =
    kind === 'origin'
      ? VT_ORIGIN_POOLS[id as PowerOriginId]
      : VT_AFFINITY_POOLS[id as PowerAffinityId]
  if (!spec) throw new Error(`No ${kind} pool for ${id}`)
  return spec
}

/** The four cards of one pool, the lean card first. */
export function vtPoolCards(kind: VtPoolKind, id: string): VtCard[] {
  const spec = poolSpec(kind, id)
  const roles: ('raid' | 'guard' | 'scheme' | 'trick')[] = [
    'raid',
    'guard',
    'scheme',
    'trick',
  ]
  const cards = roles.map((role) => {
    const actual: PoolRole = role === 'raid' && spec.monster ? 'monster' : role
    const name = actual === 'monster' ? spec.monster! : spec.cards[role]
    const isLean = spec.lean === actual
    return {
      id: `pool-${kind}-${id}-${role}`,
      name,
      role: actual,
      tier: 'basic' as const,
      art: null,
      artId: vtArtId(`cards/pool-${kind}-${id}-${role}`),
      flavor: `${spec.name} power.`,
      stages: isLean ? leaned(actual) : BASE[actual],
    }
  })
  return [
    ...cards.filter((found) => found.role === spec.lean),
    ...cards.filter((found) => found.role !== spec.lean),
  ]
}

/** Kindred version: the same card, one stronger at every level (a kindred
 * trick also draws an extra card at L3). Only a lead and partner who share the affinity get these. */
export function vtKindred(found: VtCard): VtCard {
  const extra: VtBonus =
    found.role === 'raid'
      ? steal(1)
      : found.role === 'guard'
        ? renown(1)
        : found.role === 'trick'
          ? draw(1)
          : renown(1)
  return {
    ...found,
    id: found.id.replace(/^pool-/, 'kin-'),
    name: `Kindred ${found.name}`,
    flavor: 'Two people who share a power, and know it.',
    stages: found.stages.map((stage, index) => ({
      power: found.role === 'trick' ? 0 : stage.power + 1,
      bonus:
        found.role === 'trick' && index === 2
          ? [...stage.bonus, extra]
          : stage.bonus,
    })) as Stages,
  }
}

const JOINT: Record<
  PowerOriginId,
  { name: string; role: VtRole; stages: Stages }
> = {
  accident: {
    name: 'Partners in Chaos',
    role: 'monster',
    stages: [
      { power: 1, bonus: [renown(1)] },
      { power: 2, bonus: [renown(1)] },
      { power: 4, bonus: [renown(1), steal(1)] },
    ],
  },
  mutant: {
    name: 'Pack Bond',
    role: 'guard',
    stages: [
      { power: 2, bonus: [draw(1)] },
      { power: 3, bonus: [draw(1), renown(1)] },
      { power: 5, bonus: [draw(1), renown(2)] },
    ],
  },
  tech: {
    name: 'Lab Partners',
    role: 'scheme',
    stages: [
      { power: 2, bonus: [draw(1)] },
      { power: 3, bonus: [draw(1)] },
      { power: 5, bonus: [draw(2), renown(1)] },
    ],
  },
  magic: {
    name: 'Coven Circle',
    role: 'trick',
    stages: [
      { power: 0, bonus: [evolve(2)] },
      { power: 0, bonus: [evolve(2), draw(1)] },
      { power: 0, bonus: [evolve(3), trim(1), draw(1)] },
    ],
  },
  alien: {
    name: 'Twin Stars',
    role: 'raid',
    stages: [
      { power: 2, bonus: [] },
      { power: 3, bonus: [steal(1)] },
      { power: 5, bonus: [steal(2)] },
    ],
  },
  psychic: {
    name: 'Mind Meld',
    role: 'trick',
    stages: [
      { power: 0, bonus: [steal(1), draw(1)] },
      { power: 0, bonus: [steal(1), draw(1), evolve(1)] },
      { power: 0, bonus: [steal(2), draw(1), evolve(1)] },
    ],
  },
}

export function vtJointCard(origin: PowerOriginId): VtCard {
  const joint = JOINT[origin]
  return {
    id: `joint-${origin}`,
    name: joint.name,
    role: joint.role,
    tier: 'lead',
    art: null,
    artId: vtArtId(`cards/joint-${origin}`),
    flavor: 'Same origin, same story, and they finish each other’s sentences.',
    stages: joint.stages,
  }
}

export interface VtSynergy {
  kindred: PowerAffinityId | null
  sameOrigin: PowerOriginId | null
}

export function vtSynergy(team: Pick<VtTeam, 'lead' | 'partner'>): VtSynergy {
  const [leadOrigin, leadAffinity] = team.lead.split('-') as [
    PowerOriginId,
    PowerAffinityId,
  ]
  const [partnerOrigin, partnerAffinity] = team.partner.split('-') as [
    PowerOriginId,
    PowerAffinityId,
  ]
  return {
    kindred: leadAffinity === partnerAffinity ? leadAffinity : null,
    sameOrigin: leadOrigin === partnerOrigin ? leadOrigin : null,
  }
}

function take(cards: VtCard[], count: number): VtCard[] {
  const out: VtCard[] = []
  for (let i = 0; out.length < count && cards.length; i++)
    out.push(cards[i % cards.length]!)
  return out
}

/** The pairing's ten generic cards: three from the lead's origin pool, three
 * from the lead's affinity pool, two from each of the partner's pools. With a
 * shared affinity the lead's three affinity cards are kindred versions; with
 * a shared origin the partner's last three picks are cut and the joint card
 * joins, for an eighteen-card deck. */
export function vtGenericCards(team: Pick<VtTeam, 'lead' | 'partner'>): {
  cards: VtCard[]
  deck: string[]
  synergy: VtSynergy
} {
  const synergy = vtSynergy(team)
  const [leadOrigin, leadAffinity] = team.lead.split('-')
  const [partnerOrigin, partnerAffinity] = team.partner.split('-')
  const leadOriginCards = vtPoolCards('origin', leadOrigin!)
  const leadAffinityCards = vtPoolCards('affinity', leadAffinity!)
  const partnerOriginCards = vtPoolCards('origin', partnerOrigin!)
  const partnerAffinityCards = vtPoolCards('affinity', partnerAffinity!)
  const kin = (cards: VtCard[]) =>
    synergy.kindred ? cards.map(vtKindred) : cards
  const picks = [
    ...take(leadOriginCards, 3),
    ...take(kin(leadAffinityCards), 3),
    ...take(
      synergy.sameOrigin ? leadOriginCards.slice(3) : partnerOriginCards,
      2,
    ),
    ...take(
      synergy.kindred
        ? leadAffinityCards.slice(3).concat(leadAffinityCards)
        : partnerAffinityCards,
      2,
    ),
  ]
  let deck = picks.map((found) => found.id)
  const catalog = new Map<string, VtCard>()
  for (const found of [
    ...picks,
    ...leadOriginCards,
    ...partnerOriginCards,
    ...leadAffinityCards,
    ...partnerAffinityCards,
    ...kin(leadAffinityCards),
  ])
    catalog.set(found.id, found)
  if (synergy.sameOrigin) {
    const cut = [deck.length - 1, deck.length - 2, deck.length - 3]
    const joint = vtJointCard(synergy.sameOrigin)
    catalog.set(joint.id, joint)
    deck = deck.filter((_, index) => !cut.includes(index))
    deck.push(joint.id)
  }
  return { cards: [...catalog.values()], deck, synergy }
}
