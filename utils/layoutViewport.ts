export function layoutViewportWidth(
  innerWidth: number,
  visualViewport?: Pick<VisualViewport, 'width' | 'scale'> | null,
): number {
  const visualWidth =
    visualViewport && visualViewport.width * visualViewport.scale
  if (visualWidth && Number.isFinite(visualWidth) && visualWidth > 0) {
    return Math.round(visualWidth)
  }
  return Number.isFinite(innerWidth) && innerWidth > 0
    ? Math.round(innerWidth)
    : 0
}

export function layoutViewportHeight(
  innerHeight: number,
  visualViewport?: Pick<VisualViewport, 'height' | 'scale'> | null,
): number {
  return layoutViewportWidth(
    innerHeight,
    visualViewport
      ? { width: visualViewport.height, scale: visualViewport.scale }
      : null,
  )
}

/**
 * Height only: width comes from CSS, since a measured width could stay at the
 * portrait value after an iPad rotated to landscape.
 */
export function watchLayoutViewportHeight(view: Window): () => void {
  const root = view.document.documentElement
  const visual = view.visualViewport
  const orientation = view.screen.orientation
  let frame: number | undefined
  let timers: number[] = []

  function refresh() {
    const height = layoutViewportHeight(view.innerHeight, view.visualViewport)
    if (
      height > 0 &&
      root.style.getPropertyValue('--kr-layout-height') !== `${height}px`
    ) {
      root.style.setProperty('--kr-layout-height', `${height}px`)
    }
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
  orientation?.addEventListener('change', settle)

  return () => {
    view.removeEventListener('resize', settle)
    view.removeEventListener('focus', settle)
    view.removeEventListener('orientationchange', settle)
    view.removeEventListener('pageshow', settle)
    view.document.removeEventListener('visibilitychange', settle)
    visual?.removeEventListener('resize', settle)
    orientation?.removeEventListener('change', settle)
    if (frame !== undefined) view.cancelAnimationFrame(frame)
    for (const timer of timers) view.clearTimeout(timer)
    root.style.removeProperty('--kr-layout-width')
    root.style.removeProperty('--kr-layout-height')
  }
}
