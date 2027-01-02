const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function isFocusableVisible(element: HTMLElement): boolean {
  if (element.hidden || element.getAttribute('aria-hidden') === 'true') {
    return false
  }
  if (element.getClientRects().length === 0) return false
  if (typeof window !== 'undefined') {
    const style = window.getComputedStyle(element)
    if (style.visibility === 'hidden' || style.display === 'none') return false
  }
  return true
}

export function getFocusableElements(
  container: HTMLElement | null,
): HTMLElement[] {
  if (!container) return []
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((element) => element.tabIndex >= 0 && isFocusableVisible(element))
}

export function focusFirstElement(container: HTMLElement | null): void {
  if (!container) return
  const focusable = getFocusableElements(container)
  if (focusable.length > 0) {
    focusable[0]?.focus()
    return
  }
  container.focus()
}

export function trapFocusKeydown(
  event: KeyboardEvent,
  container: HTMLElement | null,
): void {
  if (event.key !== 'Tab' || !container) return

  const focusable = getFocusableElements(container)
  if (focusable.length === 0) {
    event.preventDefault()
    container.focus()
    return
  }

  const first = focusable[0]!
  const last = focusable[focusable.length - 1]!
  const active =
    typeof document !== 'undefined'
      ? (document.activeElement as HTMLElement | null)
      : null

  if (!active || !container.contains(active)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
    return
  }

  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

export function restoreFocus(element: HTMLElement | null | undefined): void {
  if (element && element.isConnected && isFocusableVisible(element)) {
    element.focus()
  }
}
