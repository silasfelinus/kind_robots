import { cardById } from './cards'
import type { CardInstance } from './legalTurns'

export const HAND_SIZE = 3

export type CardPile = {
  deck: CardInstance[]
  discard: CardInstance[]
  rng: number
}

// Versioned 32-bit PRNG; rejection sampling avoids modulo bias.
function randomBelow(seed: number, bound: number): [number, number] {
  if (!Number.isInteger(bound) || bound < 1 || bound > 0x100000000) {
    throw new Error('Invalid random bound')
  }
  const limit = Math.floor(0x100000000 / bound) * bound
  let rng = seed >>> 0
  do {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
  } while (rng >= limit)
  return [rng % bound, rng]
}

export function shuffle(
  cards: readonly CardInstance[],
  seed: number,
): { cards: CardInstance[]; rng: number } {
  const result = [...cards]
  let rng = seed >>> 0
  for (let i = result.length - 1; i > 0; i--) {
    const [index, next] = randomBelow(rng, i + 1)
    rng = next
    ;[result[i], result[index]] = [result[index]!, result[i]!]
  }
  return { cards: result, rng }
}

export function createPile(
  ids: readonly string[],
  seed: number,
  prefix: string,
): CardPile {
  if (
    !Number.isSafeInteger(seed) ||
    !prefix ||
    ids.some((id) => !cardById(id))
  ) {
    throw new Error('Invalid pile configuration')
  }
  const result = shuffle(
    ids.map((cardId, index) => ({
      cardId,
      instanceId: prefix + ':' + index,
    })),
    seed,
  )
  return { deck: result.cards, discard: [], rng: result.rng }
}

export function drawOne(pile: CardPile): {
  pile: CardPile
  card: CardInstance | null
} {
  let { deck, discard, rng } = pile
  if (!deck.length && discard.length) {
    const shuffled = shuffle(discard, rng)
    deck = shuffled.cards
    discard = []
    rng = shuffled.rng
  }
  const [card, ...rest] = deck
  return { pile: { deck: rest, discard, rng }, card: card ?? null }
}

export function appendDiscard(
  pile: CardPile,
  cards: readonly CardInstance[],
): CardPile {
  return { ...pile, discard: [...pile.discard, ...cards] }
}

export type PrivateHand = CardPile & { hand: CardInstance[] }

export function refillHand(zone: PrivateHand): PrivateHand {
  let pile: CardPile = zone
  const hand = [...zone.hand]
  while (hand.length < HAND_SIZE) {
    const drawn = drawOne(pile)
    pile = drawn.pile
    if (!drawn.card) break
    hand.push(drawn.card)
  }
  return { ...pile, hand }
}

export function createPrivateHand(
  ids: readonly string[],
  seed: number,
  prefix: string,
): PrivateHand {
  return refillHand({ ...createPile(ids, seed, prefix), hand: [] })
}
