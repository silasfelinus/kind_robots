import type { SfAttributeId } from './deck'

export type SfPlayRoleId = 'sidekick' | 'love' | 'nemesis'

export const SF_PLAY_ROLES: SfPlayRoleId[] = ['sidekick', 'love', 'nemesis']

export const SF_PLAY_ROLE_NAMES: Record<SfPlayRoleId, string> = {
  sidekick: 'Sidekick',
  love: 'Love Interest',
  nemesis: 'Nemesis',
}

export type SfEffect =
  | { kind: 'tie'; scope: 'own' | 'any'; priority?: number }
  | { kind: 'reroll'; uses: number }
  | { kind: 'armor-back'; when: 'loss' | 'always'; uses?: number }
  | { kind: 'day-job'; extra: number }
  | { kind: 'refund'; tokens: number }
  | { kind: 'media'; extra: number }
  | { kind: 'bonus'; amount: number }
  | { kind: 'rival'; renown: number; armor: number }

const SIDEKICKS: Record<SfAttributeId, [SfEffect, SfEffect, SfEffect]> = {
  strength: [
    { kind: 'tie', scope: 'own' },
    { kind: 'tie', scope: 'any' },
    { kind: 'tie', scope: 'any', priority: 2 },
  ],
  psychic: [
    { kind: 'reroll', uses: 1 },
    { kind: 'reroll', uses: 2 },
    { kind: 'reroll', uses: 3 },
  ],
  magic: [
    { kind: 'armor-back', when: 'loss' },
    { kind: 'armor-back', when: 'always' },
    { kind: 'armor-back', when: 'always', uses: 2 },
  ],
  intellect: [
    { kind: 'day-job', extra: 1 },
    { kind: 'day-job', extra: 2 },
    { kind: 'day-job', extra: 3 },
  ],
  agility: [
    { kind: 'refund', tokens: 1 },
    { kind: 'refund', tokens: 2 },
    { kind: 'refund', tokens: 3 },
  ],
  rizz: [
    { kind: 'media', extra: 1 },
    { kind: 'media', extra: 2 },
    { kind: 'media', extra: 3 },
  ],
}

export function sfRoleEffect(
  attribute: SfAttributeId,
  role: SfPlayRoleId,
  reinforced: boolean | 1 | 2 | 3,
): SfEffect {
  const level =
    typeof reinforced === 'boolean' ? (reinforced ? 2 : 1) : reinforced
  if (role === 'sidekick') return SIDEKICKS[attribute][level - 1]!
  if (role === 'love') return { kind: 'bonus', amount: level }
  return { kind: 'rival', renown: level + 1, armor: level - 1 }
}

export const sfAttributeLabel = (attribute: SfAttributeId): string =>
  attribute.charAt(0).toUpperCase() + attribute.slice(1)

const count = (value: number) =>
  value === 1 ? 'one' : value === 2 ? 'two' : 'three'

export function sfEffectText(
  effect: SfEffect,
  attribute: SfAttributeId,
): string {
  const name = sfAttributeLabel(attribute)
  switch (effect.kind) {
    case 'tie':
      return effect.scope === 'own'
        ? `Win tied showdowns on ${name} cards.`
        : effect.priority === 2
          ? 'Win tied showdowns, even against a lower-level tie breaker.'
          : 'Win every tied showdown.'
    case 'reroll':
      return effect.uses === 1
        ? 'Once a round, reroll a Clash die that shows 0 or 1.'
        : `${effect.uses} times a round, reroll a Clash die that shows 0 or 1.`
    case 'armor-back':
      return effect.when === 'loss'
        ? 'Once a round, Plot Armor you spend in a lost showdown comes back.'
        : effect.uses === 2
          ? 'Twice a round, Plot Armor you spend comes back, win or lose.'
          : 'Once a round, Plot Armor you spend comes back, win or lose.'
    case 'day-job':
      return `The Day Job pays you ${count(effect.extra)} extra ${effect.extra === 1 ? 'Credit' : 'Credits'}.`
    case 'refund':
      return effect.tokens === 1
        ? 'Lose a showdown and one of those tokens comes back next round.'
        : `Lose a showdown and up to ${count(effect.tokens)} of those tokens come back next round.`
    case 'media':
      return `Media cards pay you ${count(effect.extra)} more Renown.`
    case 'bonus':
      return `Add ${effect.amount} in showdowns on ${name} cards.`
    case 'rival':
      return effect.armor
        ? `Once a round, your Nemesis fights you on a ${name} card you bid on. Beat them for ${effect.renown} Renown and ${count(effect.armor)} Plot Armor.`
        : `Once a round, your Nemesis fights you on a ${name} card you bid on. Beat them for ${effect.renown} Renown.`
  }
}

export function sfRoleText(
  attribute: SfAttributeId,
  role: SfPlayRoleId,
  reinforced: boolean | 1 | 2 | 3,
): string {
  return sfEffectText(sfRoleEffect(attribute, role, reinforced), attribute)
}

export function sfPowerText(attribute: SfAttributeId, level: number): string {
  const name = sfAttributeLabel(attribute)
  if (level >= 3)
    return `Roll three Clash dice on ${name} cards and two on every other card. Keep the highest.`
  if (level === 2) return 'Roll two Clash dice on every card. Keep the higher.'
  return `Roll two Clash dice on ${name} cards. Keep the higher.`
}

export function sfPowerDice(level: number, own: boolean): number {
  if (level >= 3) return own ? 3 : 2
  if (level === 2) return 2
  return own ? 2 : 1
}
