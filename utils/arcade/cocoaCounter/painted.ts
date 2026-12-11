// /utils/arcade/cocoaCounter/painted.ts
//
// Cocoa Counter's painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/cocoa-counter/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('cocoa-counter', name)

/** Back walls by venue id, behind the code-drawn counters; other venues keep their wallpaper. */
export const PAINTED_BACKDROPS: Readonly<Record<string, string>> = {
  snowdrop: art('backdrop-snowdrop-cafe'),
  seaside: art('backdrop-seaside-shack'),
  moonbase: art('backdrop-moonbase-milk-bar'),
}

/** The mug-bot behind the counter (both seats; the seat colour bar still marks Barista Battle). */
export const PAINTED_MUG_BOT = art('mug-bot')

/** Thirsty robots alternate between the two painted looks by their (cosmetic) colour. */
export const PAINTED_PATRONS = [
  art('patron-robot-blue'),
  art('patron-robot-pink'),
] as const

export const PAINTED_MUGS = {
  cocoa: art('mug-cocoa-full'),
  marshmallow: art('mug-marshmallow'),
  empty: art('mug-empty'),
} as const

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const COCOA_COUNTER_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_BACKDROPS),
  PAINTED_MUG_BOT,
  ...PAINTED_PATRONS,
  ...Object.values(PAINTED_MUGS),
]
