import { onBeforeUnmount, onMounted, type Ref } from 'vue'

type Point = { x: number; y: number }

export type CanvasEffectOptions = {
  contextSettings?: CanvasRenderingContext2DSettings
  maxDt?: number
  context(value: CanvasRenderingContext2D | null): void
  ready?(): void
  /** Runs just before the loop starts: at mount (`initial`) and when motion resumes. */
  start?(initial: boolean): void
  resize(width: number, height: number): void
  frame(dt: number, timestamp: number): void
  still?(): void
  motionChange?(): void
  dispose?(): void
  pointerMove?(event: PointerEvent): void
  pointerDown?(event: PointerEvent): void
}

/**
 * Canvas lifecycle shared by the screen effects: device-pixel sizing, the
 * animation loop, reduced-motion switching, pointer mapping and teardown.
 * An effect with a `still` frame stops animating under reduced motion and
 * shows that frame instead; one without keeps its loop and decides itself.
 */
export function useCanvasEffect(
  canvasRef: Ref<HTMLCanvasElement | null>,
  options: CanvasEffectOptions,
) {
  let context: CanvasRenderingContext2D | null = null
  let resizeObserver: ResizeObserver | null = null
  let motionQuery: MediaQueryList | null = null
  let frameId: number | null = null
  let lastFrame = 0
  let reducedMotion = false
  const maxDt = options.maxDt ?? 0.1

  function resize(): void {
    const canvas = canvasRef.value
    if (!canvas || !context) return
    const rect = canvas.getBoundingClientRect()
    const width = Math.max(1, rect.width)
    const height = Math.max(1, rect.height)
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    options.resize(width, height)
  }

  function loop(timestamp: number): void {
    if (!context) return
    const dt = lastFrame ? Math.min(maxDt, (timestamp - lastFrame) / 1000) : 0
    lastFrame = timestamp
    options.frame(dt, timestamp)
    frameId = window.requestAnimationFrame(loop)
  }

  function handleMotionChange(event: MediaQueryListEvent): void {
    reducedMotion = event.matches
    options.motionChange?.()
    if (!options.still) return
    if (reducedMotion) {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      frameId = null
      options.still()
    } else if (frameId === null) {
      lastFrame = 0
      options.start?.(false)
      frameId = window.requestAnimationFrame(loop)
    }
  }

  function movePointer(event: PointerEvent): void {
    options.pointerMove?.(event)
  }

  function pressPointer(event: PointerEvent): void {
    options.pointerDown?.(event)
  }

  onMounted(() => {
    const canvas = canvasRef.value
    if (!canvas) return
    context = canvas.getContext('2d', options.contextSettings)
    if (!context) return
    options.context(context)
    motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion = motionQuery.matches
    options.ready?.()

    motionQuery.addEventListener('change', handleMotionChange)

    resizeObserver = new ResizeObserver(() => {
      resize()
      if (reducedMotion) options.still?.()
    })
    resizeObserver.observe(canvas)
    if (options.pointerMove)
      window.addEventListener('pointermove', movePointer, { passive: true })
    if (options.pointerDown)
      window.addEventListener('pointerdown', pressPointer, { passive: true })
    resize()
    if (reducedMotion && options.still) options.still()
    else {
      options.start?.(true)
      frameId = window.requestAnimationFrame(loop)
    }
  })

  onBeforeUnmount(() => {
    if (frameId !== null) window.cancelAnimationFrame(frameId)
    resizeObserver?.disconnect()
    motionQuery?.removeEventListener('change', handleMotionChange)
    window.removeEventListener('pointermove', movePointer)
    window.removeEventListener('pointerdown', pressPointer)
    options.dispose?.()
    context = null
    options.context(null)
  })

  return {
    resize,
    get reducedMotion(): boolean {
      return reducedMotion
    },
    point(source: { clientX: number; clientY: number }): Point | null {
      const canvas = canvasRef.value
      if (!canvas) return null
      const rect = canvas.getBoundingClientRect()
      const x = source.clientX - rect.left
      const y = source.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null
      return { x, y }
    },
  }
}
