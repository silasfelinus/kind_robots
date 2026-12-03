import { identityFor } from '../cometAcademy/identityArcs'
import { PAINTED_EVT_SUPPORT_ART } from '../everyVillainTactics/revealArt'
import { vtArtId } from './artManifest'
import { vtGenericCards, vtSynergy } from './pools'
import type { PowerOriginId } from '../cometAcademy/specialPowers'
import {
  vtAffinity,
  vtCrewName,
  vtFighter,
  vtOrigin,
  vtPersona,
  VT_FAMILY_BY_AFFINITY,
} from './roster'
import type {
  VtAllegiance,
  VtBonus,
  VtCard,
  VtFamily,
  VtLevel,
  VtRole,
  VtStage,
  VtTeam,
} from './types'

export const VT_DECK_SIZE = 20
/** A lead and partner who share an origin play a thinner deck. */
export const VT_THIN_DECK_SIZE = 18
export const VT_BASIC_COUNT = 10
export const VT_SPECIAL_COUNT = 10

type Stages = [VtStage, VtStage, VtStage]
type Curve = [number, number, number]
type Bonuses = [VtBonus[], VtBonus[], VtBonus[]]

const none: Bonuses = [[], [], []]
const draw = (n: number): VtBonus => ({ do: 'draw', n })
const evolve = (n: number): VtBonus => ({ do: 'evolve', n })
const trim = (n: number): VtBonus => ({ do: 'trim', n })
const renown = (n: number): VtBonus => ({ do: 'renown', n })
const steal = (n: number): VtBonus => ({ do: 'steal', n })

function stages(power: Curve, bonus: Bonuses = none): Stages {
  return [
    { power: power[0], bonus: bonus[0] },
    { power: power[1], bonus: bonus[1] },
    { power: power[2], bonus: bonus[2] },
  ]
}

function card(
  id: string,
  name: string,
  role: VtRole,
  tier: VtCard['tier'],
  built: Stages,
  extra: Partial<VtCard> = {},
): VtCard {
  return {
    id,
    name,
    role,
    tier,
    art: null,
    flavor: '',
    stages: built,
    ...extra,
  }
}

export const VT_ROLE_LABEL: Record<VtRole, string> = {
  raid: 'Raid',
  guard: 'Guard',
  scheme: 'Scheme',
  monster: 'Monster',
  trick: 'Trick',
}

export const VT_ROLE_GLYPH: Record<VtRole, string> = {
  raid: '⚔',
  guard: '🛡',
  scheme: '✦',
  monster: '👹',
  trick: '✧',
}

export function vtBasicCards(allegiance: VtAllegiance): VtCard[] {
  return [
    card(
      'basic-haymaker',
      'Haymaker',
      'raid',
      'basic',
      stages([2, 3, 4], [[], [], [steal(1)]]),
      {
        flavor: 'Every fight starts with somebody swinging first.',
        artId: vtArtId('cards/basic-haymaker'),
      },
    ),
    card(
      'basic-brace',
      'Brace',
      'guard',
      'basic',
      stages([2, 3, 4], [[draw(1)], [draw(1)], [draw(1), evolve(1)]]),
      {
        flavor: 'Knees bent. Chin down. Hold the line.',
        artId: vtArtId('cards/basic-brace'),
      },
    ),
    card(
      'basic-legwork',
      allegiance === 'hero' ? 'Legwork' : 'Groundwork',
      'scheme',
      'basic',
      stages([2, 3, 4], [[], [], [renown(1)]]),
      {
        flavor:
          allegiance === 'hero'
            ? 'Knock on doors. Ask the second question.'
            : 'Every master plan starts with somebody casing the building.',
        artId: vtArtId(
          allegiance === 'hero'
            ? 'cards/basic-legwork'
            : 'cards/basic-groundwork',
        ),
      },
    ),
    card(
      'basic-study-hall',
      'Study Hall',
      'trick',
      'basic',
      stages(
        [0, 0, 0],
        [[draw(1)], [draw(1), evolve(1)], [trim(1), evolve(1)]],
      ),
      {
        flavor: 'An hour of quiet, a stack of notes, and one good idea.',
        artId: vtArtId('cards/basic-study-hall'),
      },
    ),
  ]
}

