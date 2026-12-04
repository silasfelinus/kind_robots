/** Primrose Lane's first six authored deliveries. Sunday belongs to the next slice. */
export type PrimroseWeather =
  'sunny' | 'breezy' | 'rainy' | 'foggy' | 'market' | 'snowy' | 'evening'
export type PrimroseHazard =
  | 'cat'
  | 'bin'
  | 'car'
  | 'sprinkler'
  | 'puppy'
  | 'kite'
  | 'puddle'
  | 'crossing'
  | 'van'
  | 'pigeons'
  | 'bubbles'
  | 'roadworks'
  | 'trolley'
  | 'pumpkin'
  | 'goat'
  | 'gust'
  | 'leaves'
  | 'apple'
  | 'snowball'
  | 'sled'
  | 'snowman'
  | 'ice'
  | 'carols'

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

export const PRIMROSE_SUNDAY: PrimroseDay = {
  weekday: 'SUN',
  title: 'HEAVY PARCELS - LAWNMOWER PARADE',
  weather: 'sunny',
  encounters: [
    { gap: 1, kind: 'puppy' },
    { gap: 3, kind: 'car' },
    { gap: 5, kind: 'kite' },
    { gap: 7, kind: 'sprinkler' },
    { gap: 9, kind: 'bin' },
  ],
}
export const MAPLE_DAYS: readonly PrimroseDay[] = [
  {
    weekday: 'MON',
    title: 'WATCH THE TRAFFIC LIGHTS',
    weather: 'sunny',
    encounters: [
      { gap: 1, kind: 'crossing' },
      { gap: 4, kind: 'car' },
      { gap: 6, kind: 'crossing' },
      { gap: 9, kind: 'bin' },
    ],
  },
  {
    weekday: 'TUE',
    title: 'VANS LEAVING THE MARKET',
    weather: 'market',
    encounters: [
      { gap: 1, kind: 'van' },
      { gap: 3, kind: 'crossing' },
      { gap: 5, kind: 'van' },
      { gap: 8, kind: 'cat' },
    ],
  },
  {
    weekday: 'WED',
    title: 'PIGEONS OVER THE SQUARE',
    weather: 'breezy',
    encounters: [
      { gap: 0, kind: 'pigeons' },
      { gap: 2, kind: 'van' },
      { gap: 4, kind: 'crossing' },
      { gap: 7, kind: 'pigeons' },
      { gap: 10, kind: 'bin' },
    ],
  },
  {
    weekday: 'THU',
    title: 'BUBBLES AND BUSKERS',
    weather: 'market',
    encounters: [
      { gap: 1, kind: 'bubbles' },
      { gap: 3, kind: 'pigeons' },
      { gap: 5, kind: 'van' },
      { gap: 7, kind: 'bubbles' },
      { gap: 10, kind: 'crossing' },
    ],
  },
  {
    weekday: 'FRI',
    title: 'TAKE THE PLANK RAMPS',
    weather: 'rainy',
    encounters: [
      { gap: 1, kind: 'roadworks' },
      { gap: 3, kind: 'bubbles' },
      { gap: 5, kind: 'van' },
      { gap: 7, kind: 'roadworks' },
      { gap: 10, kind: 'crossing' },
    ],
  },
  {
    weekday: 'SAT',
    title: 'TROLLEYS ON THE LOOSE',
    weather: 'market',
    encounters: [
      { gap: 0, kind: 'trolley' },
      { gap: 2, kind: 'roadworks' },
      { gap: 4, kind: 'pigeons' },
      { gap: 6, kind: 'bubbles' },
      { gap: 8, kind: 'trolley' },
      { gap: 10, kind: 'van' },
      { gap: 11, kind: 'crossing' },
    ],
  },
  {
    weekday: 'SUN',
    title: 'HEAVY PARCELS - CARNIVAL FLOAT',
    weather: 'market',
    encounters: [
      { gap: 1, kind: 'crossing' },
      { gap: 3, kind: 'trolley' },
      { gap: 5, kind: 'pigeons' },
      { gap: 7, kind: 'roadworks' },
      { gap: 9, kind: 'van' },
    ],
  },
]
export const isMaple = (day: number) => day >= 8 && day <= 14
export const isHilltop = (day: number) => day >= 15 && day <= 21
export const isSnowdrop = (day: number) => day >= 22 && day <= 28
export const isSunday = (day: number) => day >= 7 && day <= 28 && day % 7 === 0
export const neighbourhood = (day: number) =>
  isSnowdrop(day) ? 3 : isHilltop(day) ? 2 : isMaple(day) ? 1 : 0
