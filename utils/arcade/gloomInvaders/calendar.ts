// Spring and Summer's authored Weather calendar (kr-arcade/t-133).
// The original eight-front Weather and Classic Sky modes remain available.
import { WEATHER_FRONTS } from './weather'
import type { FormationSpec, Front, RainMix, Season } from './weather'

export type CalendarFront = Front & {
  month: string
  frontNumber: 1 | 2 | 3
  special: boolean
}

type Recipe = {
  sub: string
  formation: FormationSpec
  rain?: RainMix
}

const original = WEATHER_FRONTS
const grid = original[0]!.formation
const showers = original[2]!.formation
const thunder = original[3]!.formation
const squall = original[4]!.formation
const hail = original[5]!.formation

function month(
  name: string,
  season: Season,
  recipes: readonly [Recipe, Recipe, Recipe],
): CalendarFront[] {
  return recipes.map((recipe, index) => ({
    id: name.toLowerCase() + '-front-' + (index + 1),
    name: name + ' ' + (index + 1) + '/3',
    sub: recipe.sub,
    season,
    month: name,
    frontNumber: (index + 1) as 1 | 2 | 3,
    special: index === 1,
    formation: recipe.formation,
    rain: recipe.rain ?? { straight: 1 },
  }))
}

export const SPRING_SUMMER_FRONTS: readonly CalendarFront[] = [
  ...month('MARCH', 0, [
    {
      sub: 'CUMULUS GRID - THE FIRST RAIN',
      formation: grid,
    },
    {
      sub: 'FIRST SHOOTS - DRIZZLERS WATER THE SOIL',
      formation: original[1]!.formation,
    },
    {
      sub: 'MARCH REMIX - THE GARDEN AWAKENS',
      formation: {
        kind: 'grid',
        cols: 11,
        cellW: 22,
        rows: ['anvil', ['puff', 'drizzler'], 'drizzler', 'grump', 'grump'],
      },
    },
  ]),
  ...month('APRIL', 0, [
    {
      sub: 'SHOWERS - SPLITTER PUFFS',
      formation: showers,
    },
    {
      sub: 'RAINBOW HOUR - CROSSING RAIN CLOUDS',
      formation: {
        kind: 'drift',
        cols: 9,
        cellW: 26,
        rows: ['splitter', 'drizzler', 'puff', 'splitter', 'grump'],
        speeds: [0.8, 1.25, 0.6, 1.1, 0.9],
        descendEvery: 12,
      },
    },
    {
      sub: 'APRIL REMIX - DRIZZLE AND SPLIT',
      formation: {
        kind: 'drift',
        cols: 9,
        cellW: 26,
        rows: [['drizzler', 'splitter'], 'splitter', 'puff', 'grump', 'grump'],
        speeds: [1, 0.75, 1.35, 0.8, 1.1],
        descendEvery: 10,
      },
    },
  ]),
  ...month('MAY', 0, [
    {
      sub: 'KITE DAY - GAPS IN THE CLOUDS',
      formation: {
        kind: 'grid',
        cols: 7,
        cellW: 34,
        rows: ['windSock', 'puff', 'drizzler', 'grump'],
      },
    },
    {
      sub: 'KITE FESTIVAL - FIND THE CLEAR LANES',
      formation: {
        kind: 'drift',
        cols: 7,
        cellW: 34,
        rows: [['splitter', 'windSock'], 'puff', 'drizzler', 'grump'],
        speeds: [1, 0.6, 1.2, 0.8],
        descendEvery: 9,
      },
    },
    {
      sub: 'MAY REMIX - SPLITTERS IN THE WIND',
      formation: {
        kind: 'grid',
        cols: 9,
        cellW: 27,
        rows: [
          'windSock',
          ['splitter', 'drizzler'],
          'puff',
          'splitter',
          'grump',
        ],
      },
    },
  ]),
  ...month('JUNE', 1, [
    {
      sub: 'THUNDERHEAD ROWS - WATCH THE GROUND',
      formation: thunder,
    },
    {
      sub: 'BROWNOUT - THUNDERHEAD WARNING',
      formation: {
        kind: 'grid',
        cols: 9,
        cellW: 26,
        rows: ['thunderhead', 'puff', ['drizzler', 'thunderhead'], 'grump'],
      },
    },
    {
      sub: 'JUNE REMIX - THE STORM APPROACHES',
      formation: {
        kind: 'grid',
        cols: 11,
        cellW: 22,
        rows: [
          ['anvil', 'thunderhead'],
          'drizzler',
          ['puff', 'thunderhead'],
          'grump',
          'grump',
        ],
      },
    },
  ]),
  ...month('JULY', 1, [
    {
      sub: 'SQUALL LINE - RED EDGES DIVE',
      formation: squall,
    },
    {
      sub: 'PICNIC - KEEP YOUR GARDEN SAFE',
      formation: {
        kind: 'diagonal',
        cols: 9,
        cellW: 26,
        rows: ['diver', 'puff', ['diver', 'drizzler'], 'grump'],
        slope: 4,
      },
    },
    {
      sub: 'JULY REMIX - TWO CROSSING SQUALLS',
      formation: {
        kind: 'diagonal',
        cols: 11,
        cellW: 22,
        rows: [['anvil', 'diver'], 'splitter', 'diver', 'puff', 'grump'],
        slope: 5,
      },
    },
  ]),
  ...month('AUGUST', 1, [
    {
      sub: 'HAILSTORM - ICE BOUNCES ONCE',
      formation: hail,
    },
    {
      sub: 'HEAT HAZE - BEAM THE HAILERS',
      formation: {
        kind: 'grid',
        cols: 9,
        cellW: 24,
        rows: ['hailer', ['thunderhead', 'hailer'], 'puff', 'grump', 'grump'],
      },
    },
    {
      sub: 'AUGUST REMIX - HAIL AND LIGHTNING',
      formation: {
        kind: 'drift',
        cols: 9,
        cellW: 26,
        rows: ['hailer', 'thunderhead', 'hailer', 'splitter', 'grump'],
        speeds: [1, 0.7, 1.25, 0.8, 1.1],
        descendEvery: 10,
      },
    },
  ]),
]

