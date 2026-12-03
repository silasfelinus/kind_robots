export type RainWeather =
  | 'hail'
  | 'rain'
  | 'moth'
  | 'sleet'
  | 'snowball'
  | 'dust-devil'
  | 'ice-crow'
  | 'storm-kite'
  | 'sea-spray'
  | 'comet'
  | 'rainbow-sprite'
  | 'festival-kite'

export function friendlyWeather(kind: RainWeather) {
  return (
    kind === 'rain' || kind === 'festival-kite' || kind === 'rainbow-sprite'
  )
}

export function weatherSpeed(kind: RainWeather) {
  if (kind === 'comet') return 1.7
  if (kind === 'sea-spray') return 1.35
  if (kind === 'ice-crow') return 1.25
  if (kind === 'dust-devil' || kind === 'storm-kite') return 0.75
  return 1
}

export function weatherDrift(kind: RainWeather, age: number) {
  if (kind === 'dust-devil') return Math.sin(age / 10) * 0.8
  if (kind === 'storm-kite' || kind === 'festival-kite')
    return Math.sin(age / 18) * 0.45
  if (kind === 'ice-crow') return Math.sin(age / 26) * 0.25
  return 0
}

export const LATE_GARDEN_SKIES: Record<string, string[]> = {
  'Desert Oasis': ['#663c41', '#ad6551', '#dc9362', '#efbb7a'],
  'Mountain Tea Garden': ['#24365c', '#496789', '#83a3ba', '#c9e3e9'],
  'Seaside Cliffs': ['#133b59', '#24687a', '#5593a0', '#efb09c'],
  'Aurora Greenhouse': ['#10142c', '#202a54', '#2f636c', '#725393'],
  'Rainbow Garden': ['#382760', '#385e87', '#399880', '#f2ad74'],
}

export type RainWave = {
  garden: string
  name: string
  number: number
  localWave: number
  hailCount: number
  rainShare: number
  wind: number
  skyBand: number
  par: number
  threatMix: readonly RainWeather[]
}

const GARDENS = [
  { name: 'Orchard Hills', mix: ['hail', 'rain', 'moth'] },
  { name: 'Terrace Paddies', mix: ['hail', 'rain', 'sleet', 'moth'] },
  {
    name: 'Desert Oasis',
    mix: ['hail', 'rain', 'dust-devil', 'moth'],
  },
  {
    name: 'Mountain Tea Garden',
    mix: ['hail', 'rain', 'snowball', 'ice-crow'],
  },
  {
    name: 'Seaside Cliffs',
    mix: ['hail', 'rain', 'storm-kite', 'sea-spray'],
  },
  {
    name: 'Aurora Greenhouse',
    mix: [
      'hail',
      'rain',
      'snowball',
      'dust-devil',
      'ice-crow',
      'storm-kite',
      'sea-spray',
      'comet',
      'rainbow-sprite',
    ],
  },
] as const

export const RAIN_GARDENS = GARDENS.map((garden) => garden.name)

export function rainWaveForLevel(level: number): RainWave {
  const safe = Math.max(1, Math.floor(Number.isFinite(level) ? level : 1))
  const index = (safe - 1) % 30
  const gardenIndex = Math.floor(index / 5)
  const localWave = (index % 5) + 1
  const garden = GARDENS[gardenIndex]!
  const mix = garden.mix.filter(
    (kind) => kind !== 'moth' || localWave >= 3 || gardenIndex > 0,
  ) as RainWeather[]
  const specialName = [
    'FIRST BLOOM',
    'FILL THE PADDIES',
    'EVERY DROP',
    'TEA HARVEST',
    'KITE FESTIVAL',
    'AURORA WATCH',
  ][gardenIndex]!
  const lateWind =
    gardenIndex === 2
      ? localWave % 2 === 0
        ? -0.23
        : 0.23
      : gardenIndex === 4
        ? localWave % 2 === 0
          ? -0.32
          : 0.32
        : 0
  return {
    garden: garden.name,
    name: localWave === 3 ? specialName : 'GARDEN WAVE',
    number: safe,
    localWave,
    hailCount:
      localWave === 3 && gardenIndex === 2
        ? 45
        : Math.min(40, 10 + (safe - 1) * 3),
    rainShare: gardenIndex === 2 ? 0.12 : 0.24 + (localWave % 3) * 0.06,
    wind:
      lateWind || (localWave >= 3 ? (localWave % 2 === 0 ? -0.12 : 0.12) : 0),
    skyBand: Math.floor((safe - 1) / 2) % 6,
    par: Math.round(75 + (safe - 1) * 12),
    threatMix: mix,
  }
}

/** One secret survival challenge, after the six Storm Spirits. */
export function rainbowGardenWave(): RainWave {
  return {
    garden: 'Rainbow Garden',
    name: 'RAINBOW GARDEN',
    number: 31,
    localWave: 1,
    hailCount: 54,
    rainShare: 0.3,
    wind: 0.18,
    skyBand: 5,
    par: 180,
    threatMix: [
      'hail',
      'rain',
      'moth',
      'sleet',
      'snowball',
      'dust-devil',
      'ice-crow',
      'storm-kite',
      'sea-spray',
      'comet',
      'rainbow-sprite',
    ],
  }
}

export function classicStormWave(level: number): RainWave {
  const wave = rainWaveForLevel(level)
  return {
    ...wave,
    garden: 'Classic Storm',
    name: 'CLASSIC STORM',
    localWave: 1,
    wind: 0,
    rainShare: 0,
    threatMix: ['hail'],
    hailCount: Math.min(60, wave.hailCount + Math.floor(level / 5)),
  }
}

export function weatherForVolley(
  wave: RainWave,
  sequence: number,
): RainWeather {
  if (wave.name === 'FIRST BLOOM' && sequence % 2 === 0) return 'rain'
  if (wave.name === 'EVERY DROP')
    return sequence % 3 !== 2
      ? 'rain'
      : sequence % 6 === 2
        ? 'dust-devil'
        : 'hail'
  if (wave.name === 'KITE FESTIVAL')
    return sequence % 5 === 4 ? 'festival-kite' : 'storm-kite'
  if (wave.garden === 'Terrace Paddies') {
    const beat = sequence % 8
    if (beat < 4) return 'rain'
    return beat === 6 ? 'sleet' : beat === 7 ? 'moth' : 'hail'
  }
  const roll = ((Math.abs(sequence) * 37 + wave.number * 13) % 100) / 100
  if (roll < wave.rainShare) return 'rain'
  const hazards = wave.threatMix.filter((kind) => kind !== 'rain')
  return hazards[Math.abs(sequence) % hazards.length] ?? 'hail'
}
