export type VisualArea = Pick<
  VisualViewport,
  'height' | 'scale' | 'offsetTop'
> & { pageTop?: number }

/** Below this share of the page's own height, a keyboard is covering it. */
const KEYBOARD_SHARE = 0.85

/** Less than this above the keyboard is too little to fit a whole page in. */
const SHORT_KEYBOARD_ROOM = 480

export type KeyboardRoom = 'none' | 'tall' | 'short'

/**
 * How much room a keyboard leaves. An iPad in landscape keeps only 200 to 350
 * px, where a page squeezed to fit is unreadable, so there the page keeps its
 * full size behind the keyboard.
 */
export function keyboardRoom(
  page: { width: number; height: number },
  visual?: Pick<VisualArea, 'height' | 'scale'> | null,
): KeyboardRoom {
  if (!visual || !(page.height > 0) || Math.abs(visual.scale - 1) > 0.01)
    return 'none'
  if (!(visual.height > 0) || visual.height > page.height * KEYBOARD_SHARE)
    return 'none'
  return page.width > page.height && visual.height < SHORT_KEYBOARD_ROOM
    ? 'short'
    : 'tall'
}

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
  const pan = Math.round(Math.max(visual.offsetTop, visual.pageTop ?? 0))
  return Number.isFinite(pan) && pan > 0 ? pan : 0
}

/**
 * Height only: width comes from CSS, since a measured width could stay at the
 * portrait value after an iPad rotated to landscape.
 *
 * iOS slides the page up to show a focused field before the page can shrink to
 * fit above the keyboard. Once it fits, that slide only hides the top and
 * leaves a blank band, so it is undone here. When the focused field would not
 * be in sight that way, the page keeps its full size and the slide stays.
 */
export function watchLayoutViewportHeight(view: Window): () => void {
  const root = view.document.documentElement
  const visual = view.visualViewport
  const orientation = view.screen.orientation
  let frame: number | undefined
  let timers: number[] = []
  let settling = false

  function put(name: string, value: string) {
    if (root.style.getPropertyValue(name) !== value)
      root.style.setProperty(name, value)
  }

  function clearKeyboard() {
    root.removeAttribute('data-kr-keyboard')
    root.style.removeProperty('--kr-visible-height')
  }

  /** Whether a field shows above the keyboard once the slide is undone. */
  function fits(field: Element, room: number) {
    const { bottom } = field.getBoundingClientRect()
    if (bottom - root.getBoundingClientRect().top > room) return false
    let child = field
    while (child.parentElement && child.parentElement !== root) {
      if (view.getComputedStyle(child).position === 'fixed') return true
      child = child.parentElement
      if (
        view.getComputedStyle(child).overflowY !== 'visible' &&
        bottom > child.getBoundingClientRect().bottom + 1
      )
        return false
    }
    return true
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

  function refresh(settled: boolean) {
    const page = Math.max(root.clientHeight, view.innerHeight)
    const room = keyboardRoom({ width: root.clientWidth, height: page }, visual)
    if (!visual || room === 'none') {
      clearKeyboard()
      put('--kr-layout-height', `${layoutViewportHeight(page, visual)}px`)
      put('--kr-layout-top', '0px')
      return
    }

    root.setAttribute('data-kr-keyboard', room)
    put('--kr-visible-height', `${Math.round(visual.height)}px`)

    // A full-size page may be dragged to read the rest of it.
    if (room === 'short' && !settled) return

    const fullHeight = `${Math.round(page)}px`
    put(
      '--kr-layout-height',
      room === 'short' ? fullHeight : `${Math.round(visual.height)}px`,
    )
    put('--kr-layout-top', '0px')

    const field = view.document.activeElement
    if (field && field !== view.document.body) {
      if (!fits(field, visual.height)) showInScroller(field)
      if (!fits(field, visual.height)) {
        put('--kr-layout-height', fullHeight)
        return
      }
    }
    if (!keyboardPan(page, visual)) return
    view.scrollTo(0, 0)
    put('--kr-layout-top', `${keyboardPan(page, visual)}px`)
  }

  root.style.removeProperty('--kr-layout-width')

  function schedule(settled: boolean) {
    settling ||= settled
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    frame = view.requestAnimationFrame(() => {
      const wasSettling = settling
      frame = undefined
      settling = false
      refresh(wasSettling)
    })
  }

  function scrolled() {
    schedule(false)
  }

  function settle() {
    schedule(true)
    for (const timer of timers) view.clearTimeout(timer)
    timers = [100, 350, 800].map((delay) =>
      view.setTimeout(() => schedule(true), delay),
    )
  }

  refresh(true)
  view.addEventListener('resize', settle)
  view.addEventListener('focus', settle)
  view.addEventListener('orientationchange', settle)
  view.addEventListener('pageshow', settle)
  view.document.addEventListener('visibilitychange', settle)
  view.document.addEventListener('focusin', settle)
  visual?.addEventListener('resize', settle)
  visual?.addEventListener('scroll', scrolled)
  orientation?.addEventListener('change', settle)

  return () => {
    view.removeEventListener('resize', settle)
    view.removeEventListener('focus', settle)
    view.removeEventListener('orientationchange', settle)
    view.removeEventListener('pageshow', settle)
    view.document.removeEventListener('visibilitychange', settle)
    view.document.removeEventListener('focusin', settle)
    visual?.removeEventListener('resize', settle)
    visual?.removeEventListener('scroll', scrolled)
    orientation?.removeEventListener('change', settle)
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    for (const timer of timers) view.clearTimeout(timer)
    clearKeyboard()
    root.style.removeProperty('--kr-layout-width')
    root.style.removeProperty('--kr-layout-height')
    root.style.removeProperty('--kr-layout-top')
  }
}
