// /utils/artReviewLayout.ts
//
// How many columns show a slot's candidate renders largest inside the review
// stage (pages/admin/art-slots.vue). Two wide landscapes read best stacked on a
// phone and side by side on a desktop; six portraits want two rows of three.
// Pure arithmetic so utils/scripts/verifyArtSlots.test.ts can pin it.

export type ReviewStage = {
  count: number
  width: number
  height: number
  /** Width divided by height of the renders. */
  aspect: number
  gap?: number
  /** Height each card spends on its caption row. */
  caption?: number
  /** Rows never shrink below this; the stage scrolls instead. */
  minRowHeight?: number
}

export function bestFitColumns(stage: ReviewStage): number {
  const count = Math.max(0, Math.floor(stage.count))
  if (count <= 1) return 1
  if (!(stage.width > 0) || !(stage.height > 0)) return Math.min(count, 2)
  const aspect = stage.aspect > 0 ? stage.aspect : 1
  const gap = stage.gap ?? 12
  const caption = stage.caption ?? 32
  const minRowHeight = stage.minRowHeight ?? 208
  let best = 1
  let bestWidth = 0
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns)
    const cellWidth = (stage.width - gap * (columns - 1)) / columns
    const rowHeight = Math.max(
      (stage.height - gap * (rows - 1)) / rows,
      minRowHeight,
    )
    const shownWidth = Math.min(cellWidth, (rowHeight - caption) * aspect)
    if (shownWidth > bestWidth + 1) {
      best = columns
      bestWidth = shownWidth
    }
  }
  return best
}
