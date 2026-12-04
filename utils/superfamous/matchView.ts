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
  sfRelationshipLevel,
  sfRolePoints,
  type SfCardKind,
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
