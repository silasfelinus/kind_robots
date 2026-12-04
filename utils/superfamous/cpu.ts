import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { sfAttributeFor } from './deck'
import { SF_PLAY_ROLES } from './effects'
import {
  SF_ARMOR_PRICE,
  sfCanReinforceRole,
  sfRizzLeft,
  sfRolePoints,
  sfCard,
  sfChoose,
  sfEdge,
  sfEmptyBid,
  sfRandom,
  sfSchemeThreshold,
  sfSubmitBid,
  sfTier,
  sfTokensFor,
  type SfBid,
  type SfCard,
  type SfMatch,
  type SfSeat,
} from './match'

export const SF_CPU_WIDE = 0.4

function lean(seat: SfSeat): number {
  const text = seat.signature ?? ''
  let total = 0
  for (let n = 0; n < text.length; n += 1) total += text.charCodeAt(n)
  return total % 3
}

function worth(match: SfMatch, index: number, card: SfCard): number {
  const seat = match.seats[index]!
  const edge = sfEdge(match, index, card.id)
  const strong = 1 + 0.2 * (edge.level + edge.bonus)
  const rival = edge.rival ? 4 : 0
  switch (card.kind) {
    case 'quest':
      return card.renown * 3 * strong + rival
    case 'media':
      return 6 * strong + rival
    case 'training': {
      if (!card.attribute) return 0
      const level = seat.attributes[card.attribute]
      if (level >= 5) return 1
      const lead = seat.signature
        ? sfAttributeFor(seat.signature) === card.attribute
        : false
      return (lead ? 8 : level > 0 ? 6 : 4) * strong + rival
    }
    case 'recruit':
      return (card.role && !seat.roles[card.role] ? 7 : 1.5) * strong + rival
    case 'market':
      return (seat.credits < 2 ? 6 : 4) * strong + rival
    case 'scheme':
      return 3 + match.doom * 0.5 + lean(seat) * 1.5
    case 'finale':
      return sfTier(seat.morality) === 'villain' ? 0 : 14
  }
}

export function sfCpuBid(match: SfMatch, index: number): SfBid {
  const seat = match.seats[index]!
  const bid = sfEmptyBid()
  let tokens = sfTokensFor(match, index)
  const open = SF_PLAY_ROLES.filter((role) => sfCanReinforceRole(seat, role))
  for (const role of open) {
    const points = Math.min(sfRizzLeft(seat, bid), 3 - sfRolePoints(seat, role))
    if (points > 0) bid.rolePoints[role] = points
  }
  const ranked = match.board
    .map((id) => sfCard(match, id))
    .map((card) => ({
      card,
      score: worth(match, index, card) * (0.6 + 0.8 * sfRandom(match)),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
  const wide = sfRandom(match) < SF_CPU_WIDE
  const most = wide ? ranked.length : Math.max(1, Math.round(tokens / 2))
  const chosen: SfCard[] = []
  for (const { card } of ranked) {
    if (chosen.length >= most) break
    if (tokens < card.min) continue
    bid.tokens[card.id] = card.min
    tokens -= card.min
    chosen.push(card)
  }
  const scheme = chosen.find((card) => card.kind === 'scheme')
  const share = Math.ceil(sfSchemeThreshold(match) / 2)
  while (scheme && tokens > 0 && bid.tokens[scheme.id]! < share) {
    bid.tokens[scheme.id] = bid.tokens[scheme.id]! + 1
    tokens -= 1
  }
  const keep = seat.credits < 2 && sfRandom(match) < 0.35 ? 1 : 0
  while (tokens > keep && chosen.length) {
    const roll = sfRandom(match)
    const target = chosen[Math.floor(roll * roll * chosen.length)]!
    bid.tokens[target.id] = (bid.tokens[target.id] ?? 0) + 1
    tokens -= 1
  }
  if (!chosen.length) return bid
  if (seat.credits >= SF_ARMOR_PRICE && seat.armor < 2 && sfRandom(match) < 0.5)
    bid.buyArmor = 1
  const armor = seat.armor + bid.buyArmor
  const finale = chosen.find((card) => card.kind === 'finale')
  if (finale && armor > 0) bid.armor[finale.id] = armor
  else if (armor > 0 && sfRandom(match) < 0.2 + match.round * 0.05)
    bid.armor[chosen[0]!.id] = 1
  return bid
}

function recruitChoice(
  match: SfMatch,
  seat: SfSeat,
  options: SignaturePowerId[],
): SignaturePowerId {
  let best = options[0]!
  let level = -1
  for (const option of options) {
    const attribute = sfAttributeFor(option)
    if (seat.attributes[attribute] > level) {
      level = seat.attributes[attribute]
      best = option
    }
  }
  return sfRandom(match) < 0.2 ? options[0]! : best
}

export function sfCpuAct(match: SfMatch): void {
  if (match.phase === 'bid') {
    match.seats.forEach((seat, index) => {
      if (seat.kind !== 'cpu' || seat.bid) return
      const error = sfSubmitBid(match, index, sfCpuBid(match, index))
      if (error) sfSubmitBid(match, index, sfEmptyBid())
    })
    return
  }
  if (match.phase !== 'reveal') return
  for (let at = match.pending.length - 1; at >= 0; at -= 1) {
    const pending = match.pending[at]!
    const seat = match.seats[pending.seat]!
    if (seat.kind !== 'cpu') continue
    if (pending.kind === 'recruit') {
      sfChoose(match, at, recruitChoice(match, seat, pending.options))
      continue
    }
    if (pending.kind === 'training') {
      const lead = seat.signature ? sfAttributeFor(seat.signature) : null
      sfChoose(
        match,
        at,
        pending.options.find((entry) => entry === lead) ?? pending.options[0]!,
      )
      continue
    }
    const style = lean(seat)
    const ruthless =
      style === 1 || (style === 2 && seat.credits < SF_ARMOR_PRICE)
    sfChoose(match, at, ruthless ? 'ruthless' : 'heroic')
  }
}
