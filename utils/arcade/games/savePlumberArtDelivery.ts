// Pure delivery contract for curated Save the Plumber Gen-2 keepers.
// Shared by the game (runtime paths), the admin delivery route and its tests.
// Kept free of canvas/game imports so the server route can load it cheaply.

const ROOT = '/images/arcade/save-the-plumber'

export type PlumberKeeper = {
  /** Runtime URL the game loads; always under /images/arcade/save-the-plumber. */
  path: string
  /** DONE ArtJob that rendered the keeper (Conductor GEN2-ROUND-1 ledger). */
  job: number
  /** Its ArtImage; delivery refuses any other source for this path. */
  image: number
}

// Approved GEN2-ROUND-1 keepers (Conductor save-the-plumber t-024, curated
// 2026-11-02 PT). These destinations are the delivery contract, not proof of
// media shipment. Each retains a loaded-image fallback in the game.
export const BLUEBELL_GEN2_ART = {
  sky: { path: `${ROOT}/skies/world-1.webp`, job: 43389, image: 251324 },
  vista: { path: `${ROOT}/vistas/world-1.webp`, job: 43391, image: 251325 },
  fortress: {
    path: `${ROOT}/level-types/fortress.webp`,
    job: 43435,
    image: 251347,
  },
  hush: {
    path: `${ROOT}/level-types/hush-house.webp`,
    job: 43438,
    image: 251373,
  },
  chapel: {
    path: `${ROOT}/level-types/valve-chapel.webp`,
    job: 43440,
    image: 251374,
  },
} as const satisfies Record<string, PlumberKeeper>

export type BluebellKeeperKey = keyof typeof BLUEBELL_GEN2_ART

export const BLUEBELL_KEEPER_KEYS = Object.keys(
  BLUEBELL_GEN2_ART,
) as BluebellKeeperKey[]

/**
 * Select which pinned keepers to deliver. Callers may only name keys; the
 * destination path and ArtImage source are fixed in source, so no request can
 * write an arbitrary file or bind a different image to a runtime slot.
 * Omitted input means every keeper.
 */
export function parsePlumberKeeperKeys(input: unknown): BluebellKeeperKey[] {
  if (typeof input === 'undefined') return [...BLUEBELL_KEEPER_KEYS]
  if (
    !Array.isArray(input) ||
    input.length < 1 ||
    input.length > BLUEBELL_KEEPER_KEYS.length
  ) {
    throw new Error(
      `Expected 1-${BLUEBELL_KEEPER_KEYS.length} Save the Plumber keeper keys.`,
    )
  }
  const seen = new Set<string>()
  return input.map((key) => {
    if (
      typeof key !== 'string' ||
      !BLUEBELL_KEEPER_KEYS.includes(key as BluebellKeeperKey)
    ) {
      throw new Error(`Unknown Save the Plumber keeper: ${String(key)}.`)
    }
    if (seen.has(key)) throw new Error(`Duplicate keeper: ${key}.`)
    seen.add(key)
    return key as BluebellKeeperKey
  })
}

/** Path below the mounted IMAGES_PATH share for a pinned keeper URL. */
export function plumberKeeperShareRelative(keeper: PlumberKeeper): string {
  if (
    !keeper.path.startsWith(`${ROOT}/`) ||
    !/^[a-z0-9/._-]+\.webp$/.test(keeper.path) ||
    keeper.path.includes('..')
  ) {
    throw new Error(`Unsafe keeper path: ${keeper.path}.`)
  }
  return keeper.path.slice('/images/'.length)
}
