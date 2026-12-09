import { COMPETITIVE_FAMILIES } from './delveCatalog'
import {
  deckEngine,
  MAX_RESOURCE,
  type CardFamily,
  type CardKind,
  type DeckState,
} from './deckEngine'
import {
  V6_CREW,
  V6_DECK_CAP,
  V6_STAPLES,
  V6_MERCHANT,
  V6_MAGIC_ITEMS,
  type CrewClass,
  type V6CardKind,
} from './v6Catalog'

export const V6_CLASSES = ['muscle', 'magic', 'support', 'wildcard'] as const
export type ClassOffers = Record<CrewClass, string[]>

export function v6Delver(id: string) {
  const delver = V6_CREW.find((entry) => entry.id === id)
  if (!delver) throw new Error('Unknown v6 crew member: ' + id)
  return delver
}

export function dealClassOffers(
  seats: number,
  shuffle: (ids: string[]) => string[],
): ClassOffers[] {
  if (!Number.isInteger(seats) || seats < 2 || seats > 4)
    throw new Error('Invalid crew draft seats.')
  const offers = Array.from({ length: seats }, (): ClassOffers => ({
    muscle: [],
    magic: [],
    support: [],
    wildcard: [],
  }))
  for (const crewClass of V6_CLASSES) {
    const pool = shuffle(
      V6_CREW.filter((entry) => entry.crewClass === crewClass).map(
        (entry) => entry.id,
      ),
    )
    const seatOrder = shuffle(offers.map((_, index) => String(index)))
    for (let i = 0; i < Math.min(pool.length, 4 * seats); i++) {
      const seat = Number(seatOrder[i % seats])
      offers[seat]![crewClass].push(pool[i]!)
    }
  }
  return offers
}

export function availableCrew(offers: ClassOffers, picked: readonly string[]) {
  const classes = new Set(picked.map((id) => v6Delver(id).crewClass))
  return V6_CLASSES.filter((crewClass) => !classes.has(crewClass)).flatMap(
    (crewClass) => offers[crewClass],
  )
}

export function v6Starter(crew: readonly string[]): string[] {
  if (
    crew.length !== V6_CLASSES.length ||
    new Set(crew.map((id) => v6Delver(id).crewClass)).size !== V6_CLASSES.length
  )
    throw new Error('Choose one delver from each class.')
  const cards = crew.flatMap((id) => v6Delver(id).starter)
  if (cards.length > V6_DECK_CAP) throw new Error('Starter exceeds deck cap.')
  return cards
}

const cardKind: Record<V6CardKind, CardKind> = {
  weapon: 'attack',
  coin: 'treasure',
  spell: 'utility',
  gear: 'equipment',
  'magic-item': 'equipment',
}

const starters = [
  ...Object.values(V6_STAPLES),
  ...V6_CREW.map((delver) => delver.signature),
]

export const V6_STARTER_FAMILIES: CardFamily[] = starters.map(toFamily)

function toFamily(card: (typeof starters)[number]): CardFamily {
  const tier = (level: number) => ({
    name: card.name + (level === 1 ? '' : level === 2 ? ' II' : ' III'),
    artKey: card.artKey,
    effects: card.effects.map((effect) => ({
      resource: effect.resource,
      amount: Math.min(20, effect.amount + level - 1),
    })),
  })
  return {
    id: card.id,
    kind: cardKind[card.kind],
    cost: card.cost,
    tiers: [tier(1), tier(2), tier(3)],
  }
}

export const V6_BASIC_SHOP = [V6_STAPLES.muscle.id, V6_STAPLES.support.id]
export const v6Card = (id: string) =>
  [...starters, ...V6_MERCHANT, ...V6_MAGIC_ITEMS].find(
    (card) => card.id === id,
  )

export const V6_PLAYABLE_FAMILIES = [
  ...COMPETITIVE_FAMILIES,
  ...V6_STARTER_FAMILIES,
  ...V6_MERCHANT.map(toFamily),
  ...V6_MAGIC_ITEMS.map(toFamily),
]

export const v6Deck = deckEngine(V6_PLAYABLE_FAMILIES, {
  maxDeckSize: V6_DECK_CAP,
  freeOrder: true,
  spellEffects: Object.fromEntries(
    V6_MERCHANT.flatMap((card) => (card.spell ? [[card.id, card.spell]] : [])),
  ),
  extraFreeKinds: ['attack', 'equipment', 'defense'],
})

function trigger(family: string) {
  const kind = V6_PLAYABLE_FAMILIES.find((entry) => entry.id === family)?.kind
  switch (kind) {
    case 'attack':
      return 'first-weapon'
    case 'treasure':
      return 'first-coin'
    case 'equipment':
    case 'defense':
      return 'first-gear'
    case 'trophy':
      return 'first-trophy'
    default:
      return 'first-spell'
  }
}

export function playV6CrewCard(
  before: DeckState,
  id: string,
  crew: readonly string[],
): DeckState {
  const card = before.zones.hand.find((entry) => entry.id === id)
  const after = v6Deck.play(before, id)
  if (!card) return after
  const kind = trigger(card.family)
  if (before.zones.played.some((entry) => trigger(entry.family) === kind))
    return after
  for (const delver of crew.map(v6Delver)) {
    const key = delver.passive.key
    for (const resource of ['attack', 'guard', 'gold'] as const) {
      if (key === kind + '-' + resource)
        after[resource] = Math.min(
          MAX_RESOURCE,
          after[resource] + delver.passive.amount,
        )
    }
  }
  v6Deck.assertValid(after)
  return after
}
