export type ForgeGalleryKind = 'character' | 'bot'

export const FORGE_GALLERY_REFERENCE_MAX = 4
export const FORGE_GALLERY_IMAGE_MAX_BYTES = 12 * 1024 * 1024
export const FORGE_GALLERY_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const

export type ForgeGalleryImage = {
  id: number
  label: string
}

export type ForgeGalleryPage = {
  images: ForgeGalleryImage[]
  nextBefore: number | null
}

export function isForgeGalleryKind(value: unknown): value is ForgeGalleryKind {
  return value === 'character' || value === 'bot'
}

export function forgeGalleryVisibility(userId: number) {
  return {
    isActive: true,
    isMature: false,
    OR: [{ isPublic: true }, { userId }],
  } as const
}

export function forgeGalleryId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^[1-9][0-9]*$/.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) && id <= 2147483647 ? id : null
}
