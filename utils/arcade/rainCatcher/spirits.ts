import type { RainWeather } from './waves'

export type SpiritKind =
  | 'nimbus'
  | 'drummer'
  | 'dust-bunny'
  | 'frost-owl'
  | 'squall-whale'
  | 'great-storm'
export type Spirit = {
  kind: SpiritKind
  phase: 1 | 2 | 3
  ticks: number
  volley: number
  cooldown: number
  lightning: { launcher: number; ticks: number } | null
  watered: number
}

export const SPIRITS = {
  nimbus: {
    name: 'NIMBUS',
    hints: [
      'CATCH THE HAIL PATTERNS',
      'AIM INTO THE SNEEZE',
      'LET THE TEARS WATER THE BEDS',
    ],
    volleys: [3, 3, 3],
    intervals: [150, 160, 100],
  },
  drummer: {
    name: 'MONSOON DRUMMER',
    hints: [
      'BLOOM OVER THE FLASHING LAUNCHER',
      'TWO BLOOMS FOR EACH DRUMSTICK',
      'CATCH ON THE THUNDER BEAT',
    ],
    volleys: [3, 3, 4],
    intervals: [150, 150, 90],
  },
  'dust-bunny': {
    name: 'DUST BUNNY',
    hints: [
      'CATCH THE DUST DEVILS',
      'LEAD THE DUNE HAIL',
      'BLOOM THROUGH THE SANDSTORM',
    ],
    volleys: [3, 4, 3],
    intervals: [170, 125, 150],
  },
  'frost-owl': {
    name: 'FROST OWL',
    hints: [
      'TWO BLOOMS FOR THE SNOWBALLS',
      'AIM LOW AND TAP TO THAW',
      'CATCH THE DIVING ICE CROWS',
    ],
    volleys: [3, 3, 3],
    intervals: [160, 150, 155],
  },
  'squall-whale': {
    name: 'SQUALL WHALE',
    hints: [
      'LET THE WATER SPOUT FALL',
      'CATCH THE SIDEWAYS SPRAY',
      'BLOOM LOW AGAINST THE TIDE',
    ],
    volleys: [3, 4, 4],
    intervals: [150, 155, 130],
  },
  'great-storm': {
    name: 'GREAT STORM',
    hints: [
      'EVERY WEATHER RETURNS',
      'AIM AWAY FROM THE STORM EYE',
      'BLOOM AT THE EYE: RED TO VIOLET',
    ],
    volleys: [5, 4, 4],
    intervals: [155, 150, 135],
  },
} as const

const GARDEN_SPIRITS: readonly SpiritKind[] = [
  'nimbus',
  'drummer',
  'dust-bunny',
  'frost-owl',
  'squall-whale',
  'great-storm',
]

export function spiritForWave(wave: number): SpiritKind | null {
  const gardenWave = ((wave - 1) % 30) + 1
  return gardenWave % 5 === 0 ? GARDEN_SPIRITS[gardenWave / 5 - 1]! : null
}

type WeatherSpawn = { kind: RainWeather; x: number; y: number }
const spawn = (kind: RainWeather, x: number, y = 48): WeatherSpawn => ({
  kind,
  x,
  y,
})

export function lateSpiritVolley(
  kind: SpiritKind,
  phase: 1 | 2 | 3,
  volley: number,
): WeatherSpawn[] {
  const side = volley % 2 === 0 ? 12 : 308
  if (kind === 'dust-bunny') {
    if (phase === 1) return [spawn('dust-devil', 80), spawn('dust-devil', 240)]
    if (phase === 2)
      return [
        spawn('hail', side),
        spawn('hail', 160),
        spawn('hail', 320 - side),
      ]
    return [spawn('dust-devil', 160), spawn('hail', 85), spawn('hail', 235)]
  }
  if (kind === 'frost-owl') {
    if (phase === 1) return [spawn('snowball', 72), spawn('snowball', 248)]
    if (phase === 2) return []
    return [spawn('ice-crow', side), spawn('hail', 160)]
  }
  if (kind === 'squall-whale') {
    if (phase === 1)
      return [
        spawn('rain', 70),
        spawn('rain', 130),
        spawn('hail', 160),
        spawn('rain', 190),
        spawn('rain', 250),
      ]
    return [
      spawn('sea-spray', side, phase === 2 ? 142 : 164),
      spawn('sea-spray', 320 - side, phase === 2 ? 156 : 174),
    ]
  }
  if (kind === 'great-storm') {
    if (phase === 1) {
      const weather = [
        'dust-devil',
        'snowball',
        'ice-crow',
        'storm-kite',
        'sea-spray',
      ] as const
      return [spawn(weather[volley % weather.length]!, 80), spawn('hail', 240)]
    }
    if (phase === 2)
      return [spawn('comet', 70), spawn('dust-devil', 160), spawn('comet', 250)]
    return [
      spawn('comet', 85),
      spawn('rainbow-sprite', 160),
      spawn('comet', 235),
    ]
  }
  return []
}

export function newSpirit(kind: SpiritKind): Spirit {
  return {
    kind,
    phase: 1,
    ticks: 0,
    volley: 0,
    cooldown: 30,
    lightning: null,
    watered: 0,
  }
}

export function nextSpiritPhase(spirit: Spirit) {
  if (spirit.phase === 3) return true
  spirit.phase = spirit.phase === 1 ? 2 : 3
  spirit.ticks = 0
  spirit.volley = 0
  spirit.cooldown = 60
  spirit.lightning = null
  return false
}

export function onThunderBeat(spirit: Spirit | null): boolean {
  return (
    spirit?.kind === 'drummer' &&
    spirit.phase === 3 &&
    (spirit.ticks % 90 < 12 || spirit.ticks % 90 >= 78)
  )
}
