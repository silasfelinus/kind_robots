/**
 * Spatial keyboard focus for memory boards. Arrow keys navigate a straight
 * row or column of available controls; Enter and Space retain native button
 * activation. Focus alone never flips a card, travels, or spends a turn.
 */
export function moveMemoryBoardFocus(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const directions: Record<string, readonly [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }
  const direction = Object.hasOwn(directions, event.key)
    ? directions[event.key]
    : undefined
  if (!direction || !(event.target instanceof HTMLElement)) return
  const current = event.target.closest<HTMLButtonElement>(
    'button[data-memory-cell]',
  )
  const board = event.currentTarget
  if (!current || !(board instanceof HTMLElement) || !board.contains(current))
    return
  const [x, y] = (current.dataset.memoryCell ?? '').split(',').map(Number)
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) return
  event.preventDefault()
  for (let distance = 1; distance < 8; distance++) {
    const next = board.querySelector<HTMLButtonElement>(
      'button[data-memory-cell="' +
        (x! + direction[0] * distance) +
        ',' +
        (y! + direction[1] * distance) +
        '"]:not(:disabled)',
    )
    if (
      next &&
      next.getClientRects().length &&
      !next.closest('[hidden],[inert]')
    ) {
      next.focus()
      return
    }
  }
}
