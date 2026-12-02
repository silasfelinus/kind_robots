/** Primrose Lane's first six authored deliveries. Sunday belongs to the next slice. */
export type PrimroseWeather = 'sunny' | 'breezy' | 'rainy' | 'foggy' | 'market'
export type PrimroseHazard =
  'cat' | 'bin' | 'car' | 'sprinkler' | 'puppy' | 'kite' | 'puddle'

export type PrimroseEncounter = {
  gap: number
  kind: PrimroseHazard
}

export type PrimroseDay = {
  weekday: string
  title: string
  weather: PrimroseWeather
  encounters: readonly PrimroseEncounter[]
}

export const PRIMROSE_DAYS: readonly PrimroseDay[] = [
  {
    weekday: 'MON',
    title: 'WELCOME TO PRIMROSE',
    weather: 'sunny',
    encounters: [
      { gap: 2, kind: 'cat' },
      { gap: 6, kind: 'bin' },
      { gap: 9, kind: 'cat' },
    ],
  },
  {
    weekday: 'TUE',
    title: 'SPRINKLERS ON',
    weather: 'sunny',
    encounters: [
      { gap: 1, kind: 'bin' },
      { gap: 3, kind: 'sprinkler' },
      { gap: 6, kind: 'car' },
      { gap: 10, kind: 'cat' },
    ],
  },
  {
    weekday: 'WED',
    title: 'THE PUPPY AT THE GATE',
    weather: 'breezy',
    encounters: [
      { gap: 1, kind: 'cat' },
      { gap: 3, kind: 'puppy' },
      { gap: 5, kind: 'sprinkler' },
      { gap: 8, kind: 'puppy' },
      { gap: 10, kind: 'bin' },
    ],
  },
  {
    weekday: 'THU',
    title: 'KITES OVER THE PARK',
    weather: 'breezy',
    encounters: [
      { gap: 1, kind: 'kite' },
      { gap: 3, kind: 'car' },
      { gap: 5, kind: 'puppy' },
      { gap: 7, kind: 'kite' },
      { gap: 10, kind: 'sprinkler' },
    ],
  },
  {
    weekday: 'FRI',
    title: 'PUDDLES AND PETALS',
    weather: 'rainy',
    encounters: [
      { gap: 1, kind: 'puddle' },
      { gap: 3, kind: 'bin' },
      { gap: 5, kind: 'kite' },
      { gap: 7, kind: 'puddle' },
      { gap: 9, kind: 'puppy' },
      { gap: 11, kind: 'puddle' },
    ],
  },
  {
    weekday: 'SAT',
    title: 'THE PRIMROSE MARKET',
    weather: 'market',
    encounters: [
      { gap: 1, kind: 'kite' },
      { gap: 2, kind: 'puddle' },
      { gap: 4, kind: 'puppy' },
      { gap: 6, kind: 'cat' },
      { gap: 8, kind: 'car' },
      { gap: 9, kind: 'sprinkler' },
      { gap: 11, kind: 'bin' },
    ],
  },
]

export const primroseDay = (day: number): PrimroseDay | null =>
  PRIMROSE_DAYS[day - 1] ?? null

export type StreetLandmark = {
  gap: number
  kind: 'crossing' | 'park' | 'shop' | 'side-road'
  side: 'left' | 'right'
  opens: number
}

/** Stable landmarks in the gaps between persistent homes. */
export const PRIMROSE_LANDMARKS: readonly StreetLandmark[] = [
  { gap: 0, kind: 'crossing', side: 'right', opens: 1 },
  { gap: 2, kind: 'shop', side: 'left', opens: 1 },
  { gap: 4, kind: 'side-road', side: 'right', opens: 2 },
  { gap: 5, kind: 'park', side: 'left', opens: 1 },
  { gap: 7, kind: 'crossing', side: 'left', opens: 3 },
  { gap: 9, kind: 'side-road', side: 'left', opens: 5 },
  { gap: 10, kind: 'shop', side: 'right', opens: 6 },
]

export const primroseLandmarks = (day: number) =>
  PRIMROSE_LANDMARKS.filter((landmark) => day >= landmark.opens)

/** A street segment owns a home, its approach length, and its grade.
 * Positive grade is downhill in the direction of travel. Primrose is flat;
 * future neighbourhoods can reuse the same movement contract.
 */
export type StreetSegment = {
  id: string
  side: 'left' | 'right'
  length: number
  opens: number
  grade: -1 | 0 | 1
}

