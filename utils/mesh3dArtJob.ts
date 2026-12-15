export const MESH3D_REVISION = 1 as const

export type Mesh3dRequest = {
  media: 'mesh-3d'
  mesh3d: {
    schemaVersion: typeof MESH3D_REVISION
    profile: 'mv-turbo' | 'v2.1'
    referenceArtImageId: number
    seed: number
  }
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function isMesh3dRequest(value: unknown): value is Mesh3dRequest {
  const body = record(value)
  if (body?.media !== 'mesh-3d') return false
  const spec = record(body.mesh3d)
  if (!spec || Object.keys(spec).length !== 4) return false
  return (
    spec.schemaVersion === MESH3D_REVISION &&
    (spec.profile === 'mv-turbo' || spec.profile === 'v2.1') &&
    typeof spec.referenceArtImageId === 'number' &&
    Number.isSafeInteger(spec.referenceArtImageId) &&
    spec.referenceArtImageId > 0 &&
    typeof spec.seed === 'number' &&
    Number.isSafeInteger(spec.seed) &&
    spec.seed >= 0 &&
    !Object.hasOwn(body, 'workflow') &&
    !Object.hasOwn(body, 'images')
  )
}
