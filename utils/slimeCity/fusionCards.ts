import type { Card } from './prototypes'

/**
 * Fusion wave (Silas, 2026-12-02 PT: "We should have a two parter card that
 * becomes a single two lane creature. And a five part mercenary card set
 * that becomes a five lane monster."). The parts are ordinary pack-unlock
 * fighters; when every part of a recipe stands on one side's board, side by
 * side, they fuse into a form that fills those alleys: it strikes in each of
 * them, shares one life pool, and acts once as a single fighter. Forms are
 * never cards anyone owns (FUSED_FORM_CARDS sits outside CARDS).
 */
export interface FusionRecipe {
  /** The fused form's card id (a FUSED_FORM_CARDS entry). */
  form: string
  /** Part card ids in alley order, left to right. */
  parts: readonly string[]
  /** Strike power in each alley, by the fused level (1-3). */
  attack: [number, number, number]
  /** Life added to the parts' current life when they fuse, by level. */
  bonusLife: [number, number, number]
}

export const FUSION_PART_CARDS: Card[] = []
export const FUSED_FORM_CARDS: Card[] = []
export const FUSION_RECIPES: readonly FusionRecipe[] = []

export const FUSION_WAVE_IDS: ReadonlySet<string> = new Set(
  FUSION_PART_CARDS.map((card) => card.id),
)
