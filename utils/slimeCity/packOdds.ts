import {
  MYTHIC_PACK_ODDS,
  PACK_COST,
  PACK_DUPLICATE_REFUND,
  PACK_POOL,
  PACK_SLOTS,
  rarityOf,
} from './progression'

/**
 * Published odds for one Street Pack, derived from the same pool and slot
 * rules `buyPack` uses (slime-city/t-124: disclose randomized pack odds
 * before purchase). The odds never depend on the player's collection;
 * duplicates are possible and refund Meat.
 */
export interface PackOddsTier {
  id: 'mythic' | 'rare' | 'normal'
  label: string
  cards: number
  fighters: number
  /** Chance a pack contains at least one card of this tier. */
  packChance: number
  /** Chance a specific card of this tier is in a pack (lowest, highest). */
  perCard: [number, number]
}

export interface PackOdds {
  cost: number
  duplicateRefund: number
  tiers: PackOddsTier[]
  slots: string[]
}

type Tier = PackOddsTier['id']

function tierOf(id: string): Tier {
  const rarity = rarityOf(PACK_POOL.find((card) => card.id === id)!)
  return rarity === 'mythic' || rarity === 'rare' ? rarity : 'normal'
}

/** Probability each card lands in a pack, by exact enumeration of the rules. */
export function packCardChances(): Map<string, number> {
  const chance = new Map<string, number>(PACK_POOL.map((c) => [c.id, 0]))
  const add = (ids: string[], weight: number) => {
    if (!ids.length) return
    for (const id of ids) chance.set(id, chance.get(id)! + weight / ids.length)
  }
  const pick = (tier: Tier, fighter: boolean, exclude: Set<string>) => {
    const inTier = PACK_POOL.filter(
      (c) => !exclude.has(c.id) && tierOf(c.id) === tier,
    )
    const fighters = inTier.filter((c) => c.kind === 'creature')
    const chosen = fighter && fighters.length ? fighters : inTier
    return chosen.length
      ? chosen.map((c) => c.id)
      : PACK_POOL.filter((c) => !exclude.has(c.id)).map((c) => c.id)
  }

  const [lead, second, third] = PACK_SLOTS
  for (const [mythic, pMythic] of [
    [true, MYTHIC_PACK_ODDS],
    [false, 1 - MYTHIC_PACK_ODDS],
  ] as const) {
    for (const [fighter, pFighter] of [
      [true, lead!.fighterOdds],
      [false, 1 - lead!.fighterOdds],
    ] as const) {
      if (!pFighter) continue
      const weight = pMythic * pFighter
      const tiers: Tier[] = mythic ? ['mythic', 'rare'] : ['rare']
      const tier =
        tiers.find((t) => PACK_POOL.some((c) => tierOf(c.id) === t)) ?? 'normal'
      add(pick(tier, fighter, new Set()), weight)
    }
  }
  const middle = pick('normal', second!.fighterOdds >= 1, new Set())
  add(middle, 1)
  for (const id of middle) {
    const rest = pick('normal', third!.fighterOdds >= 1, new Set([id]))
    add(rest, 1 / middle.length)
  }
  return chance
}

export function packOdds(): PackOdds {
  const chances = packCardChances()
  const labels: Record<Tier, string> = {
    mythic: 'Mythic',
    rare: 'Rare',
    normal: 'Common and uncommon',
  }
  const tiers = (['mythic', 'rare', 'normal'] as const).map((id) => {
    const cards = PACK_POOL.filter((c) => tierOf(c.id) === id)
    const values = cards.map((c) => chances.get(c.id)!)
    const packChance =
      id === 'mythic'
        ? MYTHIC_PACK_ODDS
        : id === 'rare'
          ? 1 - MYTHIC_PACK_ODDS
          : 1
    return {
      id,
      label: labels[id],
      cards: cards.length,
      fighters: cards.filter((c) => c.kind === 'creature').length,
      packChance: cards.length ? packChance : 0,
      perCard: [
        values.length ? Math.min(...values) : 0,
        values.length ? Math.max(...values) : 0,
      ] as [number, number],
    }
  })
  return {
    cost: PACK_COST,
    duplicateRefund: PACK_DUPLICATE_REFUND,
    tiers,
    slots: [
      `Card 1 is a rare; in 1 of ${Math.round(1 / MYTHIC_PACK_ODDS)} packs it is a mythic instead. It is a fighter ${Math.round(PACK_SLOTS[0]!.fighterOdds * 3)} times in 3.`,
      'Card 2 is a common or uncommon fighter.',
      'Card 3 is any other common or uncommon card.',
    ],
  }
}

export function formatOdds(value: number): string {
  if (value <= 0) return '0%'
  if (value >= 0.995) return '100%'
  if (value < 0.001) return '<0.1%'
  return Math.round(value * 1000) / 10 + '%'
}
