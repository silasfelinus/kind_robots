import { isCombatRoom, type CombatRoomId } from './rooms'

/**
 * Authored combat plates, keyed by the actual room rather than enemy-name
 * slug guessing. Conductor KNOWN-ART-REQUESTS, ART-ROUND-2 and
 * FORGE-WRITTEN-BACKLOG-2026-11-02 record these exact render receipts.
 * A render receipt is not a claim that its runtime file has been delivered.
 */
export const MEMORY_COMBAT_ART = {
  sprite: { slug: 'moss-sprite', jobId: 46128, imageId: null },
  patrol: { slug: 'thorn-patrol', jobId: 46129, imageId: null },
  'vault-2': { slug: 'rootbound-warden', jobId: 46130, imageId: null },
  'hearth-guard': { slug: 'hearth-guard', jobId: 49906, imageId: 257324 },
  housekeeper: {
    slug: 'thornbound-housekeeper',
    jobId: 56906,
    imageId: 268273,
  },
  collector: { slug: 'index-collector', jobId: 49907, imageId: 257325 },
  'twinned-guard': { slug: 'twinned-guard', jobId: 49908, imageId: 257326 },
  'moss-judge': { slug: 'moss-judge', jobId: 56907, imageId: 268276 },
  'unpaid-patrol': { slug: 'unpaid-patrol', jobId: 56908, imageId: 268279 },
  'empty-armor': { slug: 'empty-armor', jobId: 56909, imageId: 268281 },
} as const satisfies Record<
  CombatRoomId,
  { slug: string; jobId: number; imageId: number | null }
>

export function memoryCombatArtPaths(
  room: string | null | undefined,
): readonly string[] {
  if (!isCombatRoom(room)) return []
  const plate = MEMORY_COMBAT_ART[room]
  const media = '/images/memory-dungeon/monsters/' + plate.slug + '.webp'
  const shipped = '/memory-dungeon/monsters/' + plate.slug + '.webp'
  // Legacy destination-tracked receipts live on media. Round-ledger plates
  // can also ship as repository WebPs, like the House epilogues.
  return plate.imageId === null
    ? [media, shipped]
    : [shipped, media, '/api/memory-dungeon/combat-art/' + plate.imageId]
}

export function isMemoryCombatArtId(id: number): boolean {
  return (
    Number.isSafeInteger(id) &&
    Object.values(MEMORY_COMBAT_ART).some((plate) => plate.imageId === id)
  )
}

/** Never redirect a receipt to a remote URL, query, or traversal path. */
export function memoryCombatMediaPath(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\/images\/[A-Za-z0-9_./-]+$/.test(value))
    return null
  return value.split('/').some((part) => part === '.' || part === '..')
    ? null
    : value
}