export const NEIGHBOURHOODS = [
  'PRIMROSE LANE',
  'MAPLE MARKET',
  'HILLTOP HEIGHTS',
  'SNOWDROP VILLAGE',
] as const
const lateDay = (
  weekday: string,
  title: string,
  weather: PrimroseWeather,
  kinds: readonly PrimroseHazard[],
): PrimroseDay => ({
  weekday,
  title,
  weather,
  encounters: kinds.map((kind, i) => ({ kind, gap: i * 2 + (i % 2) })),
})
export const HILLTOP_DAYS: readonly PrimroseDay[] = [
  lateDay('MON', 'PUMPKINS DOWNHILL', 'sunny', [
    'pumpkin',
    'bin',
    'pumpkin',
    'cat',
  ]),
  lateDay('TUE', 'MIND THE GOAT', 'sunny', ['goat', 'pumpkin', 'goat', 'bin']),
  lateDay('WED', 'WIND AT YOUR BACK', 'breezy', [
    'gust',
    'goat',
    'pumpkin',
    'gust',
    'cat',
  ]),
  lateDay('THU', 'LEAVES ON THE LANE', 'breezy', [
    'leaves',
    'gust',
    'goat',
    'leaves',
    'pumpkin',
  ]),
  lateDay('FRI', 'ORCHARD APPLE DROP', 'breezy', [
    'apple',
    'goat',
    'leaves',
    'apple',
    'gust',
  ]),
  lateDay('SAT', 'HARVEST ROUND', 'sunny', [
    'pumpkin',
    'apple',
    'goat',
    'gust',
    'leaves',
    'apple',
  ]),
  lateDay('SUN', 'HEAVY PARCELS - BIG WHEEL', 'breezy', [
    'pumpkin',
    'goat',
    'apple',
    'gust',
    'leaves',
  ]),
]
export const SNOWDROP_DAYS: readonly PrimroseDay[] = [
  lateDay('MON', 'SNOWBALL SHADOWS', 'snowy', [
    'snowball',
    'bin',
    'snowball',
    'cat',
  ]),
  lateDay('TUE', 'SLEDS AT THE CROSSING', 'snowy', [
    'sled',
    'snowball',
    'sled',
    'bin',
  ]),
  lateDay('WED', 'SNOWMEN ON THE LANE', 'snowy', [
    'snowman',
    'sled',
    'snowball',
    'snowman',
    'bin',
  ]),
  lateDay('THU', 'WATCH THE ICE', 'snowy', [
    'ice',
    'snowman',
    'sled',
    'ice',
    'snowball',
  ]),
  lateDay('FRI', 'CAROLS AT TWILIGHT', 'evening', [
    'carols',
    'ice',
    'snowman',
    'snowball',
    'sled',
  ]),
  lateDay('SAT', 'PORCH LIGHTS', 'evening', [
    'snowball',
    'sled',
    'carols',
    'ice',
    'snowman',
    'carols',
  ]),
  lateDay('SUN', 'HEAVY PARCELS - SNOW PLOUGH', 'evening', [
    'ice',
    'carols',
    'sled',
    'snowball',
    'snowman',
  ]),
]
export const GRAND_DAY = 29
export const GRAND_HAZARDS: readonly PrimroseHazard[] = [
  'cat',
  'bin',
  'car',
  'sprinkler',
  'puppy',
  'kite',
  'puddle',
  'crossing',
  'van',
  'pigeons',
  'bubbles',
  'roadworks',
  'trolley',
  'pumpkin',
  'goat',
  'gust',
  'leaves',
  'apple',
  'snowball',
  'sled',
  'snowman',
  'ice',
  'carols',
]
const GRAND_PLAN: PrimroseDay = {
  weekday: 'VALLEY DAY',
  title: 'DELIVER TO EVERY HOME',
  weather: 'sunny',
  encounters: GRAND_HAZARDS.map((kind, i) => ({
    kind,
    gap: Math.floor((i * 63) / GRAND_HAZARDS.length),
  })),
}
export const deliveryDay = (day: number): PrimroseDay | null =>
  day === GRAND_DAY
    ? GRAND_PLAN
    : isSnowdrop(day)
      ? (SNOWDROP_DAYS[day - 22] ?? null)
      : isHilltop(day)
        ? (HILLTOP_DAYS[day - 15] ?? null)
        : isMaple(day)
          ? (MAPLE_DAYS[day - 8] ?? null)
          : day === 7
            ? PRIMROSE_SUNDAY
            : (PRIMROSE_DAYS[day - 1] ?? null)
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

