export type EidoverseGeometryPreviewRecord = {
  id: string
  modelBlob: string
  previewSha256: string
  width: number
  height: number
  bytes: number
  frame: string
}

const assetPrefix = 'https://kindrobots.org/holodeck/catalog/eidoverse-toolkit/'
const safeId = /^[A-Za-z0-9_-]{1,200}$/
const gitBlob = /^[a-f0-9]{40}$/
const sha256 = /^[a-f0-9]{64}$/

export function createEidoverseGeometryPreviews(
  entries: EidoverseGeometryPreviewRecord[],
) {
  const known = new Map<string, EidoverseGeometryPreviewRecord>()
  for (const item of entries) {
    if (
      !safeId.test(item.id) ||
      !gitBlob.test(item.modelBlob) ||
      !sha256.test(item.previewSha256) ||
      item.width !== 256 ||
      item.height !== 256 ||
      !Number.isSafeInteger(item.bytes) ||
      item.bytes < 64 ||
      item.bytes > 30_000 ||
      (item.frame !== 'complete' && item.frame !== 'detail') ||
      known.has(item.id)
    )
      throw new Error('Invalid Eidoverse geometry preview receipt.')
    known.set(item.id, item)
  }
  return (id: string, modelBlob: string) => {
    const entry = known.get(id)
    if (!entry || entry.modelBlob !== modelBlob) return null
    return {
      thumbnail: assetPrefix + id + '.webp',
      previewKind:
        entry.frame === 'detail'
          ? ('geometry-detail' as const)
          : ('geometry' as const),
    }
  }
}

export type EidoverseGeometryLookup = ReturnType<
  typeof createEidoverseGeometryPreviews
>
