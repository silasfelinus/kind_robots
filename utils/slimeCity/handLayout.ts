export function portraitHandSlot(
  count: number,
  index: number,
  selected: number | null,
): { weight: number; center: number } {
  const expanded = selected !== null && selected >= 0 && selected < count
  const extra = expanded ? 1.25 : 0
  const weight = 1 + (expanded && index === selected ? extra : 0)
  const before = index + (expanded && index > selected! ? extra : 0)
  return { weight, center: before + weight / 2 - (count + extra) / 2 }
}
