// /utils/arcade/prizeShow/paintedArt.ts
//
// Prize Show Panic's painted gameplay art (conductor kr-arcade t-192, ledger
// CABINET-PAINTED-A.yaml): an arena floor for the studio, kitchen and concert sets, Sparkle, the
// three commonest party crashers and the three show prizes. Each draw keeps the code-drawn art as
// its fallback; the galaxy set, the other contestants and crashers stay code-drawn.
import { arcadeArt } from '../paintedArt'
import type { CrasherKind } from './roster'
import type { SetId } from './season'

export const PAINTED_ART = {
  floors: {
    studio: arcadeArt('prize-show-panic', 'floor-studio'),
    kitchen: arcadeArt('prize-show-panic', 'floor-kitchen'),
    concert: arcadeArt('prize-show-panic', 'floor-concert'),
  } satisfies Partial<Record<SetId, string>>,
  sparkle: arcadeArt('prize-show-panic', 'sparkle'),
  crashers: {
    grabber: arcadeArt('prize-show-panic', 'crasher-grabber'),
    conga: arcadeArt('prize-show-panic', 'crasher-conga'),
    bouncer: arcadeArt('prize-show-panic', 'crasher-bouncer'),
  } satisfies Partial<Record<CrasherKind, string>>,
  prizes: {
    toaster: arcadeArt('prize-show-panic', 'prize-toaster'),
    cash: arcadeArt('prize-show-panic', 'prize-cash'),
    car: arcadeArt('prize-show-panic', 'prize-car'),
  },
} as const