const fog: FormationSpec = {
  kind: 'drift',
  cols: 9,
  cellW: 26,
  rows: ['fogVeil', ['fogVeil', 'puff'], 'drizzler', 'grump'],
  speeds: [0.6, 1.05, 0.8, 1.2],
  descendEvery: 13,
}
const leaves: FormationSpec = {
  kind: 'diagonal',
  cols: 9,
  cellW: 26,
  rows: ['tractor', ['tractor', 'splitter'], 'puff', 'grump'],
  slope: 5,
}
const spiral: FormationSpec = {
  kind: 'ring',
  rings: [
    { count: 14, radius: 52, kinds: ['sleetCloud', 'fogVeil'] },
    { count: 8, radius: 28, kinds: ['tractor', 'puff'] },
    { count: 1, radius: 0, kinds: 'thunderhead' },
  ],
  spin: 0.15,
}
const snow: FormationSpec = {
  kind: 'grid',
  cols: 9,
  cellW: 26,
  rows: ['snowCloud', ['snowCloud', 'hailer'], 'sleetCloud', 'puff'],
}
const jet: FormationSpec = {
  kind: 'jet',
  cols: 9,
  spacing: 34,
  rows: [
    'snowCloud',
    ['tractor', 'fogVeil'],
    'sleetCloud',
    'windSock',
    'grump',
  ],
  speeds: [1, -0.7, 1.25, -0.85, 0.6],
  descendEvery: 12,
}
const last: FormationSpec = {
  kind: 'grid',
  cols: 11,
  cellW: 22,
  rows: [
    ['thunderhead', 'tractor', 'snowCloud'],
    ['hailer', 'windSock', 'sleetCloud'],
    ['diver', 'fogVeil', 'splitter'],
    ['anvil', 'drizzler', 'puff'],
    'grump',
  ],
}
export const AUTUMN_WINTER_FRONTS: readonly CalendarFront[] = [
  ...month('SEPTEMBER', 2, [
    { sub: 'FOG BANKS - SHINE TO REVEAL', formation: fog },
    { sub: 'HARVEST MOON - FOLLOW THE LIGHT', formation: fog },
    {
      sub: 'SEPTEMBER REMIX - FOG AND SLEET',
      formation: {
        ...fog,
        kind: 'drift',
        cols: 9,
        cellW: 26,
        rows: ['fogVeil', 'sleetCloud', 'drizzler', 'puff', 'grump'],
        speeds: [0.8, 1, 0.6, 1.2, 0.9],
        descendEvery: 11,
      },
      rain: { straight: 2, sleet: 1 },
    },
  ]),
  ...month('OCTOBER', 2, [
    { sub: 'LEAF STORM - FREE THE UMBRELLAS', formation: leaves },
    { sub: 'SCARECROW - KEEP YOUR ALLY DRY', formation: leaves },
    {
      sub: 'OCTOBER REMIX - SWIRLING LEAVES',
      formation: {
        kind: 'diagonal',
        cols: 11,
        cellW: 22,
        slope: 4,
        rows: ['tractor', ['diver', 'windSock'], 'splitter', 'puff', 'grump'],
      },
    },
  ]),
  ...month('NOVEMBER', 2, [
    { sub: 'SPIRAL LOW - WATCH THE SLEET', formation: spiral },
    {
      sub: 'LONG NIGHT - THE SKY DARKENS',
      formation: spiral,
      rain: { straight: 1, sleet: 2 },
    },
    {
      sub: 'NOVEMBER REMIX - RINGS IN THE DARK',
      formation: {
        kind: 'ring',
        spin: 0.18,
        rings: [
          { count: 16, radius: 65, kinds: ['sleetCloud', 'tractor'] },
          { count: 8, radius: 30, kinds: ['fogVeil', 'diver'] },
          { count: 1, radius: 0, kinds: 'thunderhead' },
        ],
      },
    },
  ]),
  ...month('DECEMBER', 3, [
    { sub: 'SNOW CLOUDS - MELT THE DRIFTS', formation: snow },
    { sub: 'LANTERN NIGHT - GARDEN LIGHTS THE WAY', formation: snow },
    {
      sub: 'DECEMBER REMIX - SNOW AND ICE',
      formation: {
        kind: 'grid',
        cols: 9,
        cellW: 26,
        rows: ['snowCloud', 'hailer', 'sleetCloud', 'snowCloud', 'grump'],
      },
    },
  ]),
  ...month('JANUARY', 3, [
    { sub: 'JET STREAM - ROWS RACE BOTH WAYS', formation: jet },
    { sub: 'THAW - MELT EVERY SNOWY PLOT', formation: jet },
    {
      sub: 'JANUARY REMIX - REVERSE THE WIND',
      formation: {
        kind: 'jet',
        cols: 9,
        spacing: 34,
        rows: ['snowCloud', 'sleetCloud', 'fogVeil', 'diver', 'grump'],
        speeds: [-1, 0.9, -1.3, 0.8, -0.65],
        descendEvery: 10,
      },
    },
  ]),
  ...month('FEBRUARY', 3, [
    { sub: 'EVERYTHING AT ONCE - THE YEAR IN ONE SKY', formation: last },
    { sub: 'THE LAST GREY DAY - NO GAPS', formation: last },
    {
      sub: 'FEBRUARY REMIX - ALL THE WEATHER',
      formation: last,
      rain: { straight: 1, sleet: 2 },
    },
  ]),
]

export const CALENDAR_FRONTS = [
  ...SPRING_SUMMER_FRONTS,
  ...AUTUMN_WINTER_FRONTS,
]

export const RAINBOW_FRONTS = month('RAINBOW DAY', 0, [
  { sub: 'THE SECRET SKY - ALL TWELVE CHARMS', formation: last },
  { sub: 'RAINBOW RINGS - EVERY COLOUR', formation: spiral },
  { sub: 'FESTIVAL - SHINE ON EVERY CLOUD', formation: jet },
])

export function calendarFront(wave: number): CalendarFront {
  const index = Math.max(0, Math.floor(wave) - 1)
  return index < 36
    ? CALENDAR_FRONTS[index]!
    : RAINBOW_FRONTS[(index - 36) % RAINBOW_FRONTS.length]!
}
