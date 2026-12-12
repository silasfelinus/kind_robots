// /utils/arcade/bumperBubbles/painted.ts
//
// Bumper Bubbles' painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/bumper-bubbles/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('bumper-bubbles', name)

/** Backdrops by wing theme; the other wings keep their code-drawn skies. */
export const PAINTED_BACKDROPS: Readonly<Record<string, string>> = {
  bottling: art('backdrop-bottling'),
  gardens: art('backdrop-gardens'),
  lagoon: art('backdrop-lagoon'),
}

/** The player-one (teal) robot; other seats keep their pixel robots so colours still tell seats apart. */
export const PAINTED_ROBOT = art('robot')

/** The Bottling Hall's four grumps, by kind. */
export const PAINTED_GRUMPS: Readonly<Record<string, string>> = {
  waddler: art('grump-waddler'),
  hopper: art('grump-hopper'),
  dasher: art('grump-dasher'),
  climber: art('grump-climber'),
}

/** The treat ladder's first rung (tier 0). */
export const PAINTED_TREATS: readonly string[] = [art('treat-cherry-fizz')]

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const BUMPER_BUBBLES_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_BACKDROPS),
  PAINTED_ROBOT,
  ...Object.values(PAINTED_GRUMPS),
  ...PAINTED_TREATS,
]
