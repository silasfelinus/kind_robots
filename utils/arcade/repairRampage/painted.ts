// /utils/arcade/repairRampage/painted.ts
//
// Repair Rampage's painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/repair-rampage/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('repair-rampage', name)

/** Skies by tour region, behind the code-built towers; the other regions keep the dusk skyline. */
export const PAINTED_SKIES: Readonly<Record<string, string>> = {
  Harbourside: art('sky-harbourside'),
  'Old Brick Town': art('sky-old-brick-town'),
  'Hilltop Village': art('sky-hilltop-village'),
}

/** Bolt (crew kind 0): front for standing, walking, falling and punching; back while climbing. */
export const PAINTED_BOLT = {
  front: art('bolt-front'),
  climb: art('bolt-climb'),
} as const

export const PAINTED_KITTEN = art('kitten')
export const PAINTED_DRONE = art('news-drone')

/** Window glass: mended (lit) and storm-broken. */
export const PAINTED_WINDOWS = {
  lit: art('window-lit'),
  broken: art('window-broken'),
} as const

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const REPAIR_RAMPAGE_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_SKIES),
  ...Object.values(PAINTED_BOLT),
  PAINTED_KITTEN,
  PAINTED_DRONE,
  ...Object.values(PAINTED_WINDOWS),
]
