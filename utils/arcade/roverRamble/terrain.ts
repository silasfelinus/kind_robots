import type { MusicLoop } from '../sound'
import type { PlaceKind, Placement } from './course'

export type TerrainKind =
  PlaceKind | 'bridge' | 'icicle' | 'vent' | 'geyser' | 'lava'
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

export type GuardianKind = 'grinder' | 'kiln'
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
  grinder: 'GLACIER GRINDER',
  kiln: 'KILN CRAWLER',
} as const

export function guardianForSection(section: number): GuardianKind | null {
  return section === 10 ? 'grinder' : section === 15 ? 'kiln' : null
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
  grinder: ['ZAP THE HEADLAMPS', 'JUMP THE CREVASSES', 'ZAP THE PLOUGH BLADE'],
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
const GUARDIAN = music(
  148,
  'C4 . C4 D#4 . G4 F4 . C4 . D#4 G4 . F4 D#4 .',
  'C3 . C3 . G2 . G2 . C3 . C3 . A#2 . G2 .',
)

export function rallyMusic(moon: number, guardian: boolean): MusicLoop {
  return guardian ? GUARDIAN : moon === 1 ? RIME : moon === 2 ? CINDER : PEBBLE
}
