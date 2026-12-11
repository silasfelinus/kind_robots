// /utils/arcade/seedLander/painted.ts
//
// Seed Lander's painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/seed-lander/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('seed-lander', name)

/** Skies by theme, behind the code-drawn parallax ridges; other themes keep their banded skies. */
export const PAINTED_SKIES: Readonly<Record<string, string>> = {
  dawn: art('sky-meadow-isle'),
  downs: art('sky-windmill-downs'),
  gorge: art('sky-waterfall-gorge'),
}

/** The player's pod (untinted, cap closed). */
export const PAINTED_POD = art('pod')
export const PAINTED_CROW = art('crow')
/** The Old Scarecrow's body over his code-drawn post and reaching arms. */
export const PAINTED_SCARECROW = art('scarecrow-boss')
export const PAINTED_CRATE = art('cargo-crate')
export const PAINTED_SUNFLOWER = art('sunflower')
export const PAINTED_ACORN = art('golden-acorn')

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const SEED_LANDER_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_SKIES),
  PAINTED_POD,
  PAINTED_CROW,
  PAINTED_SCARECROW,
  PAINTED_CRATE,
  PAINTED_SUNFLOWER,
  PAINTED_ACORN,
]
