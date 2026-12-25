// Source: Conductor projects/kr-arcade/art/EXTERIOR-SIDE-PANELS.yaml
// Completed ArtImage receipts, 2026-12-24. File access is independently authorized.
export type ArcadeExteriorArt = Readonly<{ left: number; right: number }>

export const ARCADE_EXTERIOR_ART: Readonly<Record<string, ArcadeExteriorArt>> =
  {
    'dune-digger-dash': { left: 291185, right: 291186 },
    'superkate-spectrum': { left: 291187, right: 291188 },
    'butterfly-blaster': { left: 291189, right: 291190 },
    'battery-maze': { left: 291191, right: 291192 },
    'rescue-rally': { left: 291193, right: 291194 },
    'sink-suds': { left: 291195, right: 291196 },
    'pipe-pals': { left: 291197, right: 291198 },
    'butterfly-joust': { left: 291199, right: 291200 },
    'kind-pinball': { left: 291201, right: 291202 },
    'gloom-invaders': { left: 291203, right: 291204 },
    'hedgehog-crossing': { left: 291205, right: 291206 },
    'ribbon-riders': { left: 291207, right: 291208 },
    'burrow-buddy': { left: 291209, right: 291210 },
    'repair-rampage': { left: 291211, right: 291212 },
    'kindness-gauntlet': { left: 291213, right: 291214 },
    'prize-show-panic': { left: 291215, right: 291216 },
    'zuzu-ghost-trail': { left: 291217, right: 291218 },
    'station-sweep': { left: 291219, right: 291220 },
    'rain-catcher': { left: 291221, right: 291222 },
    'brick-bloom': { left: 291223, right: 291224 },
    'seed-lander': { left: 291225, right: 291226 },
    'pixel-hop': { left: 291227, right: 291228 },
    'glitch-garden': { left: 291229, right: 291230 },
    'quilt-quest': { left: 291231, right: 291232 },
    'cocoa-counter': { left: 291233, right: 291234 },
    'seed-burst': { left: 291235, right: 291236 },
    'lantern-swarm': { left: 291237, right: 291260 },
    'rover-ramble': { left: 291261, right: 291262 },
    'cable-crawler': { left: 291263, right: 291264 },
    'petal-post': { left: 291265, right: 291266 },
    'bumper-bubbles': { left: 291267, right: 291268 },
    'crate-stack-shuffle': { left: 291269, right: 291282 },
    'lamp-lighter-run': { left: 291283, right: 291284 },
    'zuzu-pinball': { left: 291285, right: 291286 },
    'bhop-ring': { left: 291287, right: 291288 },
    'chessweeper-triple': { left: 291289, right: 291290 },
    'zuzu-showdown': { left: 291291, right: 291292 },
    'save-the-plumber': { left: 291293, right: 291294 },
    'rainbow-bullet-hell-space-princess': { left: 291295, right: 291296 },
  }

export function arcadeExteriorArt(slug: string): ArcadeExteriorArt | undefined {
  return Object.hasOwn(ARCADE_EXTERIOR_ART, slug)
    ? ARCADE_EXTERIOR_ART[slug]
    : undefined
}

export function arcadeExteriorPanelId(
  slug: string | undefined,
  side: string | undefined,
): number | undefined {
  if (!slug || (side !== 'left' && side !== 'right')) return undefined
  const canonical =
    slug === 'chessweeper'
      ? 'chessweeper-triple'
      : slug === 'space-princess'
        ? 'rainbow-bullet-hell-space-princess'
        : slug
  return arcadeExteriorArt(canonical)?.[side]
}