export const MAPLE_LANDMARKS: readonly StreetLandmark[] = [
  { gap: 0, kind: 'crossing', side: 'left', opens: 1 },
  { gap: 2, kind: 'shop', side: 'right', opens: 1 },
  { gap: 4, kind: 'crossing', side: 'right', opens: 1 },
  { gap: 5, kind: 'park', side: 'right', opens: 1 },
  { gap: 7, kind: 'shop', side: 'left', opens: 2 },
  { gap: 9, kind: 'side-road', side: 'left', opens: 3 },
  { gap: 10, kind: 'crossing', side: 'left', opens: 4 },
]
export const deliveryLandmarks = (day: number): StreetLandmark[] =>
  day === GRAND_DAY
    ? [7, 14, 21, 28].flatMap((end, district) =>
        deliveryLandmarksForWeek(end).map((l) => ({
          ...l,
          gap: l.gap + district * 16,
        })),
      )
    : deliveryLandmarksForWeek(day)
const deliveryLandmarksForWeek = (day: number): StreetLandmark[] =>
  isMaple(day)
    ? MAPLE_LANDMARKS.filter((l) => day - 7 >= l.opens)
    : isHilltop(day) || isSnowdrop(day)
      ? PRIMROSE_LANDMARKS.filter((l) => ((day - 1) % 7) + 1 >= l.opens)
      : primroseLandmarks(day)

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

export const MAPLE_SEGMENTS: readonly StreetSegment[] = [
  { id: 'maple-bakery', side: 'right', length: 350, opens: 1, grade: 0 },
  { id: 'maple-florist', side: 'left', length: 390, opens: 1, grade: 0 },
  { id: 'maple-post', side: 'right', length: 360, opens: 1, grade: 0 },
  { id: 'maple-cafe', side: 'left', length: 410, opens: 1, grade: 0 },
  { id: 'maple-books', side: 'left', length: 350, opens: 1, grade: 0 },
  { id: 'maple-toys', side: 'right', length: 380, opens: 1, grade: 0 },
  { id: 'maple-chemist', side: 'left', length: 370, opens: 1, grade: 0 },
  { id: 'maple-hall', side: 'right', length: 400, opens: 1, grade: 0 },
  { id: 'maple-gallery', side: 'right', length: 340, opens: 1, grade: 0 },
  { id: 'maple-cheese', side: 'left', length: 370, opens: 1, grade: 0 },
  { id: 'maple-tea', side: 'right', length: 390, opens: 1, grade: 0 },
  { id: 'maple-music', side: 'left', length: 350, opens: 1, grade: 0 },
  { id: 'maple-tailor', side: 'right', length: 380, opens: 2, grade: 0 },
  { id: 'maple-fountain', side: 'left', length: 380, opens: 3, grade: 0 },
  { id: 'maple-gifts', side: 'left', length: 360, opens: 5, grade: 0 },
  { id: 'maple-corner', side: 'right', length: 410, opens: 6, grade: 0 },
]
const HILLTOP_NAMES = [
  'acorn',
  'cider',
  'goat',
  'orchard',
  'mill',
  'hill',
  'creamery',
  'windmill',
  'pumpkin',
  'bramble',
  'lookout',
  'farm',
  'hayloft',
  'barn',
  'ridge',
  'cheese',
]
const SNOWDROP_NAMES = [
  'fir',
  'sled',
  'cocoa',
  'star',
  'glove',
  'candle',
  'frost',
  'pine',
  'carol',
  'lantern',
  'snowman',
  'bell',
  'icicle',
  'hearth',
  'holly',
  'square',
]
const HILLTOP_GRADES: readonly StreetSegment['grade'][] = [
  1, 1, -1, -1, 0, 1, -1, 0, 1, 1, -1, 0, -1, 1, 0, 1,
]
const lateSegments = (
  prefix: string,
  names: readonly string[],
  hill: boolean,
): StreetSegment[] =>
  names.map((name, i) => ({
    id: prefix + '-' + name,
    side: i % 4 === 0 || i % 4 === 3 ? 'left' : 'right',
    length: 350 + [0, 50, 30, 70][i % 4]!,
    opens: i < 12 ? 1 : [2, 3, 5, 6][i - 12]!,
    grade: hill ? HILLTOP_GRADES[i]! : 0,
  }))