/** Each affinity family has a role and an evolution curve for its signature. */
export const VT_FAMILY_SIGNATURE: Record<
  VtFamily,
  { role: VtRole; stages: Stages }
> = {
  blaze: {
    role: 'raid',
    stages: stages([3, 4, 6], [[], [steal(1)], [steal(2)]]),
  },
  strike: {
    role: 'raid',
    stages: stages([4, 5, 6], [[], [], [renown(1), steal(1)]]),
  },
  glide: {
    role: 'scheme',
    stages: stages([3, 4, 5], [[draw(1)], [draw(1)], [draw(2)]]),
  },
  rally: {
    role: 'scheme',
    stages: stages([2, 3, 4], [[renown(1)], [renown(1)], [renown(2)]]),
  },
  bulwark: {
    role: 'guard',
    stages: stages([3, 5, 6], [[renown(1)], [renown(1)], [renown(1), draw(1)]]),
  },
  aegis: {
    role: 'guard',
    stages: stages([3, 4, 5], [[evolve(1)], [evolve(1)], [evolve(2)]]),
  },
  undertow: {
    role: 'monster',
    stages: stages([2, 3, 4], [[renown(1)], [renown(1)], [renown(2)]]),
  },
  analyze: {
    role: 'trick',
    stages: stages(
      [0, 0, 0],
      [[draw(2)], [draw(1), evolve(2)], [trim(1), evolve(2), draw(1)]],
    ),
  },
}

const ORIGIN_TRICK: Record<
  PowerOriginId,
  { name: string; role: VtRole; stages: Stages }
> = {
  accident: {
    name: 'Freak Accident',
    role: 'monster',
    stages: stages([2, 3, 5], [[], [renown(1)], [renown(1), steal(1)]]),
  },
  mutant: {
    name: 'Growth Spurt',
    role: 'trick',
    stages: stages([0, 0, 0], [[evolve(1)], [evolve(2)], [evolve(2), trim(1)]]),
  },
  tech: {
    name: 'Deploy Drone',
    role: 'scheme',
    stages: stages([2, 3, 5], [[], [draw(1)], [draw(1)]]),
  },
  magic: {
    name: 'Hex Circle',
    role: 'guard',
    stages: stages([2, 4, 5], [[steal(1)], [steal(1)], [steal(2)]]),
  },
  alien: {
    name: 'Orbital Drop',
    role: 'raid',
    stages: stages([3, 4, 5], [[], [draw(1)], [draw(1), steal(1)]]),
  },
  psychic: {
    name: 'Mind Lock',
    role: 'trick',
    stages: stages(
      [0, 0, 0],
      [[steal(1)], [steal(1), draw(1)], [steal(2), draw(1)]],
    ),
  },
}

function partnerStages(might: number, family: VtFamily): Stages {
  const base = 1 + Math.ceil(might / 2)
  const role = VT_FAMILY_SIGNATURE[family].role
  if (role === 'trick')
    return stages(
      [0, 0, 0],
      [[draw(1)], [draw(1), evolve(1)], [draw(2), evolve(1)]],
    )
  return stages([base, base + 1, base + 2], [[], [], [renown(1)]])
}

function partnerRole(family: VtFamily): VtRole {
  return VT_FAMILY_SIGNATURE[family].role
}

/** Extra power a bond duo gets when it teams up. */
export const VT_TEAM_UP_POWER = 2

/** Each partner family gives the duo its signature move. */
export const VT_TEAM_UP_MOVES: Record<
  VtFamily,
  { move: string; bonus: VtBonus[] }
