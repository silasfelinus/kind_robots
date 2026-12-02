import type { MusicLoop } from '../sound'
import type { PlaceKind, Placement } from './course'

export type TerrainKind =
  | PlaceKind
  | 'bridge'
  | 'icicle'
  | 'vent'
  | 'geyser'
  | 'lava'
  | 'crystal'
  | 'floating'
  | 'well'
  | 'flare'
  | 'mimic'
export type TerrainPlace = Omit<Placement, 'kind'> & { kind: TerrainKind }

export function terrainFor(
  moon: number,
  places: readonly Placement[],
): TerrainPlace[] {
  let holes = 0
  let rollers = 0
  let mines = 0
  return places.map((place) => {
    let kind: TerrainKind = place.kind
    if (moon === 1) {
      if (kind === 'crater' && ++holes % 3 === 1 && place.w < 45)
        kind = 'bridge'
      if (kind === 'roller' && ++rollers % 2 === 1) kind = 'icicle'
      if (kind === 'devil') kind = 'icicle'
    } else if (moon === 2) {
      if (kind === 'ramp') kind = 'geyser'
      if (kind === 'mine' && ++mines % 2 === 1) kind = 'vent'
      if (kind === 'roller' && ++rollers % 2 === 1) kind = 'lava'
    } else if (moon === 3) {
      if (kind === 'roller') kind = 'floating'
      if (kind === 'creeper') kind = 'crystal'
      if (kind === 'devil') kind = 'well'
    } else if (moon === 4) {
      if (kind === 'mine' && ++mines % 3 === 1) kind = 'flare'
      if (kind === 'rock' && ++rollers % 3 === 1) kind = 'mimic'
      if (kind === 'devil') kind = 'well'
      if (kind === 'creeper') kind = 'icicle'
    }
    return { ...place, kind }
  })
}

export function throttleGrip(moon: number, tyres: boolean): number {
  return moon === 1 ? (tyres ? 0.8 : 0.32) : 1
}

export function thermalPhase(tick: number): 'quiet' | 'warning' | 'active' {
  const phase = ((tick % 150) + 150) % 150
  return phase < 75 ? 'quiet' : phase < 105 ? 'warning' : 'active'
}

export type GuardianKind = 'tumble' | 'grinder' | 'kiln' | 'geode' | 'mischief'
export type Guardian = {
  kind: GuardianKind
  phase: 1 | 2 | 3
  health: number
  ticks: number
  x: number
  y: number
  gap: number | null
}

export const GUARDIAN_NAME = {
  tumble: 'THE BIG TUMBLE',
  grinder: 'GLACIER GRINDER',
  kiln: 'KILN CRAWLER',
  geode: 'GEODE MATRIARCH',
  mischief: 'BIG MISCHIEF',
} as const

export function guardianForSection(section: number): GuardianKind | null {
  return section === 5
    ? 'tumble'
    : section === 10
      ? 'grinder'
      : section === 15
        ? 'kiln'
        : section === 20
          ? 'geode'
          : section === 26
            ? 'mischief'
            : null
}

export function newGuardian(kind: GuardianKind): Guardian {
  return { kind, phase: 1, health: 3, ticks: 0, x: 0, y: 0, gap: null }
}

export function hitGuardian(b: Guardian): boolean {
  if (--b.health > 0) return false
  if (b.phase === 3) return true
  b.phase = b.phase === 1 ? 2 : 3
  b.health = b.kind === 'kiln' && b.phase === 2 ? 4 : 3
  b.ticks = 0
  b.gap = null
  return false
}

export const GUARDIAN_HINTS = {
  tumble: [
    'ZAP THE KNEES ON THE WIND-UP',
    'THREE ROLLERS - ZAP OR JUMP',
    'STAY LOW UNDER THE BOUNCE',
  ],
  grinder: ['ZAP THE HEADLAMPS', 'JUMP THE CREVASSES', 'ZAP THE PLOUGH BLADE'],
  geode: [
    'JUMP AND ZAP THE FACETS',
    'DODGE THE FLOATING SHARDS',
    'RIDE THE GRAVITY AND ZAP',
  ],
  mischief: [
    'JUMP THE BOMB CRATERS',
    'ZAP THE TRACTOR BEAM',
    'FULL SPEED ONTO THE RAMP',
  ],
  kiln: [
    'ZAP THE GLOWING SEGMENTS',
    'SHORTER ARCS - ZAP UP',
    'ZAP THE CRAWLER HEAD',
  ],
} as const

const music = (bpm: number, lead: string, bass: string): MusicLoop => ({
  bpm,
  stepsPerBeat: 2,
  tracks: [
    { steps: lead, type: 'triangle', vol: 0.035 },
    { steps: bass, type: 'square', vol: 0.022 },
    { steps: 'x . . . x . x . x . . . x . x .', noise: true, vol: 0.015 },
  ],
})
const PEBBLE = music(
  114,
  'C4 . E4 G4 . E4 D4 . A4 . G4 E4 . D4 C4 .',
  'C3 - . . G2 - . . A2 - . . G2 - . .',
)
const RIME = music(
  98,
  'D5 . . A4 . F4 . E4 D5 . . G4 . A4 . .',
  'D3 - . . F3 - . . G2 - . . A2 - . .',
)
const CINDER = music(
  136,
  'E4 G4 . E4 B4 . A4 G4 E4 . G4 B4 . A4 G4 .',
  'E3 . E3 . G2 . A2 . E3 . E3 . B2 . A2 .',
)
const PRISM = music(
  92,
  'E5 . G5 . B5 . G5 . F#5 . A5 . E5 . D5 .',
  'E3 - . . B2 - . . A2 - . . B2 - . .',
)
const DARK = music(
  104,
  'A3 . E4 . C4 . G4 . A4 . E4 . G4 . E4 .',
  'A2 - . . E2 - . . F2 - . . E2 - . .',
)
const GUARDIAN = music(
  148,
  'C4 . C4 D#4 . G4 F4 . C4 . D#4 G4 . F4 D#4 .',
  'C3 . C3 . G2 . G2 . C3 . C3 . A#2 . G2 .',
)

export function rallyMusic(moon: number, guardian: boolean): MusicLoop {
  return guardian
    ? GUARDIAN
    : moon === 1
      ? RIME
      : moon === 2
        ? CINDER
        : moon === 3
          ? PRISM
          : moon === 4
            ? DARK
            : PEBBLE
}
