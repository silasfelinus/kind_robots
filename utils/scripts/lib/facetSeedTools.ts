// /utils/scripts/lib/facetSeedTools.ts
// Pure helpers shared by the facet catalog seed scripts.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { imageSrcToMediaPath, mediaAssetExists } from '../mediaContractSource'

export function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 220)
}

export async function existingPublicImagePath(value: unknown): Promise<{
  imagePath?: string
  requestedImagePath?: string
}> {
  const requestedImagePath = clean(value)
  if (!requestedImagePath) return {}
  if (!requestedImagePath.startsWith('/images/')) {
    return { requestedImagePath }
  }

  // public/images/** is git-ignored and served from the media host, so the
  // local existsSync check alone reports live art as missing in CI/production.
  // Treat the asset as present if it exists locally OR on the media mount.
  const exists =
    existsSync(resolve(process.cwd(), 'public', requestedImagePath.slice(1))) ||
    (await mediaAssetExists(imageSrcToMediaPath(requestedImagePath)))
  return exists
    ? { imagePath: requestedImagePath, requestedImagePath }
    : { requestedImagePath }
}
