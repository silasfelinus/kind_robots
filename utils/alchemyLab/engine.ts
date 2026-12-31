// The recipe engine. Two ingredients in, one answer out, always the same one.
import { ELEMENTS } from './catalog'
import { failureLine } from './failures'
import type { Element, PairKey } from './types'

export function pairKey(first: string, second: string): PairKey {
  return first < second ? `${first}+${second}` : `${second}+${first}`
}

export function splitPair(key: PairKey): [string, string] | null {
  const parts = key.split('+')
  return parts.length === 2 && parts[0] && parts[1]
    ? [parts[0], parts[1]]
    : null
}

export interface RecipeBook {
  elements: readonly Element[]
  byId: ReadonlyMap<string, Element>
  /** Which element a pair makes. A pair never makes more than one. */
  results: ReadonlyMap<PairKey, string>
}

/** Where two elements claim the same pair the first keeps it; graph.ts reports it. */
export function openBook(elements: readonly Element[]): RecipeBook {
  const results = new Map<PairKey, string>()
  for (const element of elements)
    for (const [first, second] of element.recipes) {
      const key = pairKey(first, second)
      if (!results.has(key)) results.set(key, element.id)
    }
  return {
    elements,
    byId: new Map(elements.map((element) => [element.id, element])),
    results,
  }
}

export const BOOK: RecipeBook = openBook(ELEMENTS)

export const elementOf = (id: string): Element | null =>
  BOOK.byId.get(id) ?? null

export type MixResult =
  /** A globe that was not on the shelf before. */
  | { kind: 'discovery'; element: string; pair: PairKey }
  /** A known globe, made in a way that was not in the grimoire yet. */
  | { kind: 'recipe'; element: string; pair: PairKey }
  | { kind: 'repeat'; element: string; pair: PairKey }
  /** Nothing happens, amusingly. */
  | { kind: 'nothing'; line: string; pair: PairKey }
  /** Not a fair question: no such globe, or one that has not been found. */
  | { kind: 'refused'; reason: 'unknown' | 'locked'; ingredient: string }

/** Never changes what it is given, and never uses an ingredient up. */
export function mix(
  first: string,
  second: string,
  found: ReadonlySet<string>,
  recipes: ReadonlySet<PairKey> = new Set(),
  book: RecipeBook = BOOK,
): MixResult {
  for (const ingredient of [first, second]) {
    const element = book.byId.get(ingredient)
    if (!element) return { kind: 'refused', reason: 'unknown', ingredient }
    if (!element.starter && !found.has(ingredient))
      return { kind: 'refused', reason: 'locked', ingredient }
  }
  const pair = pairKey(first, second)
  const made = book.results.get(pair)
  if (!made) return { kind: 'nothing', line: failureLine(pair, book), pair }
  if (!book.byId.get(made)?.starter && !found.has(made))
    return { kind: 'discovery', element: made, pair }
  return { kind: recipes.has(pair) ? 'repeat' : 'recipe', element: made, pair }
}