> = {
  blaze: { move: 'Firestorm', bonus: [steal(2)] },
  strike: { move: 'Double Strike', bonus: [steal(1), renown(1)] },
  glide: { move: 'Sky Rescue', bonus: [draw(2)] },
  rally: { move: 'Crowd Goes Wild', bonus: [renown(2)] },
  bulwark: { move: 'Shield Wall', bonus: [draw(1), evolve(1)] },
  aegis: { move: 'Guardian Vow', bonus: [evolve(2)] },
  undertow: { move: 'Riptide Rendezvous', bonus: [steal(1), draw(1)] },
  analyze: { move: 'Perfect Plan', bonus: [trim(1), evolve(1)] },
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
  const signature = VT_FAMILY_SIGNATURE[lead.family]
  const partnerSignature = VT_FAMILY_SIGNATURE[partnerFamily]
  const cards: VtCard[] = [
    card(
      `sig-${team.lead}`,
      lead.power,
      signature.role,
      'lead',
      signature.stages,
      {
        family: lead.family,
        owner: team.lead,
        art: lead.art,
        flavor: leadPersona.method,
      },
    ),
    card(
      `origin-${team.lead}`,
      origin.name,
      origin.role,
      'lead',
      origin.stages,
      {
        owner: team.lead,
        art: lead.art,
        artId: vtArtId(`cards/origin-${vtOrigin(team.lead)}`),
        flavor: leadArc.backstory,
      },
    ),
    allegiance === 'hero'
      ? card(
          `finisher-${team.lead}-hero`,
          'The Hard Choice',
          'scheme',
          'lead',
          stages([4, 5, 7], [[renown(1)], [renown(1)], [renown(2)]]),
          { owner: team.lead, art: lead.art, flavor: leadArc.heroDecision },
        )
      : card(
          `finisher-${team.lead}-villain`,
          'The Master Plan',
          'raid',
          'lead',
          stages([4, 5, 7], [[steal(1)], [steal(1)], [steal(2)]]),
          { owner: team.lead, art: lead.art, flavor: leadArc.villainDecision },
        ),
    card(
      `partner-${team.partner}`,
      partner.alias,
      partnerRole(partnerFamily),
      'partner',
      partnerStages(partnerArc.student.stats.might, partnerFamily),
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
      partnerSignature.role,
      'partner',
      partnerSignature.stages,
      {
        family: partnerFamily,
        owner: team.partner,
        art: partner.art,
        flavor: partnerPersona.method,
      },
    ),
    allegiance === 'villain'
      ? card(
          `crew-${team.lead}-villain`,
          crew.name,
          'monster',
          'crew',
          stages([2, 3, 4], [[], [], [renown(1)]]),
          {
            owner: team.lead,
            artId: PAINTED_EVT_SUPPORT_ART[`${team.lead}:henchman`] ?? null,
            flavor: `Led by ${crew.captain}. Surprise!`,
          },
        )
      : card(
          `crew-${team.lead}-hero`,
          crew.name,
          'guard',
          'crew',
          stages([2, 3, 4], [[draw(1)], [draw(1)], [draw(1), renown(1)]]),
          {
            owner: team.lead,
            artId: vtArtId(`cards/crew-${vtOrigin(team.lead)}-hero`),
            flavor: `Led by ${crew.captain}.`,
          },
        ),
  ]
  if (team.bond) {
    const style = team.bondPath ?? 'romance'
    const kindred = vtSynergy(team).kindred !== null
    const move = VT_TEAM_UP_MOVES[partnerFamily]
    cards.push(
      card(
        `bond-${team.partner}`,
        style === 'romance'
          ? `${partner.alias}'s Promise`
          : `${partner.alias} Has Your Back`,
        'scheme',
        'bond',
        stages(
          [3, 4, 5],
          [[renown(1)], [renown(1), evolve(1)], [renown(2), evolve(1)]],
        ),
        {
          owner: team.partner,
          art: partner.art,
          artId: vtArtId(`teamups/${team.lead}--${team.partner}`),
          flavor:
            style === 'romance' ? partnerArc.romance : partnerArc.sidekick,
          teamUp: {
            partners: [
              `partner-${team.partner}`,
              `sig-${team.partner}`,
              `sig-${team.lead}`,
            ],
            move: kindred ? `Kindred ${move.move}` : move.move,
            style,
            bonus: kindred ? [...move.bonus, renown(1)] : move.bonus,
            boost: kindred ? 2 : 0,
          },
        },
      ),
    )
  }
  return cards
}

function specialCopies(found: VtCard): number {
  if (found.tier === 'crew') return 2
  if (found.tier === 'bond') return 1
  if (found.id.startsWith('sig-') && found.tier === 'lead') return 2
  if (found.tier === 'partner' && found.id.startsWith('partner-')) return 2
  return 1
}

/** Ten generic cards from the pairing's origin and affinity pools plus ten
 * specials, one of them the partner's bond card once it has been earned. A
 * shared origin thins it to eighteen with a joint card (see pools.ts). The
 * retired shared basics stay in the catalog so older saves still resolve. */
