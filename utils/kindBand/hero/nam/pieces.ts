// The files a set is built from. Both versions read one list, fetch what it
// names and check every byte before using it. A set with a core piece missing
// is not used at all: the place built in code stays. Any other piece can fail
// alone, and only that piece is left out.

export type PieceFile = {
  file: string
  bytes: number
  sha256: string
  /** The set cannot stand without it. */
  core?: boolean
}
export type SetFiles = ReadonlyMap<string, ArrayBuffer>

const MAX_BYTES = 8 * 1024 * 1024
const PATIENCE = 45_000

const isPiece = (value: unknown): value is PieceFile => {
  const piece = value as Partial<PieceFile> | null
  return (
    !!piece &&
    typeof piece.file === 'string' &&
    /^[a-z0-9-]+\.(glb|webp|json)$/.test(piece.file) &&
    Number.isSafeInteger(piece.bytes) &&
    piece.bytes! > 0 &&
    piece.bytes! <= MAX_BYTES &&
    typeof piece.sha256 === 'string' &&
    /^[a-f0-9]{64}$/.test(piece.sha256)
  )
}

/** The pieces of one set, or null when the list cannot be trusted. */
export function readManifest(value: unknown, set: string): PieceFile[] | null {
  const book = value as { version?: unknown; sets?: Record<string, unknown> }
  const list = book?.version === 1 ? book.sets?.[set] : null
  return Array.isArray(list) && list.length && list.every(isPiece) ? list : null
}

async function sound(data: ArrayBuffer, piece: PieceFile) {
  if (data.byteLength !== piece.bytes) return false
  // Only a page opened over plain http lacks this; the size still has to fit.
  if (!globalThis.crypto?.subtle) return true
  const digest = await crypto.subtle.digest('SHA-256', data)
  const hex = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  return hex === piece.sha256
}

/** Everything of a set that arrived whole; null if a core piece did not. */
export async function fetchSet(
  base: string,
  set: string,
  fetcher: typeof fetch = fetch,
): Promise<SetFiles | null> {
  const signal = AbortSignal.timeout(PATIENCE)
  try {
    const list = await fetcher(`${base}/manifest.json`, {
      credentials: 'omit',
      signal,
    })
    if (!list.ok) return null
    const pieces = readManifest(await list.json(), set)
    if (!pieces) return null
    const files = new Map<string, ArrayBuffer>()
    await Promise.all(
      pieces.map(async (piece) => {
        try {
          const response = await fetcher(
            `${base}/${piece.file}?v=${piece.sha256.slice(0, 10)}`,
            { credentials: 'omit', signal },
          )
          if (!response.ok) return
          const data = await response.arrayBuffer()
          if (await sound(data, piece)) files.set(piece.file, data)
        } catch {
          // Left out, like any other piece that did not come.
        }
      }),
    )
    return pieces.every((piece) => !piece.core || files.has(piece.file))
      ? files
      : null
  } catch {
    return null
  }
}

/** What a surface is made of. `map` names its two pictures: colour, and relief with roughness in blue. */
export type Stuff = {
  color: number
  rough: number
  metal: number
  map?: string
  /** Metal only where the relief is smooth: gilding on plaster. */
  gilded?: boolean
  /** Velvet: brighter at the turn. */
  nap?: number
  /** Gives light of its own. */
  glow?: number
}

export const STUFF: Readonly<Record<string, Stuff>> = {
  velvet: { color: 0xffffff, rough: 1, metal: 0, map: 'velvet', nap: 0.5 },
  carpet: { color: 0x3c0a10, rough: 1, metal: 0 },
  gilt: { color: 0xffffff, rough: 1, metal: 1, map: 'gilt' },
  frieze: { color: 0xffffff, rough: 1, metal: 1, map: 'frieze', gilded: true },
  plaster: { color: 0xffffff, rough: 1, metal: 0, map: 'plaster' },
  parquet: { color: 0xffffff, rough: 1.7, metal: 0, map: 'parquet' },
  varnish: { color: 0xffffff, rough: 1, metal: 0, map: 'varnish' },
  fringe: { color: 0xffffff, rough: 1, metal: 0.6, map: 'fringe' },
  dark: { color: 0x1c0f0b, rough: 0.5, metal: 0 },
  black: { color: 0x050303, rough: 0.9, metal: 0 },
  brass: { color: 0xd9a441, rough: 0.24, metal: 1 },
  copper: { color: 0xb5622f, rough: 0.27, metal: 1 },
  steel: { color: 0x8d929c, rough: 0.35, metal: 1 },
  skin: { color: 0xe2d3b0, rough: 0.55, metal: 0 },
  rope: { color: 0x9b7f55, rough: 0.95, metal: 0 },
  red: { color: 0x9c1410, rough: 0.4, metal: 0 },
  glass: { color: 0xfff1d6, rough: 0.05, metal: 0.4 },
  petal: { color: 0xb30d1e, rough: 0.6, metal: 0, nap: 0.4 },
  leaf: { color: 0x2f4a1c, rough: 0.7, metal: 0 },
  lamp: { color: 0xffc27a, rough: 1, metal: 0, glow: 1 },
  bulb: { color: 0xffdca0, rough: 1, metal: 0, glow: 1 },
  lens: { color: 0xff2410, rough: 1, metal: 0, glow: 1 },
  exit: { color: 0x58ff8a, rough: 1, metal: 0, glow: 1 },
}
