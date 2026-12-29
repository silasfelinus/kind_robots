// Counting ingredients and paying with them. Nobody is asked how to pay: the
// cauldron takes the exact ingredient first, then the most plentiful, and only
// touches something wild when nothing else will do.
import type { BasicIngredient, Cost, Ingredient, Pouch } from './types'
import { BASIC_INGREDIENTS, INGREDIENTS } from './types'

export interface PayingWith {
  toadsAreWild: boolean
  less: number
}

export const PLAIN_PAYMENT: PayingWith = { toadsAreWild: false, less: 0 }

export function emptyPouch(): Pouch {
  return { mushroom: 0, toad: 0, bogweed: 0, bone: 0, wisp: 0 }
}

export function pouchSize(pouch: Pouch): number {
  return pouch.mushroom + pouch.toad + pouch.bogweed + pouch.bone + pouch.wisp
}

export function minus(pouch: Pouch, paid: Pouch): Pouch {
  const left = emptyPouch()
  for (const kind of INGREDIENTS) left[kind] = pouch[kind] - paid[kind]
  return left
}

export function takeMostPlentiful(pouch: Pouch, count: number): Pouch {
  const left = { ...pouch }
  const taken = emptyPouch()
  for (let index = 0; index < count; index += 1) {
    let best: Ingredient | null = null
    for (const kind of BASIC_INGREDIENTS)
      if (left[kind] > 0 && (best === null || left[kind] > left[best]))
        best = kind
    if (best === null && left.wisp > 0) best = 'wisp'
    if (best === null) break
    left[best] -= 1
    taken[best] += 1
  }
  return taken
}

function takeWild(
  left: Pouch,
  paid: Pouch,
  count: number,
  toadsAreWild: boolean,
): boolean {
  let missing = count
  if (toadsAreWild) {
    const toads = Math.min(left.toad, missing)
    left.toad -= toads
    paid.toad += toads
    missing -= toads
  }
  const wisps = Math.min(left.wisp, missing)
  left.wisp -= wisps
  paid.wisp += wisps
  return missing === wisps
}

function payExactly(
  pouch: Pouch,
  cost: Cost,
  toadsAreWild: boolean,
): Pouch | null {
  const left = { ...pouch }
  const paid = emptyPouch()
  if (cost.needs) {
    let missing = 0
    for (const kind of INGREDIENTS) {
      const need = cost.needs[kind] ?? 0
      const exact = Math.min(left[kind], need)
      left[kind] -= exact
      paid[kind] += exact
      missing += need - exact
    }
    return takeWild(left, paid, missing, toadsAreWild) ? paid : null
  }
  if (cost.different) {
    const kinds = BASIC_INGREDIENTS.filter((kind) => left[kind] > 0)
      .sort((a, b) => left[b] - left[a])
      .slice(0, cost.different)
    for (const kind of kinds) {
      left[kind] -= 1
      paid[kind] += 1
    }
    return takeWild(left, paid, cost.different - kinds.length, toadsAreWild)
      ? paid
      : null
  }
  if (cost.same) {
    let best: BasicIngredient = 'mushroom'
    for (const kind of BASIC_INGREDIENTS)
      if (left[kind] > left[best]) best = kind
    const exact = Math.min(left[best], cost.same)
    left[best] -= exact
    paid[best] += exact
    return takeWild(left, paid, cost.same - exact, toadsAreWild) ? paid : null
  }
  const any = cost.any ?? 0
  return pouchSize(left) >= any ? takeMostPlentiful(left, any) : null
}

function cheaper(cost: Cost): Cost[] {
  if (cost.needs)
    return INGREDIENTS.filter((kind) => (cost.needs?.[kind] ?? 0) > 0).map(
      (kind) => ({
        needs: { ...cost.needs, [kind]: (cost.needs?.[kind] ?? 0) - 1 },
      }),
    )
  if (cost.different) return [{ different: cost.different - 1 }]
  if (cost.same) return [{ same: cost.same - 1 }]
  return [{ any: Math.max(0, (cost.any ?? 0) - 1) }]
}

export function payment(
  pouch: Pouch,
  cost: Cost,
  using: PayingWith = PLAIN_PAYMENT,
): Pouch | null {
  if (using.less === 0) return payExactly(pouch, cost, using.toadsAreWild)
  let best: Pouch | null = null
  for (const option of cheaper(cost)) {
    const paid = payment(pouch, option, { ...using, less: using.less - 1 })
    if (paid && (best === null || dearness(paid) < dearness(best))) best = paid
  }
  return best
}

function dearness(paid: Pouch): number {
  return paid.wisp * 10 + paid.bone * 2 + pouchSize(paid)
}
