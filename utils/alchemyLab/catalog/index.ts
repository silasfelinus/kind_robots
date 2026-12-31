import type { Collection, CollectionSeed, Element } from '../types'
import { ABSURD } from './absurd'
import { CIVILIZATION } from './civilization'
import { COSMIC } from './cosmic'
import { COSMOS } from './cosmos'
import { FAUNA } from './fauna'
import { FLORA } from './flora'
import { INVENTION } from './invention'
import { MAGIC } from './magic'
import { MIND } from './mind'
import { PRIMORDIAL } from './primordial'

export const SHELVES_PER_ALCOVE = 5
export const GLOBES_PER_SHELF = 6
export const GLOBES_PER_ALCOVE = SHELVES_PER_ALCOVE * GLOBES_PER_SHELF

/**
 * The order of the collections and of the elements inside each one is the
 * permanent shelf order. Never move or remove an entry: a player's globes
 * would change places. New elements belong in new collections.
 */
export const COLLECTION_SEEDS: readonly CollectionSeed[] = [
  {
    id: 'primordial',
    name: 'Primordial Elements',
    hint: 'the raw stuff everything is made of',
    elements: PRIMORDIAL,
  },
  {
    id: 'cosmos',
    name: 'Earth & Cosmos',
    hint: 'the landscape, or what hangs above it',
    elements: COSMOS,
  },
  {
    id: 'flora',
    name: 'Flora & Fungi',
    hint: 'something that grows',
    elements: FLORA,
  },
  {
    id: 'fauna',
    name: 'Fauna',
    hint: 'something with a pulse and an appetite',
    elements: FAUNA,
  },
  {
    id: 'civilization',
    name: 'Civilization',
    hint: 'people, and what they built or baked',
    elements: CIVILIZATION,
  },
  {
    id: 'invention',
    name: 'Invention',
    hint: 'something clever somebody made',
    elements: INVENTION,
  },
  {
    id: 'mind',
    name: 'Mind & Culture',
    hint: 'something you feel, think or perform',
    elements: MIND,
  },
  {
    id: 'magic',
    name: 'Magic & Mythology',
    hint: 'something out of an old tale',
    elements: MAGIC,
  },
  {
    id: 'absurd',
    name: 'Pop Culture & Absurdity',
    hint: 'something ridiculous',
    elements: ABSURD,
  },
  {
    id: 'cosmic',
    name: 'Cosmic Secrets',
    hint: 'something nobody was supposed to know',
    elements: COSMIC,
  },
]

export const STARTERS = ['earth', 'air', 'fire', 'water'] as const

export function shelveCollections(seeds: readonly CollectionSeed[]): {
  collections: Collection[]
  elements: Element[]
} {
  const starters = new Set<string>(STARTERS)
  const collections = seeds.map((seed, alcove): Collection => ({
    id: seed.id,
    name: seed.name,
    hint: seed.hint,
    alcove,
    elementIds: seed.elements.map(({ id }) => id),
  }))
  const elements = seeds.flatMap((seed, alcove) =>
    seed.elements.map(({ from, tags, ...rest }, place): Element => ({
      ...rest,
      recipes: from,
      tags: tags ?? [],
      starter: starters.has(rest.id),
      collection: seed.id,
      slot: alcove * GLOBES_PER_ALCOVE + place,
      alcove,
      row: Math.floor(place / GLOBES_PER_SHELF),
      column: place % GLOBES_PER_SHELF,
    })),
  )
  return { collections, elements }
}

const shelved = shelveCollections(COLLECTION_SEEDS)

export const COLLECTIONS: readonly Collection[] = shelved.collections
export const ELEMENTS: readonly Element[] = shelved.elements
