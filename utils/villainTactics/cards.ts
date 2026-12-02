import { identityFor } from '../cometAcademy/identityArcs'
import type { PowerOriginId } from '../cometAcademy/specialPowers'
import {
  vtCrewName,
  vtFighter,
  vtOrigin,
  vtPersona,
  VT_FAMILY_BY_AFFINITY,
  vtAffinity,
} from './roster'
import type {
  VtAllegiance,
  VtCard,
  VtEffect,
  VtFamily,
  VtLevel,
  VtScope,
  VtStage,
  VtTeam,
} from './types'

export const VT_DECK_SIZE = 20
export const VT_BASIC_COUNT = 10
export const VT_SPECIAL_COUNT = 10

type Stages = [VtStage, VtStage, VtStage]

const move = (...effects: VtEffect[]): VtStage => ({ effects })
const unit = (attack: number, hp: number, ...effects: VtEffect[]) => ({
  attack,
  hp,
  effects,
})
const damage = (n: number, to: VtScope = 'target'): VtEffect => ({
  do: 'damage',
  n,
  to,
})
const heal = (n: number, to: VtScope = 'lane'): VtEffect => ({
  do: 'heal',
  n,
  to,
})
const guard = (n: number, to: VtScope = 'lane'): VtEffect => ({
  do: 'guard',
  n,
  to,
})
const power = (n: number, to: VtScope = 'lane'): VtEffect => ({
  do: 'power',
  n,
  to,
})
const stun = (to: VtScope = 'target'): VtEffect => ({ do: 'stun', to })
const leader = (n: number): VtEffect => ({ do: 'leader', n })
const mend = (n: number): VtEffect => ({ do: 'mend', n })
const draw = (n: number): VtEffect => ({ do: 'draw', n })
const promote = (n: number): VtEffect => ({ do: 'promote', n })
const summon = (name: string, attack: number, hp: number): VtEffect => ({
  do: 'summon',
  name,
  attack,
  hp,
})

function card(
  id: string,
  name: string,
  kind: VtCard['kind'],
  tier: VtCard['tier'],
  stages: Stages,
  extra: Partial<VtCard> = {},
): VtCard {
  return { id, name, kind, tier, art: null, flavor: '', stages, ...extra }
}

export function vtBasicCards(allegiance: VtAllegiance): VtCard[] {
  const recruit =
    allegiance === 'hero'
      ? { id: 'basic-cadet', name: 'Hall Monitor Cadet' }
      : { id: 'basic-goon', name: 'Rented Goon' }
  return [
    card(
      'basic-haymaker',
      'Haymaker',
      'move',
      'basic',
      [
        move(damage(2)),
        move(damage(3)),
        move(damage(3), damage(1, 'adjacentFoes')),
      ],
      { flavor: 'Every fight starts with somebody swinging first.' },
    ),
    card(
      'basic-brace',
      'Brace',
      'move',
      'basic',
      [
        move(guard(2), heal(1)),
        move(guard(3), heal(2)),
        move(guard(2, 'allies'), heal(1, 'allies')),
      ],
      { flavor: 'Knees bent. Chin down. Hold the line.' },
    ),
    card(
      recruit.id,
      recruit.name,
      'fighter',
      'basic',
      [unit(2, 3), unit(3, 4), unit(4, 5, guard(2))],
      {
        flavor:
          allegiance === 'hero'
            ? 'Volunteered for extra credit. Regrets nothing yet.'
            : 'Paid by the hour, plus hazard pay, minus the hazard.',
      },
    ),
    card(
      'basic-second-wind',
      'Second Wind',
      'move',
      'basic',
      [
        move(draw(2)),
        move(draw(2), mend(2)),
        move(draw(2), mend(2), promote(1)),
      ],
      { flavor: 'A deep breath between explosions.' },
    ),
  ]
}

const BASIC_COPIES: Record<string, number> = {
  'basic-haymaker': 3,
  'basic-brace': 2,
  'basic-cadet': 3,
  'basic-goon': 3,
  'basic-second-wind': 2,
}

export const VT_FAMILY_SIGNATURE: Record<VtFamily, Stages> = {
  blaze: [
    move(damage(3)),
    move(damage(3), damage(1, 'adjacentFoes')),
    move(damage(4), damage(2, 'adjacentFoes')),
  ],
  glide: [
    move(damage(2), draw(1)),
    move(damage(2), leader(1), draw(1)),
    move(damage(3), leader(2), draw(1)),
  ],
  bulwark: [
    move(guard(3), mend(2)),
    move(guard(2, 'allies'), mend(2)),
    move(guard(3, 'allies'), mend(3)),
  ],
  undertow: [
    move(stun(), damage(1)),
    move(stun(), damage(2)),
    move(stun(), stun('adjacentFoes'), damage(2)),
  ],
  strike: [move(damage(4)), move(damage(5)), move(damage(6), leader(2))],
  analyze: [
    move(damage(2, 'weakestFoe'), draw(1)),
    move(damage(3, 'weakestFoe'), draw(1), promote(1)),
    move(damage(4, 'strongestFoe'), draw(2), promote(1)),
  ],
  aegis: [
    move(heal(3, 'woundedAlly'), guard(2)),
    move(heal(2, 'allies'), guard(2)),
    move(heal(3, 'allies'), guard(2, 'allies')),
  ],
  rally: [
    move(power(1), summon('Fan Club', 1, 2)),
    move(power(1, 'allies')),
    move(power(1, 'allies'), summon('Fan Club', 2, 2)),
  ],
}

