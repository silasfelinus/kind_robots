export type VisualArea = Pick<VisualViewport, 'height' | 'scale' | 'offsetTop'>

/** Below this share of the page's own height, a keyboard is covering it. */
const KEYBOARD_SHARE = 0.85

/**
 * The height a one-screen page may use: what a keyboard leaves visible, and
 * never more than the page itself. iPad browsers can briefly report a visual
 * viewport taller than the screen, which made the whole page scroll.
 */
export function layoutViewportHeight(
  pageHeight: number,
  visual?: Pick<VisualArea, 'height' | 'scale'> | null,
): number {
  const page = Number.isFinite(pageHeight) && pageHeight > 0 ? pageHeight : 0
  const seen = visual ? visual.height * visual.scale : 0
  if (!Number.isFinite(seen) || seen <= 0) return Math.round(page)
  return Math.round(page ? Math.min(page, seen) : seen)
}

/** How far a keyboard has pushed the visible area down the page. */
export function keyboardPan(
  pageHeight: number,
  visual?: VisualArea | null,
): number {
  if (!visual || !(pageHeight > 0) || Math.abs(visual.scale - 1) > 0.01)
    return 0
  if (visual.height > pageHeight * KEYBOARD_SHARE) return 0
  const pan = Math.round(visual.offsetTop)
  return Number.isFinite(pan) && pan > 0 ? pan : 0
}

/**
 * Height only: width comes from CSS, since a measured width could stay at the
 * portrait value after an iPad rotated to landscape.
 *
 * iOS slides the page up to show a focused field before the page can shrink to
 * fit above the keyboard. Once it fits, that slide only hides the top and
 * leaves a blank band, so it is undone here.
 */
export function watchLayoutViewportHeight(view: Window): () => void {
  const root = view.document.documentElement
  const visual = view.visualViewport
  const orientation = view.screen.orientation
  let frame: number | undefined
  let timers: number[] = []

  function put(name: string, value: string) {
    if (root.style.getPropertyValue(name) !== value)
      root.style.setProperty(name, value)
  }

  function below(field: Element) {
    return (
      field.getBoundingClientRect().bottom - root.getBoundingClientRect().top
    )
  }

  function showInScroller(field: Element) {
    let box = field.parentElement
    while (
      box &&
      (box.scrollHeight <= box.clientHeight ||
        !/auto|scroll/.test(view.getComputedStyle(box).overflowY))
    )
      box = box.parentElement
    const hidden = box
      ? field.getBoundingClientRect().bottom -
        box.getBoundingClientRect().bottom
      : 0
    if (box && hidden > 0) box.scrollTop += hidden + 8
  }

  /** What is left of the slide. One that still has to show a field, such as
   * the last line of a fixed sheet, is left alone. */
  function undoPan(page: number) {
    if (!visual || !keyboardPan(page, visual)) return 0
    const field = view.document.activeElement
    if (field && field !== view.document.body) {
      showInScroller(field)
      if (below(field) > visual.height) return 0
    }
    view.scrollTo(0, 0)
    return keyboardPan(page, visual)
  }

  function refresh() {
    const page = Math.max(root.clientHeight, view.innerHeight)
    const height = layoutViewportHeight(page, visual)
    if (height > 0) put('--kr-layout-height', `${height}px`)
    put('--kr-layout-top', '0px')
    put('--kr-layout-top', `${undoPan(page)}px`)
  }

  root.style.removeProperty('--kr-layout-width')

  function schedule() {
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    frame = view.requestAnimationFrame(() => {
      frame = undefined
      refresh()
    })
  }

  function settle() {
    schedule()
    for (const timer of timers) view.clearTimeout(timer)
    timers = [100, 350, 800].map((delay) => view.setTimeout(schedule, delay))
  }

  refresh()
  view.addEventListener('resize', settle)
  view.addEventListener('focus', settle)
  view.addEventListener('orientationchange', settle)
  view.addEventListener('pageshow', settle)
  view.document.addEventListener('visibilitychange', settle)
  visual?.addEventListener('resize', settle)
  visual?.addEventListener('scroll', schedule)
  orientation?.addEventListener('change', settle)

  return () => {
    view.removeEventListener('resize', settle)
    view.removeEventListener('focus', settle)
    view.removeEventListener('orientationchange', settle)
    view.removeEventListener('pageshow', settle)
    view.document.removeEventListener('visibilitychange', settle)
    visual?.removeEventListener('resize', settle)
    visual?.removeEventListener('scroll', schedule)
    orientation?.removeEventListener('change', settle)
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    for (const timer of timers) view.clearTimeout(timer)
    root.style.removeProperty('--kr-layout-width')
    root.style.removeProperty('--kr-layout-height')
    root.style.removeProperty('--kr-layout-top')
  }
}
