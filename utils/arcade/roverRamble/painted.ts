// /utils/arcade/roverRamble/painted.ts
//
// Rover Ramble's painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/rover-ramble/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('rover-ramble', name)

/** Skies by moon index (Pebble, Rime, Cinder), behind the code-drawn scrolling ranges. */
export const PAINTED_SKIES: readonly string[] = [
  art('sky-pebble-moon'),
  art('sky-rime-moon'),
  art('sky-cinder-moon'),
]

/** The rover, wheels included (the plain rover; repaints keep their stripe over it). */
export const PAINTED_ROVER = art('rover')
export const PAINTED_SAUCER = art('saucer')
/** Boulders and rollers (a roller turns as it comes). */
export const PAINTED_BOULDER = art('boulder')
export const PAINTED_TANK = art('tank')
export const PAINTED_GEM = art('gem')

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const ROVER_RAMBLE_PAINTED: readonly string[] = [
  ...PAINTED_SKIES,
  PAINTED_ROVER,
  PAINTED_SAUCER,
  PAINTED_BOULDER,
  PAINTED_TANK,
  PAINTED_GEM,
]
