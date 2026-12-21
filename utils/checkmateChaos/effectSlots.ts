import { cardById, type CardDefinition, type OngoingEffect } from './cards'

export type Color = 1 | -1
export type Scenario = 'alternate-destination' | 'pawn-after-move'
export type ActiveEffect = {
  instanceId: string
  cardId: string
  owner: Color
  installedPly: number
  expiresPly: number | null
  source?: 'chaos'
}

export const ACTIVE_LIMIT = 2

type OngoingCard = Extract<
  CardDefinition,
  { timing: 'temporary' | 'continuous' }
>

export function ongoingCard(id: string): OngoingCard {
  const card = cardById(id)
  if (!card || card.timing === 'instant') throw new Error('Not an ongoing card')
  return card
}

export function affectedColor(slot: ActiveEffect): Color {
  return (
    ongoingCard(slot.cardId).effect.scope === 'self' ? slot.owner : -slot.owner
  ) as Color
}

export function effectsFor(
  slots: readonly ActiveEffect[],
  color: Color,
): OngoingEffect[] {
  return slots
    .filter((slot) => affectedColor(slot) === color)
    .map((slot) => ongoingCard(slot.cardId).effect)
}

// Rules that land on the chaos clock sit beside played cards: they take no
// card slot and a card cannot replace them.
export function playedEffects(
  slots: readonly ActiveEffect[],
  owner: Color,
): ActiveEffect[] {
  return slots.filter((slot) => slot.owner === owner && slot.source !== 'chaos')
}

function scenarioHasRule(scenario: Scenario | null, card: OngoingCard) {
  return (
    (scenario === 'pawn-after-move' &&
      card.effect.kind === 'spawn-after-move') ||
    (scenario === 'alternate-destination' &&
      card.effect.kind === 'alternate-destination')
  )
}

export function installChaosEffect(
  slots: readonly ActiveEffect[],
  owner: Color,
  ply: number,
  instanceId: string,
  cardId: string,
  scenario: Scenario | null,
  keep: number,
): ActiveEffect[] | null {
  const card = ongoingCard(cardId)
  const affected = card.effect.scope === 'self' ? owner : -owner
  const held = slots.filter(
    (slot) => slot.owner === owner && slot.source === 'chaos',
  )
  const leaving = held.slice(0, Math.max(0, held.length - keep + 1))
  const staying = slots.filter((slot) => !leaving.includes(slot))
  if (
    scenarioHasRule(scenario, card) ||
    leaving.some((slot) => slot.cardId === cardId) ||
    staying.some(
      (slot) =>
        affectedColor(slot) === affected &&
        ongoingCard(slot.cardId).ruleKey === card.ruleKey,
    )
  )
    return null
  return [
    ...staying,
    {
      instanceId,
      cardId,
      owner,
      installedPly: ply,
      expiresPly: null,
      source: 'chaos',
    },
  ]
}

export function installEffect(
  slots: readonly ActiveEffect[],
  owner: Color,
  ply: number,
  instanceId: string,
  cardId: string,
  scenario: Scenario | null,
  replaceId?: string,
): { slots: ActiveEffect[]; retired: ActiveEffect[] } {
  const card = ongoingCard(cardId)
  if (!instanceId || slots.some((slot) => slot.instanceId === instanceId)) {
    throw new Error('Duplicate active instance')
  }
  const affected = card.effect.scope === 'self' ? owner : -owner
  if (scenarioHasRule(scenario, card)) {
    throw new Error('Scenario already applies this rule')
  }
  const duplicate = slots.find(
    (slot) =>
      affectedColor(slot) === affected &&
      ongoingCard(slot.cardId).ruleKey === card.ruleKey,
  )
  const owned = playedEffects(slots, owner)
  const replacement = owned.find((slot) => slot.instanceId === replaceId)
  if (
    (replaceId !== undefined && !replacement) ||
    (owned.length >= ACTIVE_LIMIT && !replacement) ||
    (duplicate && duplicate !== replacement) ||
    (replacement && owned.length < ACTIVE_LIMIT && duplicate !== replacement)
  ) {
    throw new Error('Invalid active effect replacement')
  }
  return {
    slots: [
      ...slots.filter((slot) => slot !== replacement),
      {
        instanceId,
        cardId,
        owner,
        installedPly: ply,
        expiresPly: card.duration === 'until-owner-next-start' ? ply + 2 : null,
      },
    ],
    retired: replacement ? [replacement] : [],
  }
}

export function retireEffect(
  slots: readonly ActiveEffect[],
  actor: Color,
  instanceId: string,
  filter?: 'temporary' | 'continuous',
): { slots: ActiveEffect[]; retired: ActiveEffect[] } {
  const target = slots.find((slot) => slot.instanceId === instanceId)
  if (
    !target ||
    target.owner === actor ||
    (filter && ongoingCard(target.cardId).timing !== filter)
  ) {
    throw new Error('Invalid opposing effect')
  }
  return {
    slots: slots.filter((slot) => slot !== target),
    retired: [target],
  }
}

export function expireEffects(
  slots: readonly ActiveEffect[],
  ply: number,
): { slots: ActiveEffect[]; retired: ActiveEffect[] } {
  const expired = (slot: ActiveEffect) =>
    slot.expiresPly !== null && slot.expiresPly <= ply
  return {
    slots: slots.filter((slot) => !expired(slot)),
    retired: slots.filter(expired),
  }
}
