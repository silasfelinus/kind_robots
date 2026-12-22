import { cardById, type CardDefinition, type OngoingEffect } from './cards'
import { POWER_CARDS, powerLimit, type PowerId } from './powers'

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

const powerIndex = new Map(POWER_CARDS.map((card) => [card.id, card]))

export function ongoingCard(id: string): OngoingCard {
  const card = powerIndex.get(id) ?? cardById(id)
  if (!card || card.timing === 'instant') throw new Error('Not an ongoing card')
  return card
}

export function slotTitle(id: string): string {
  return powerIndex.get(id)?.title ?? cardById(id)?.title ?? id
}

export function affectedColor(slot: ActiveEffect): Color {
  return (
    ongoingCard(slot.cardId).effect.scope === 'self' ? slot.owner : -slot.owner
  ) as Color
}

// How many copies of one effect add something. Past that, another copy would
// change nothing, so it cannot be taken. The number of effects is unlimited.
export function stackLimit(effect: OngoingEffect): number {
  if (effect.kind === 'power') return powerLimit(effect.power)
  return effect.kind === 'grant-movement' ? 3 : 1
}

export type StackedEffect = { effect: OngoingEffect; level: number }

export type SideRules = {
  effects: readonly StackedEffect[]
  power: (id: PowerId) => number
}

type CompiledRules = Record<Color, SideRules> & { powered: boolean }

const compiled = new WeakMap<readonly ActiveEffect[], CompiledRules>()

function compileSide(
  slots: readonly ActiveEffect[],
  color: Color,
): SideRules & { powered: boolean } {
  const stacks = new Map<string, StackedEffect>()
  for (const slot of slots) {
    if (affectedColor(slot) !== color) continue
    const { ruleKey, effect } = ongoingCard(slot.cardId)
    const level = Math.min(
      (stacks.get(ruleKey)?.level ?? 0) + 1,
      stackLimit(effect),
    )
    stacks.set(ruleKey, { effect, level })
  }
  const effects = [...stacks.values()]
  return {
    effects,
    power: (id) => stacks.get('power:' + id)?.level ?? 0,
    powered: effects.some(({ effect }) => effect.kind === 'power'),
  }
}

// Slot lists are replaced, never edited, so each list is compiled once.
export function compileRules(slots: readonly ActiveEffect[]): CompiledRules {
  let rules = compiled.get(slots)
  if (!rules) {
    const white = compileSide(slots, 1)
    const black = compileSide(slots, -1)
    rules = { 1: white, [-1]: black, powered: white.powered || black.powered }
    compiled.set(slots, rules)
  }
  return rules
}

export function stackLevel(
  slots: readonly ActiveEffect[],
  affected: Color,
  ruleKey: string,
): number {
  return slots.filter(
    (slot) =>
      affectedColor(slot) === affected &&
      ongoingCard(slot.cardId).ruleKey === ruleKey,
  ).length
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
  keep: number | 'all',
): ActiveEffect[] | null {
  const card = ongoingCard(cardId)
  const affected = (card.effect.scope === 'self' ? owner : -owner) as Color
  const landed: ActiveEffect = {
    instanceId,
    cardId,
    owner,
    installedPly: ply,
    expiresPly: null,
    source: 'chaos',
  }
  if (keep === 'all')
    return scenarioHasRule(scenario, card) ||
      stackLevel(slots, affected, card.ruleKey) >= stackLimit(card.effect)
      ? null
      : [...slots, landed]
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
  return [...staying, landed]
}

export function installEffect(
  slots: readonly ActiveEffect[],
  owner: Color,
  ply: number,
  instanceId: string,
  cardId: string,
  scenario: Scenario | null,
  replaceId?: string,
  stacking = false,
): { slots: ActiveEffect[]; retired: ActiveEffect[] } {
  const card = ongoingCard(cardId)
  if (!instanceId || slots.some((slot) => slot.instanceId === instanceId)) {
    throw new Error('Duplicate active instance')
  }
  const affected = (card.effect.scope === 'self' ? owner : -owner) as Color
  if (scenarioHasRule(scenario, card)) {
    throw new Error('Scenario already applies this rule')
  }
  const played: ActiveEffect = {
    instanceId,
    cardId,
    owner,
    installedPly: ply,
    expiresPly: card.duration === 'until-owner-next-start' ? ply + 2 : null,
  }
  if (stacking) {
    if (
      replaceId !== undefined ||
      stackLevel(slots, affected, card.ruleKey) >= stackLimit(card.effect)
    )
      throw new Error('This effect cannot stack further')
    return { slots: [...slots, played], retired: [] }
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
    slots: [...slots.filter((slot) => slot !== replacement), played],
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
