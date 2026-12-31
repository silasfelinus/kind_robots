// Proves that a catalog can be finished before anybody has to try.
import { GLOBES_PER_ALCOVE } from './catalog'
import { openBook, pairKey, type RecipeBook } from './engine'
import type { Element } from './types'

/**
 * Everything that can be reached from the starters, in rounds. Round 0 is the
 * starters; round n holds whatever the rounds before it make possible.
 */
export function discoveryRounds(book: RecipeBook): string[][] {
  const reached = new Set(
    book.elements.filter(({ starter }) => starter).map(({ id }) => id),
  )
  const rounds = [[...reached]]
  for (;;) {
    const next = book.elements
      .filter(
        ({ id, recipes }) =>
          !reached.has(id) &&
          recipes.some(([a, b]) => reached.has(a) && reached.has(b)),
      )
      .map(({ id }) => id)
    if (!next.length) return rounds
    for (const id of next) reached.add(id)
    rounds.push(next)
  }
}

export function catalogProblems(elements: readonly Element[]): string[] {
  const problems: string[] = []
  const known = new Set<string>()
  const slots = new Map<number, string>()
  for (const { id, slot, alcove, row, column } of elements) {
    if (known.has(id)) problems.push(`${id}: the id is used twice`)
    known.add(id)
    const holder = slots.get(slot)
    if (holder)
      problems.push(`${id}: shares shelf place ${slot} with ${holder}`)
    slots.set(slot, id)
    if (slot !== alcove * GLOBES_PER_ALCOVE + row * 6 + column)
      problems.push(`${id}: shelf place ${slot} is not where it stands`)
  }
  const makers = new Map<string, string>()
  for (const element of elements) {
    if (element.starter && element.recipes.length)
      problems.push(`${element.id}: a starter has a recipe`)
    if (!element.starter && !element.recipes.length)
      problems.push(`${element.id}: nothing makes it`)
    if (!element.starter && !element.riddle.trim())
      problems.push(`${element.id}: has no riddle`)
    for (const [first, second] of element.recipes) {
      for (const ingredient of [first, second])
        if (!known.has(ingredient))
          problems.push(`${element.id}: needs ${ingredient}, which is not real`)
      if (first === element.id || second === element.id)
        problems.push(`${element.id}: needs itself`)
      const key = pairKey(first, second)
      const other = makers.get(key)
      if (other) problems.push(`${key}: makes both ${other} and ${element.id}`)
      makers.set(key, element.id)
    }
  }
  const reached = new Set(discoveryRounds(openBook(elements)).flat())
  for (const { id } of elements)
    if (!reached.has(id)) problems.push(`${id}: cannot be reached`)
  return problems
}
