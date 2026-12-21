export const COSTUME_SLOTS = [
  'top',
  'bottom',
  'outfit',
  'footwear',
  'gloves',
  'headwear',
  'hair',
  'eyewear',
  'accessory',
] as const
export type CostumeSlot = (typeof COSTUME_SLOTS)[number]

export const COSTUME_SLOT_LABELS: Record<CostumeSlot, string> = {
  top: 'Top / jacket',
  bottom: 'Pants / skirt',
  outfit: 'Full outfit',
  footwear: 'Shoes / boots',
  gloves: 'Gloves',
  headwear: 'Hat / helmet',
  hair: 'Hair',
  eyewear: 'Glasses',
  accessory: 'Accessory',
}

export function isCostumeSlot(value: unknown): value is CostumeSlot {
  return (
    typeof value === 'string' && COSTUME_SLOTS.some((slot) => slot === value)
  )
}

export function suggestCostumeSlot(name: string): CostumeSlot | null {
  const title = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ')
  const rules: [CostumeSlot, RegExp][] = [
    [
      'footwear',
      /\b(shoe|shoes|footwear|sneaker|sneakers|boot|boots|sandals)\b/,
    ],
    ['gloves', /\b(glove|gloves|gauntlet|gauntlets|mittens)\b/],
    ['eyewear', /\b(glasses|goggles|eyewear|spectacles|sunglasses)\b/],
    ['headwear', /\b(hat|hats|helmet|headwear|beanie|crown|cap|tiara)\b/],
    ['hair', /\b(hair|hairstyle|wig|ponytail)\b/],
    ['bottom', /\b(pants|trousers|jeans|skirt|shorts|leggings)\b/],
    ['top', /\b(shirt|tshirt|jacket|blouse|sweater|hoodie|coat|vest|bodice)\b/],
    ['outfit', /\b(dress|costume|jumpsuit|bodysuit|outfit|robe)\b/],
    [
      'accessory',
      /\b(necklace|earrings|bracelet|belt|scarf|pendant|brooch|backpack)\b/,
    ],
  ]
  const matches = rules.filter(([, pattern]) => pattern.test(title))
  return matches.length === 1 ? matches[0]![0] : null
}

export type CostumeSelection = {
  slot: CostumeSlot
  runtimeSha256: string
  selectedBy: number
  selectedAt: string
}

export function readCostumeSelection(
  raw: unknown,
  runtimeSha256: string,
): CostumeSelection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const row = raw as Record<string, unknown>
  if (
    row.runtimeSha256 !== runtimeSha256 ||
    !isCostumeSlot(row.slot) ||
    typeof row.selectedBy !== 'number' ||
    !Number.isSafeInteger(row.selectedBy) ||
    row.selectedBy <= 0 ||
    typeof row.selectedAt !== 'string' ||
    !Number.isFinite(Date.parse(row.selectedAt))
  )
    return null
  return {
    slot: row.slot,
    runtimeSha256,
    selectedBy: row.selectedBy,
    selectedAt: row.selectedAt,
  }
}

export type CostumeCandidate = {
  id: number
  title: string
  runtimeSha256: string
  triangles: number
  bytes: number
  previewable: boolean
  isMature: boolean
  suggestedSlot: CostumeSlot | null
  selection: CostumeSelection | null
}

export type EidoverseCostumeSource = {
  path: string
  sha: string
  kind: string
  bytes: number
  status: string
  suggestedSlot: CostumeSlot | null
  node?: string
  file?: string
  sourceUrl?: string
  fileSha256?: string
  rigCompatibilityKey?: string
  license?: string
}

export type CostumeSourceCatalog = {
  repository: string
  treeSha: string
  archive?: string
  entries: EidoverseCostumeSource[]
}

export type CostumeCatalog = {
  candidates: CostumeCandidate[]
  nextCursor: number | null
  eidoverse: CostumeSourceCatalog
  starter: CostumeSourceCatalog
}
