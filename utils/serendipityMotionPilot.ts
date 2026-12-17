export const COMPANION_MOTION_PILOTS = {
  serendipityIdle: {
    jobId: 83970,
    imageId: 290193,
    mature: false,
    label: 'Serendipity · breathing and blink',
  },
  serendipityListen: {
    jobId: 83971,
    imageId: 290194,
    mature: false,
    label: 'Serendipity · listening nod',
  },
  sabrinaIdle: {
    jobId: 83966,
    imageId: 290191,
    mature: true,
    label: 'Sabrina · breathing and blink',
  },
  sabrinaListen: {
    jobId: 83967,
    imageId: 290192,
    mature: true,
    label: 'Sabrina · listening nod',
  },
} as const

export type CompanionMotionPilot = keyof typeof COMPANION_MOTION_PILOTS
export const MOTION_PREVIEW_MAX_BYTES = 32 * 1024 * 1024

export function companionMotionPilot(slot: unknown) {
  if (typeof slot !== 'string' || !Object.hasOwn(COMPANION_MOTION_PILOTS, slot))
    return null
  return COMPANION_MOTION_PILOTS[slot as CompanionMotionPilot]
}

export function validMotionMetadata(meta: {
  format?: string
  width?: number
  pageHeight?: number
  pages?: number
  loop?: number
  delay?: number[]
}): boolean {
  const pages = meta.pages ?? 0
  const delays = meta.delay
  return (
    meta.format === 'webp' &&
    meta.width === 512 &&
    meta.pageHeight === 768 &&
    Number.isSafeInteger(pages) &&
    pages >= 2 &&
    pages <= 64 &&
    meta.loop === 0 &&
    Array.isArray(delays) &&
    delays.length === pages &&
    delays.every((delay) => Number.isSafeInteger(delay) && delay > 0) &&
    delays.reduce((sum, delay) => sum + delay, 0) >= 1000 &&
    delays.reduce((sum, delay) => sum + delay, 0) <= 4000
  )
}
