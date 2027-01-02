import { isAbsolute, join, resolve } from 'node:path'
import {
  meshDigest,
  meshSha256,
  ordinaryDirectory,
  readBounded,
} from './meshDeliveryReceipt'
import type {
  PrivateStudioMaterial,
  ReadPrivateStudioMaterial,
} from './privateStudioMeshReceipt'

const MAX_GRANT = 4096
const MAX_MODEL = 16 * 1024 * 1024

/** Only a trusted private producer may populate this root; it is not a dropbox. */
export function privateStudioStage(
  configured = process.env.KR_STUDIO_PRIVATE_MESH_STAGE_ROOT,
): ReadPrivateStudioMaterial | undefined {
  if (!configured || !isAbsolute(configured)) return undefined
  const root = resolve(configured)
  return async (owner, digest) => {
    if (
      !Number.isInteger(owner) ||
      owner < 1 ||
      owner > 2_147_483_647 ||
      !meshDigest(digest)
    )
      return null
    try {
      const ownerDirectory = join(root, String(owner))
      const sourceDirectory = join(ownerDirectory, digest)
      await ordinaryDirectory(root)
      await ordinaryDirectory(ownerDirectory)
      await ordinaryDirectory(sourceDirectory)
      const path = join(sourceDirectory, 'grant.json')
      const original = await readBounded(path, MAX_GRANT)
      const value: unknown = JSON.parse(original.toString('utf8'))
      if (!value || typeof value !== 'object' || Array.isArray(value))
        return null
      const grant = value as Record<string, unknown>
      if (
        grant.producer !== 'owner-staged-glb' ||
        grant.ownerId !== owner ||
        grant.sourceDigest !== digest ||
        grant.status !== 'active' ||
        grant.isMature !== false ||
        typeof grant.rightsId !== 'string' ||
        !/^[a-zA-Z0-9_-]{8,96}$/.test(grant.rightsId) ||
        (grant.license !== 'owner-original' &&
          grant.license !== 'owner-authorized-private')
      )
        return null
      const bytes = await readBounded(
        join(sourceDirectory, 'model.glb'),
        MAX_MODEL,
      )
      if (
        meshSha256(bytes) !== digest ||
        !(await readBounded(path, MAX_GRANT)).equals(original)
      )
        return null
      return {
        producer: grant.producer,
        ownerId: owner,
        sourceDigest: digest,
        status: grant.status,
        isMature: grant.isMature,
        rightsId: grant.rightsId,
        license: grant.license,
        bytes,
      } satisfies PrivateStudioMaterial
    } catch {
      return null
    }
  }
}
