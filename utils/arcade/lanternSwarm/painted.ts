// /utils/arcade/lanternSwarm/painted.ts
//
// Painted gameplay art for Lantern Swarm (kr-arcade t-192): zone skies, the player's lantern and
// the moth, escort and queen. Every draw falls back to the code-drawn art until its file is live.

import { arcadeArt } from '../paintedArt'
import type { SkyName } from './zones'

export const LANTERN_SWARM_PAINTED = {
  skyRooftop: arcadeArt('lantern-swarm', 'sky-rooftop'),
  skyOrchard: arcadeArt('lantern-swarm', 'sky-orchard'),
  skyRiver: arcadeArt('lantern-swarm', 'sky-river'),
  lantern: arcadeArt('lantern-swarm', 'lantern'),
  moth: arcadeArt('lantern-swarm', 'moth'),
  escort: arcadeArt('lantern-swarm', 'escort'),
  queen: arcadeArt('lantern-swarm', 'queen'),
} as const

/** The painted plate for a zone's sky (its near rooftops, treetops or river included), if any. */
export function paintedSky(sky: SkyName): string | null {
  if (sky === 'rooftop') return LANTERN_SWARM_PAINTED.skyRooftop
  if (sky === 'orchard') return LANTERN_SWARM_PAINTED.skyOrchard
  if (sky === 'river') return LANTERN_SWARM_PAINTED.skyRiver
  return null
}
