import type { ArcadeSoundLike } from './types'
import type { ArcadeEventCue } from './soundtrackBriefs'
import type { ArcadeSoundName } from './sound'

export const CUE_FALLBACK: Record<ArcadeEventCue, ArcadeSoundName> = {
  pickup: 'pickup',
  danger: 'warn',
  impact: 'boom',
  victory: 'level',
}

/** The mixer chooses verified recordings or its oscillator fallback. Minimal game stubs still work. */
export function playEventCue(sound: ArcadeSoundLike, cue: ArcadeEventCue) {
  if (sound.playCue) sound.playCue(cue)
  else sound.play(CUE_FALLBACK[cue])
}