export function vtStarterDeck(team: VtTeam): {
  cards: VtCard[]
  deck: string[]
} {
  const generic = vtGenericCards(team)
  const specials = vtTeamCards(team)
  const deck: string[] = [...generic.deck]
  for (const found of specials)
    for (let i = 0; i < specialCopies(found); i++) deck.push(found.id)
  const size = generic.synergy.sameOrigin ? VT_THIN_DECK_SIZE : VT_DECK_SIZE
  while (deck.length < size) deck.push(generic.deck[0]!)
  return {
    cards: [...generic.cards, ...specials, ...vtBasicCards(team.allegiance)],
    deck: deck.slice(0, size),
  }
}

export function vtStageOf(found: VtCard, level: VtLevel): VtStage {
  return found.stages[level - 1]!
}

const WHEN: Record<VtRole, string> = {
  raid: 'If it lands',
  guard: 'If it blocks a raid',
  scheme: 'If the quest is met',
  monster: 'If the quest fails',
  trick: 'When revealed',
}

export function vtBonusText(bonus: VtBonus): string {
  switch (bonus.do) {
    case 'draw':
      return `draw ${bonus.n}`
    case 'evolve':
      return bonus.n === 1
        ? 'evolve a card in your hand'
        : `evolve ${bonus.n} cards in your hand`
    case 'trim':
      return bonus.n === 1
        ? 'trim your weakest card from the deck'
        : `trim your ${bonus.n} weakest cards from the deck`
    case 'renown':
      return `+${bonus.n} renown`
    case 'steal':
      return `steal ${bonus.n} renown`
  }
}

const ROLE_TEXT: Record<VtRole, (power: number) => string> = {
  raid: (power) => `Raid ${power}: knocks ${power} off the rival's scheme here`,
  guard: (power) => `Guard ${power}: blocks up to ${power} raid here`,
  scheme: (power) => `Scheme ${power}: works the quest`,
  monster: (power) => `Monster ${power}: the quest needs ${power} more`,
  trick: () => 'Trick',
}

export function vtTeamUpText(found: VtCard): string {
  if (!found.teamUp) return ''
  const bonus = found.teamUp.bonus.map(vtBonusText).join(', ')
  const power = VT_TEAM_UP_POWER + (found.teamUp.boost ?? 0)
  return `Team-up (${found.teamUp.style === 'romance' ? 'power couple' : 'best friends'}): on the same quest as your partner's card or your signature, the duo works any quest, gains +${power} and can't be raided. ${found.teamUp.move}: ${bonus}.`
}

export function vtStageText(found: VtCard, level: VtLevel): string {
  const stage = vtStageOf(found, level)
  const head = ROLE_TEXT[found.role](stage.power)
  if (!stage.bonus.length)
    return found.role === 'trick'
      ? 'Does nothing yet. Evolves when played.'
      : `${head}.`
  const bonus = stage.bonus.map(vtBonusText).join(', ')
  return found.role === 'trick'
    ? `${bonus.charAt(0).toUpperCase()}${bonus.slice(1)}.`
    : `${head}. ${WHEN[found.role]}: ${bonus}.`
}

export const VT_PAPERWORK_ID = 'campus-paperwork'
export const VT_MUMMY_ID = 'campus-mummy'

/** Cards a Graduation run can pick up on campus rather than from a fighter. */
export function vtCampusCards(): VtCard[] {
  return [
    card(
      VT_PAPERWORK_ID,
      'Paperwork',
      'trick',
      'basic',
      stages([0, 0, 0], [[], [draw(1)], [draw(1), evolve(1)]]),
      {
        flavor:
          'Form 27-B, in triplicate. It does nothing until someone files it.',
        artId: vtArtId('cards/campus-paperwork'),
      },
    ),
    card(
      VT_MUMMY_ID,
      'Museum Mummy',
      'monster',
      'crew',
      stages([3, 4, 5], [[], [renown(1)], [renown(2)]]),
      {
        flavor:
          'The campus museum mummy was a robot all along. It would like a hobby.',
        artId: vtArtId('cards/campus-mummy'),
      },
    ),
  ]
}
