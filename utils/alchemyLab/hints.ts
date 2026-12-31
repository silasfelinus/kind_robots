// Three optional steps for a place on the shelf that will not give up its
// globe: the kind of one ingredient, then its name, then the whole recipe.
import { COLLECTIONS } from './catalog'
import { BOOK, type RecipeBook } from './engine'

export type HintLevel = 0 | 1 | 2 | 3

export interface Hint {
  level: Exclude<HintLevel, 0>
  text: string
  /** Ingredients named so far. */
  ingredients: string[]
}

/**
 * The recipe the hints talk about: one the player can mix right now if there
 * is one, else one they hold half of, else the one the riddle describes. The
 * earliest recipe wins a tie, since that is the riddle's own.
 */
export function hintedRecipe(
  id: string,
  found: ReadonlySet<string>,
  book: RecipeBook = BOOK,
): [string, string] | null {
  const recipes = book.byId.get(id)?.recipes ?? []
  const held = (recipe: readonly string[]) =>
    recipe.filter((ingredient) => found.has(ingredient)).length
  let best: [string, string] | null = null
  for (const recipe of recipes)
    if (!best || held(recipe) > held(best)) best = recipe
  return best
}

/**
 * Hints stay about the recipe the first one was given for, so a second hint
 * never contradicts the first after a new discovery.
 */
export function hintsFor(
  recipe: readonly [string, string],
  level: HintLevel,
  book: RecipeBook = BOOK,
): Hint[] {
  const [first, second] = recipe
  const name = (id: string) => book.byId.get(id)?.name ?? id
  const kind =
    COLLECTIONS.find(({ id }) => id === book.byId.get(second)?.collection)
      ?.hint ?? 'something on the shelves'
  const twins = first === second
  const steps: Hint[] = [
    {
      level: 1,
      text: twins
        ? `One ingredient, used twice: ${kind}.`
        : `One of the two is ${kind}.`,
      ingredients: [],
    },
    {
      level: 2,
      text: twins
        ? `It is ${name(second)}.`
        : `One of the two is ${name(second)}.`,
      ingredients: [second],
    },
    {
      level: 3,
      text: `${name(first)} and ${twins ? `another ${name(second)}` : name(second)}.`,
      ingredients: [first, second],
    },
  ]
  return steps.slice(0, level)
}
