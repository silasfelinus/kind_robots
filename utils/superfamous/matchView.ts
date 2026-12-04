import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_ATTRIBUTES,
  sfAttributeFor,
  sfNpc,
  type SfAttributeId,
} from './deck'
import {
  SF_PLAY_ROLE_NAMES,
  SF_PLAY_ROLES,
  sfPowerText,
  sfRoleText,
  type SfPlayRoleId,
} from './effects'
import {
  sfCard,
  sfFinaleThreshold,
  sfRelationshipLevel,
  sfRolePoints,
  sfSchemeThreshold,
  sfTier,
  type SfCard,
  type SfCardKind,
  type SfCardResult,
  type SfMatch,
  type SfSeat,
  type SfShowing,
  type SfTier,
} from './match'
import { SF_FORMS, sfFormArt } from './starter'

export const SF_CARD_KIND_NAMES: Record<SfCardKind, string> = {
  quest: 'Quest',
  training: 'Training',
  recruit: 'Role draw',
  media: 'Media',
  market: 'Market',
  scheme: 'Scheme',
  finale: 'Finale',
}

export const SF_ATTRIBUTE_ICONS: Record<SfAttributeId, string> = {
  strength: '💪',
  psychic: '🔮',
  magic: '✨',
  intellect: '🧠',
  agility: '🤸',
  rizz: '😎',
}

export const SF_TIER_NAMES: Record<SfTier, string> = {
  hero: 'Hero',
  antihero: 'Antihero',
  villain: 'Villain',
}

export function sfSeatArt(seat: SfSeat): string | null {
  if (!seat.signature) return null
  return sfFormArt(
    seat.signature,
    seat.form,
    seat.morality < 0 ? 'villain' : 'hero',
  ).url
}

export function sfSeatPlayer(match: SfMatch, index: number): string {
  const humans = match.seats
    .map((seat, at) => (seat.kind === 'human' ? at : -1))
    .filter((at) => at >= 0)
  const order = humans.indexOf(index)
  if (order < 0) return ''
  return humans.length === 1 ? 'You' : 'Player ' + (order + 1)
}

export function sfCount(count: number, one: string, many: string): string {
  return count + ' ' + (count === 1 ? one : many)
}

export function sfTokenCount(count: number): string {
  return sfCount(count, 'token', 'tokens')
}

export function sfSeatForm(seat: SfSeat): string {
  return SF_FORMS.find((form) => form.id === seat.form)?.name ?? ''
}

export function sfSeatPower(seat: SfSeat): string {
  return seat.signature
    ? sfPowerText(sfAttributeFor(seat.signature), seat.form)
    : ''
}

export function sfSeatLevels(
  seat: SfSeat,
): { id: SfAttributeId; name: string; level: number }[] {
  return SF_ATTRIBUTES.map((entry) => ({
    id: entry.id,
    name: entry.name,
    level: seat.attributes[entry.id],
  }))
    .filter((entry) => entry.level > 0)
    .sort((a, b) => b.level - a.level)
}

export interface SfRoleFace {
  role: SfPlayRoleId
  label: string
  signature: SignaturePowerId | null
  name: string
  art: string | null
  attribute: string
  effect: string
  reinforced: string
  strong: boolean
  level: 1 | 2 | 3
  points: number
}

export function sfRoleFace(
  signature: SignaturePowerId,
  role: SfPlayRoleId,
  strong = false,
  points = strong ? 1 : 0,
): SfRoleFace {
  const npc = sfNpc(signature)
  const level = sfRelationshipLevel(points)
  return {
    role,
    label: SF_PLAY_ROLE_NAMES[role],
    signature,
    name: role === 'nemesis' ? npc.villainAlias : npc.alias,
    art: npc.roles.find((entry) => entry.role.id === role)?.art ?? null,
    attribute:
      SF_ATTRIBUTES.find((entry) => entry.id === npc.attribute)?.name ?? '',
    effect: sfRoleText(npc.attribute, role, level),
    reinforced: sfRoleText(npc.attribute, role, level === 1 ? 2 : 3),
    strong: level > 1,
    level,
    points,
  }
}

export function sfSeatRoles(seat: SfSeat): SfRoleFace[] {
  return SF_PLAY_ROLES.map((role) => {
    const signature = seat.roles[role]
    if (signature)
      return sfRoleFace(signature, role, false, sfRolePoints(seat, role))
    return {
      role,
      label: SF_PLAY_ROLE_NAMES[role],
      signature: null,
      name: '',
      art: null,
      attribute: '',
      effect: '',
      reinforced: '',
      strong: false,
      level: 1,
      points: 0,
    }
  })
}