const ORIGIN_TRICK: Record<PowerOriginId, { name: string; stages: Stages }> = {
  accident: {
    name: 'Freak Accident',
    stages: [
      move(damage(3, 'randomFoe')),
      move(damage(2, 'randomFoe'), damage(2, 'randomFoe')),
      move(
        damage(2, 'randomFoe'),
        damage(2, 'randomFoe'),
        damage(2, 'randomFoe'),
      ),
    ],
  },
  mutant: {
    name: 'Growth Spurt',
    stages: [
      move(power(1), heal(2)),
      move(power(2), heal(3)),
      move(power(1, 'allies'), heal(2, 'allies')),
    ],
  },
  tech: {
    name: 'Deploy Drone',
    stages: [
      move(summon('Drone', 1, 2)),
      move(summon('Drone', 2, 2), guard(1, 'allies')),
      move(summon('Drone', 2, 3), summon('Drone', 2, 3)),
    ],
  },
  magic: {
    name: 'Hex Circle',
    stages: [
      move(damage(1, 'allFoes')),
      move(damage(2, 'allFoes')),
      move(damage(2, 'allFoes'), mend(2)),
    ],
  },
  alien: {
    name: 'Orbital Drop',
    stages: [
      move(leader(2), draw(1)),
      move(leader(3), draw(1)),
      move(leader(4), draw(2)),
    ],
  },
  psychic: {
    name: 'Mind Lock',
    stages: [
      move(stun('strongestFoe')),
      move(stun('strongestFoe'), draw(1)),
      move(stun('strongestFoe'), stun('weakestFoe'), draw(1)),
    ],
  },
}

function partnerUnitStages(
  might: number,
  grit: number,
  family: VtFamily,
): Stages {
  const attack = 1 + Math.ceil(might / 2)
  const hp = 2 + grit
  const flourish = VT_FAMILY_SIGNATURE[family][0].effects[0]!
  return [
    unit(attack, hp),
    unit(attack + 1, hp + 1, guard(2, 'lane')),
    unit(attack + 2, hp + 2, guard(2, 'lane'), flourish),
  ]
}

export function vtTeamCards(team: VtTeam): VtCard[] {
  const { allegiance } = team
  const lead = vtFighter(team.lead, allegiance)
  const partner = vtFighter(team.partner, allegiance, true)
  const leadArc = identityFor(team.lead)
  const partnerArc = identityFor(team.partner)
  const leadPersona = vtPersona(leadArc, allegiance)
  const partnerPersona = vtPersona(partnerArc, allegiance)
  const origin = ORIGIN_TRICK[vtOrigin(team.lead)]
  const crew = vtCrewName(team.lead, allegiance)
  const partnerFamily = VT_FAMILY_BY_AFFINITY[vtAffinity(team.partner)]
  const cards: VtCard[] = [
    card(
      `sig-${team.lead}`,
      lead.power,
      'move',
      'lead',
      VT_FAMILY_SIGNATURE[lead.family],
      {
        family: lead.family,
        owner: team.lead,
        art: lead.art,
        flavor: leadPersona.method,
      },
    ),
    card(`origin-${team.lead}`, origin.name, 'move', 'lead', origin.stages, {
      owner: team.lead,
      art: lead.art,
      flavor: leadArc.backstory,
    }),
    card(
      `finisher-${team.lead}-${allegiance}`,
      allegiance === 'hero' ? 'The Hard Choice' : 'The Master Plan',
      'move',
      'lead',
      [move(leader(3)), move(leader(4), mend(2)), move(leader(6), mend(3))],
      {
        owner: team.lead,
        art: lead.art,
        flavor:
          allegiance === 'hero'
            ? leadArc.heroDecision
            : leadArc.villainDecision,
      },
    ),
    card(
      `partner-${team.partner}`,
      partner.alias,
      'fighter',
      'partner',
      partnerUnitStages(
        partnerArc.student.stats.might,
        partnerArc.student.stats.grit,
        partnerFamily,
      ),
      {
        family: partnerFamily,
        owner: team.partner,
        art: partner.art,
        flavor: partnerArc.sidekick,
      },
    ),
    card(
      `sig-${team.partner}`,
      partner.power,
      'move',
      'partner',
      VT_FAMILY_SIGNATURE[partnerFamily],
      {
        family: partnerFamily,
        owner: team.partner,
        art: partner.art,
        flavor: partnerPersona.method,
      },
    ),
    card(
      `crew-${team.lead}-${allegiance}`,
      crew.name,
      'fighter',
      'crew',
      [
        unit(2, 2),
        unit(2, 3, summon(crew.name, 1, 1)),
        unit(3, 3, summon(crew.captain, 2, 2)),
      ],
      { owner: team.lead, flavor: `Led by ${crew.captain}.` },
    ),
  ]
  if (team.bond) {
    cards.push(
      card(
        `bond-${team.partner}`,
        `${partner.alias}'s Promise`,
        'move',
        'bond',
        [
          move(heal(3), mend(2)),
          move(heal(3), guard(2), mend(3)),
          move(heal(2, 'allies'), mend(4), draw(1)),
        ],
        { owner: team.partner, art: partner.art, flavor: partnerArc.romance },
      ),
    )
  }
  return cards
}

