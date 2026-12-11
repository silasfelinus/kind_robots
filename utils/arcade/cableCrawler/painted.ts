// /utils/arcade/cableCrawler/painted.ts
//
// Cable Crawler's painted gameplay art (conductor kr-arcade t-192, ledger
// projects/kr-arcade/art/CABINET-PAINTED-C.yaml). Every entry keeps its code-drawn version as the
// fallback until the render is delivered to /images/arcade/cable-crawler/<name>.webp.

import { arcadeArt } from '../paintedArt'

const art = (name: string) => arcadeArt('cable-crawler', name)

/** Board floors by component id, under the code-drawn walls; other components keep their bands. */
export const PAINTED_BOARDS: Readonly<Record<string, string>> = {
  'power-strip': art('board-power-strip'),
  'ram-rows': art('board-ram-rows'),
  'cooling-fan': art('board-cooling-fan'),
}

/** The plug head, painted pointing up (rotated to the crawl direction): mouth shut, then open. */
export const PAINTED_PLUG = [art('plug-head'), art('plug-head-chomp')] as const

export const PAINTED_STATIC_BUG = art('glitch-static-bug')
export const PAINTED_GLITCH_SPRITE = art('glitch-sprite-ghost')

/** Spark art by spark look; only the Power Strip's bolt is painted. */
export const PAINTED_SPARKS: Readonly<Record<string, string>> = {
  bolt: art('spark-bolt'),
}

export const PAINTED_BYTE = art('golden-byte')
export const PAINTED_SOCKET = art('socket')

/** Every painted path this cabinet draws (the manifest test checks it against the ledger). */
export const CABLE_CRAWLER_PAINTED: readonly string[] = [
  ...Object.values(PAINTED_BOARDS),
  ...PAINTED_PLUG,
  PAINTED_STATIC_BUG,
  PAINTED_GLITCH_SPRITE,
  ...Object.values(PAINTED_SPARKS),
  PAINTED_BYTE,
  PAINTED_SOCKET,
]