export function sfShowingParts(showing: SfShowing): string {
  const parts = [
    `${showing.tokens} ${showing.tokens === 1 ? 'token' : 'tokens'}`,
  ]
  if (showing.level) parts.push(`level ${showing.level}`)
  if (showing.armor) parts.push(`${showing.armor} Plot Armor`)
  if (showing.bonus) parts.push(`bonus ${showing.bonus}`)
  if (showing.dice.length)
    parts.push(
      showing.dice.length > 1
        ? `dice ${showing.dice.join(', ')}`
        : `die ${showing.dice[0]}`,
    )
  return parts.join(' + ')
}

export function sfMatStyle(cards: number): Record<string, string> {
  return {
    '--cols': String(cards),
    '--mid': String(cards <= 5 ? Math.max(1, cards) : Math.ceil(cards / 2)),
  }
}

export function sfSeatTone(index: number): Record<string, string> {
  return { '--seat': 'var(--sf-seat-' + (((index % 4) + 4) % 4) + ')' }
}

export interface SfSeatFace {
  index: number
  name: string
  player: string
  art: string | null
  renown: number
  form: number
  formName: string
  tier: SfTier
  tierName: string
  armor: number
  credits: number
  grudges: number
  levels: { id: SfAttributeId; name: string; level: number }[]
  roles: SfRoleFace[]
  sealed: boolean
  tone: Record<string, string>
}

export function sfSeatFace(match: SfMatch, index: number): SfSeatFace | null {
  const seat = match.seats[index]
  if (!seat) return null
  const player = sfSeatPlayer(match, index)
  const tier = sfTier(seat.morality)
  return {
    index,
    name: seat.name,
    player: player === seat.name ? '' : player,
    art: sfSeatArt(seat),
    renown: seat.renown,
    form: seat.form,
    formName: sfSeatForm(seat),
    tier,
    tierName: SF_TIER_NAMES[tier],
    armor: seat.armor,
    credits: seat.credits,
    grudges: seat.grudges,
    levels: sfSeatLevels(seat),
    roles: sfSeatRoles(seat),
    sealed: match.phase === 'bid' && Boolean(seat.bid),
    tone: sfSeatTone(index),
  }
}

export type SfPrizeIcon = 'fame' | 'coin' | 'shield' | 'level' | 'role' | 'team'

export interface SfPrize {
  icon: SfPrizeIcon
  text: string
}

export function sfCardPrizes(
  match: SfMatch,
  card: SfCard,
  need: number | null = null,
): SfPrize[] {
  if (card.kind === 'quest' || card.kind === 'media')
    return [{ icon: 'fame', text: String(card.renown) }]
  if (card.kind === 'market')
    return [
      { icon: 'coin', text: '3' },
      { icon: 'shield', text: '1' },
    ]
  if (card.kind === 'training') return [{ icon: 'level', text: 'Level up' }]
  if (card.kind === 'recruit')
    return [
      {
        icon: 'role',
        text: card.role ? SF_PLAY_ROLE_NAMES[card.role] : 'Friend',
      },
    ]
  const goal =
    need ??
    (card.kind === 'finale'
      ? sfFinaleThreshold(match)
      : sfSchemeThreshold(match))
  return [{ icon: 'team', text: 'Together: ' + goal }]
}

export interface SfResultLine {
  seat: number
  name: string
  player: string
  tone: Record<string, string>
  showing: SfShowing
  won: boolean
}

export interface SfResultFace {
  card: SfCard
  need: number | null
  stamp: string
  bad: boolean
  quiet: boolean
  winner: SfSeatFace | null
  lines: SfResultLine[]
  score: string
  notes: string[]
}

export function sfResultFace(
  match: SfMatch,
  result: SfCardResult,
): SfResultFace {
  const card = sfCard(match, result.card)
  const shared = result.need !== null
  const empty = result.showings.length === 0
  let stamp = 'Won'
  let bad = false
  if (shared) {
    const finale = card.kind === 'finale'
    bad = !result.success
    if (result.success) stamp = finale ? 'Villain stopped' : 'Thwarted'
    else stamp = finale ? 'The city falls' : 'Doom rises'
  } else if (empty) {
    bad = card.kind === 'quest'
    stamp = bad ? 'Nobody came' : 'No takers'
  } else if (result.tie) {
    bad = true
    stamp = 'Tie'
  } else if (result.winner === null) {
    bad = true
    stamp = 'Stopped'
  } else if (!result.contested) stamp = 'Claimed'
  return {
    card,
    need: result.need,
    stamp,
    bad,
    quiet: empty && !bad,
    winner: result.winner === null ? null : sfSeatFace(match, result.winner),
    lines: result.showings.map((showing) => ({
      seat: showing.seat,
      name: match.seats[showing.seat]?.name ?? '',
      player: sfSeatPlayer(match, showing.seat),
      tone: sfSeatTone(showing.seat),
      showing,
      won: shared
        ? Boolean(result.success) && result.runnersUp.includes(showing.seat)
        : result.winner === showing.seat,
    })),
    score: shared ? result.total + ' of ' + result.need : '',
    notes: result.notes,
  }
}
