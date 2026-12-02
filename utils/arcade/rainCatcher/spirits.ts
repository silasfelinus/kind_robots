// Authored encounters for the end of the first two gardens.
export type SpiritKind = 'nimbus' | 'drummer'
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
} as const

export function spiritForWave(wave: number): SpiritKind | null {
  const gardenWave = ((wave - 1) % 30) + 1
  return gardenWave === 5 ? 'nimbus' : gardenWave === 10 ? 'drummer' : null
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