export const PRIMROSE_SEGMENTS: readonly StreetSegment[] = [
  { id: 'rose', side: 'left', length: 340, opens: 1, grade: 0 },
  { id: 'violet', side: 'right', length: 360, opens: 1, grade: 0 },
  { id: 'daisy', side: 'left', length: 390, opens: 1, grade: 0 },
  { id: 'lily', side: 'right', length: 350, opens: 1, grade: 0 },
  { id: 'iris', side: 'left', length: 370, opens: 1, grade: 0 },
  { id: 'poppy', side: 'right', length: 420, opens: 1, grade: 0 },
  { id: 'tulip', side: 'left', length: 350, opens: 1, grade: 0 },
  { id: 'aster', side: 'right', length: 380, opens: 1, grade: 0 },
  { id: 'clover', side: 'left', length: 340, opens: 1, grade: 0 },
  { id: 'fern', side: 'right', length: 360, opens: 1, grade: 0 },
  { id: 'mint', side: 'left', length: 390, opens: 1, grade: 0 },
  { id: 'sage', side: 'right', length: 350, opens: 1, grade: 0 },
  { id: 'hazel', side: 'left', length: 350, opens: 2, grade: 0 },
  { id: 'ivy', side: 'right', length: 370, opens: 3, grade: 0 },
  { id: 'willow', side: 'left', length: 360, opens: 5, grade: 0 },
  { id: 'holly', side: 'right', length: 400, opens: 6, grade: 0 },
]

export const PRIMROSE_LEAD_IN = 220

export function primroseStreet(day: number) {
  let offset = PRIMROSE_LEAD_IN
  return PRIMROSE_SEGMENTS.filter((segment) => day >= segment.opens).map(
    (segment) => {
      const start = offset
      offset += segment.length
      return { ...segment, start, end: offset }
    },
  )
}

export const primroseGapY = (gap: number) => {
  const segment = primroseStreet(6)[gap]!
  return -(segment.start + segment.length / 2)
}

export function streetGradeAt(
  street: ReturnType<typeof primroseStreet>,
  y: number,
): StreetSegment['grade'] {
  return street.find((s) => -y >= s.start && -y < s.end)?.grade ?? 0
}

export function slopeSpeed(
  speed: number,
  grade: number,
  min: number,
  max: number,
) {
  return Math.max(min, Math.min(max, speed + grade * 0.025))
}

export type ParkTarget = {
  offset: number
  x: number
  airborne: boolean
}

export const PARK_LOOP_LENGTH = 980
export const PARK_JUMP_TICKS = 40
export const PARK_GOLDEN_POINTS = 1200

/** Every target has a clear approach; elevated rings reward ramp launches. */
export const PARK_LOOP_TARGETS: readonly ParkTarget[] = [
  { offset: 95, x: 63, airborne: false },
  { offset: 200, x: 191, airborne: false },
  { offset: 310, x: 63, airborne: true },
  { offset: 425, x: 193, airborne: false },
  { offset: 535, x: 66, airborne: false },
  { offset: 650, x: 192, airborne: true },
  { offset: 765, x: 65, airborne: false },
  { offset: 875, x: 190, airborne: false },
]

export const PARK_LOOP_RAMPS = [
  { offset: 276, x: 117 },
  { offset: 616, x: 139 },
] as const

export type GazetteCourse = {
  hits: number
  total: number
  golden: boolean
}

export type GazetteHome = {
  subscriber: boolean
  bloom: number
  delivered: boolean
}

export type GazetteReport = {
  day: number
  weekday: string
  headline: string
  homes: readonly GazetteHome[]
  subscribers: number
  delivered: number
  requestsMet: number
  cancellations: number
  signups: number
  tips: number
  course: GazetteCourse | null
}

export function valleyGazette(
  day: number,
  homes: readonly GazetteHome[],
  requestsMet: number,
  cancellations: number,
  signups: number,
  tips: number,
  course: GazetteCourse | null = null,
): GazetteReport {
  const subscribers = homes.filter((h) => h.subscriber).length
  const delivered = homes.filter((h) => h.delivered).length
  const full = homes.filter((h) => h.subscriber && h.bloom === 3).length
  const headline =
    full === homes.length
      ? 'PRIMROSE IN FULL BLOOM!'
      : signups > 0
        ? 'NEW NEIGHBOURS JOIN!'
        : cancellations > 0
          ? 'GARDENS NEED SOME CARE'
          : requestsMet > 1
            ? 'SPECIAL DELIVERIES!'
            : 'A FRESH DAY IN THE VALLEY'
  return {
    day,
    weekday: primroseDay(day)?.weekday ?? 'DAY',
    headline,
    homes: homes.map((h) => ({ ...h })),
    subscribers,
    delivered,
    requestsMet,
    cancellations,
    signups,
    tips,
    course: course ? { ...course } : null,
  }
}