export const HILLTOP_SEGMENTS = lateSegments('hill', HILLTOP_NAMES, true)
export const SNOWDROP_SEGMENTS = lateSegments('snow', SNOWDROP_NAMES, false)
export function deliveryStreet(day: number) {
  if (day === GRAND_DAY) {
    let offset = PRIMROSE_LEAD_IN
    return [
      PRIMROSE_SEGMENTS,
      MAPLE_SEGMENTS,
      HILLTOP_SEGMENTS,
      SNOWDROP_SEGMENTS,
    ].flatMap((segments, district) =>
      segments.map((s) => {
        const start = offset
        offset += s.length
        return { ...s, id: district + '-' + s.id, start, end: offset }
      }),
    )
  }
  if (day < 8 || day > 28) return primroseStreet(day)
  const segments = isHilltop(day)
    ? HILLTOP_SEGMENTS
    : isSnowdrop(day)
      ? SNOWDROP_SEGMENTS
      : MAPLE_SEGMENTS
  let offset = PRIMROSE_LEAD_IN
  return segments
    .filter((s) => ((day - 1) % 7) + 1 >= s.opens)
    .map((s) => {
      const start = offset
      offset += s.length
      return { ...s, start, end: offset }
    })
}
export const deliveryGapY = (day: number, gap: number) => {
  const segment = deliveryStreet(
    day === GRAND_DAY ? GRAND_DAY : (neighbourhood(day) + 1) * 7,
  )[gap]!
  return -(segment.start + segment.length / 2)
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

export const TROLLEY_SLALOM_LENGTH = 1120
export const TROLLEY_SLALOM_RAMPS = [
  { offset: 270, x: 111 },
  { offset: 746, x: 145 },
] as const
export const TROLLEY_SLALOM_TARGETS: readonly ParkTarget[] = [
  { offset: 100, x: 62, airborne: false },
  { offset: 210, x: 193, airborne: false },
  { offset: 308, x: 63, airborne: true },
  { offset: 435, x: 194, airborne: false },
  { offset: 565, x: 64, airborne: false },
  { offset: 688, x: 193, airborne: false },
  { offset: 784, x: 193, airborne: true },
  { offset: 920, x: 62, airborne: false },
  { offset: 1030, x: 193, airborne: false },
]

export const HILL_JUMP = {
  name: 'HILL JUMP',
  length: 1200,
  ramps: [
    { offset: 220, x: 116 },
    { offset: 550, x: 140 },
    { offset: 910, x: 116 },
  ],
  targets: [
    { offset: 110, x: 65, airborne: false },
    { offset: 255, x: 65, airborne: true },
    { offset: 390, x: 191, airborne: false },
    { offset: 585, x: 191, airborne: true },
    { offset: 755, x: 64, airborne: false },
    { offset: 945, x: 65, airborne: true },
    { offset: 1090, x: 192, airborne: false },
  ],
}
export const SLEDGE_RUN = {
  name: 'SLEDGE RUN',
  length: 1180,
  ramps: [
    { offset: 320, x: 139 },
    { offset: 770, x: 112 },
  ],
  targets: [
    { offset: 110, x: 63, airborne: false },
    { offset: 220, x: 193, airborne: false },
    { offset: 354, x: 193, airborne: true },
    { offset: 520, x: 65, airborne: false },
    { offset: 660, x: 192, airborne: false },
    { offset: 804, x: 64, airborne: true },
    { offset: 980, x: 193, airborne: false },
  ],
}
export function deliveryCourse(day: number) {
  if (day === GRAND_DAY)
    return { name: 'GRAND DELIVERY', length: 0, ramps: [], targets: [] }
  if (isHilltop(day)) return HILL_JUMP
  if (isSnowdrop(day)) return SLEDGE_RUN
  return isMaple(day)
    ? {
        name: 'TROLLEY SLALOM',
        length: TROLLEY_SLALOM_LENGTH,
        ramps: TROLLEY_SLALOM_RAMPS,
        targets: TROLLEY_SLALOM_TARGETS,
      }
    : {
        name: 'PARK LOOP',
        length: PARK_LOOP_LENGTH,
        ramps: PARK_LOOP_RAMPS,
        targets: PARK_LOOP_TARGETS,
      }
}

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
      ? day === GRAND_DAY
        ? 'BLOSSOM VALLEY IN FULL BLOOM!'
        : NEIGHBOURHOODS[neighbourhood(day)] + ' IN FULL BLOOM!'
      : signups > 0
        ? 'NEW NEIGHBOURS JOIN!'
        : cancellations > 0
          ? 'GARDENS NEED SOME CARE'
          : requestsMet > 1
            ? 'SPECIAL DELIVERIES!'
            : 'A FRESH DAY IN THE VALLEY'
  return {
    day,
    weekday: deliveryDay(day)?.weekday ?? 'DAY',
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
