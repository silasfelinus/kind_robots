/** Cursor and viewport checks for the Studio gallery. */
export function mergeDailyDreamGalleryPage<T extends { id: number }>(
  previous: readonly T[],
  incoming: readonly T[],
  after: number,
  nextAfter: number | null,
) {
  const items = new Map(previous.map((item) => [item.id, item]))
  for (const item of incoming) {
    if (!items.has(item.id)) items.set(item.id, item)
  }
  return {
    items: [...items.values()],
    nextAfter:
      nextAfter !== null && Number.isSafeInteger(nextAfter) && nextAfter > after
        ? nextAfter
        : null,
  }
}

export function dailyDreamGalleryNearEnd(
  viewport: { scrollHeight: number; scrollTop: number; clientHeight: number },
  threshold = 240,
) {
  return (
    viewport.clientHeight > 0 &&
    viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <=
      threshold
  )
}

export function dailyDreamGalleryCategory<T extends string>(
  selected: T | null,
  matchingCategories: readonly T[],
): T | null {
  return selected && matchingCategories.includes(selected) ? selected : null
}

/** Inspecting/removing an existing selection does not consume a new slot. */
export function dailyDreamGallerySelectionState(
  disabled: boolean,
  remaining: number,
  selected: number,
  maximum: number,
) {
  return {
    canBrowse: !disabled,
    canAdd: !disabled && remaining > 0 && selected < maximum,
  }
}