const SPECIAL_COPIES: Record<VtCard['tier'], number> = {
  basic: 0,
  lead: 0,
  partner: 0,
  crew: 2,
  bond: 1,
}

function specialCopies(found: VtCard): number {
  if (found.tier === 'crew' || found.tier === 'bond')
    return SPECIAL_COPIES[found.tier]
  if (found.id.startsWith('sig-') && found.tier === 'lead') return 2
  if (found.tier === 'partner' && found.kind === 'fighter') return 2
  return 1
}

/** Ten basic cards (duplicates allowed) plus ten specials, one of them the
 * partner's bond card when the bond has been earned. */
export function vtStarterDeck(team: VtTeam): {
  cards: VtCard[]
  deck: string[]
} {
  const basics = vtBasicCards(team.allegiance)
  const specials = vtTeamCards(team)
  const deck: string[] = []
  for (const found of basics)
    for (let i = 0; i < (BASIC_COPIES[found.id] ?? 0); i++) deck.push(found.id)
  for (const found of specials)
    for (let i = 0; i < specialCopies(found); i++) deck.push(found.id)
  while (deck.length < VT_DECK_SIZE) deck.push('basic-brace')
  return { cards: [...basics, ...specials], deck: deck.slice(0, VT_DECK_SIZE) }
}

const SCOPE_TEXT: Record<VtScope, string> = {
  target: 'the rival in this lane',
  lane: 'your fighter in this lane',
  adjacentFoes: 'rivals in neighboring lanes',
  allFoes: 'every rival fighter',
  allies: 'all your fighters',
  adjacentAllies: 'your fighters in neighboring lanes',
  weakestFoe: 'the weakest rival',
  strongestFoe: 'the strongest rival',
  randomFoe: 'a random rival',
  woundedAlly: 'your most wounded fighter',
}

export function vtEffectText(effect: VtEffect, fighter = false): string {
  const scope = (to: VtScope) =>
    fighter && to === 'lane'
      ? 'itself'
      : fighter && to === 'target'
        ? 'the rival across'
        : SCOPE_TEXT[to]
  switch (effect.do) {
    case 'damage':
      return effect.to === 'target' && !fighter
        ? `Deal ${effect.n} to the rival in this lane (or their leader if it is empty)`
        : `Deal ${effect.n} to ${scope(effect.to)}`
    case 'heal':
      return `Heal ${effect.n} on ${scope(effect.to)}`
    case 'guard':
      return `Give ${scope(effect.to)} ${effect.n} guard`
    case 'power':
      return `Give ${scope(effect.to)} +${effect.n} attack`
    case 'stun':
      return `Stun ${scope(effect.to)}`
    case 'leader':
      return `Hit the rival leader for ${effect.n}`
    case 'mend':
      return `Your leader recovers ${effect.n}`
    case 'draw':
      return `Draw ${effect.n}`
    case 'promote':
      return effect.n === 1
        ? 'Evolve another card in your hand'
        : `Evolve ${effect.n} other cards in your hand`
    case 'summon':
      return `Call ${effect.name} (${effect.attack}/${effect.hp}) to the nearest empty lane`
  }
}

export function vtStageOf(found: VtCard, level: VtLevel): VtStage {
  return found.stages[level - 1]!
}

export function vtStageText(found: VtCard, level: VtLevel): string {
  const stage = vtStageOf(found, level)
  const fighter = found.kind === 'fighter'
  const parts = stage.effects.map((effect) => vtEffectText(effect, fighter))
  if (fighter && parts.length) return `Arrives: ${parts.join('. ')}.`
  return parts.length ? `${parts.join('. ')}.` : ''
}
