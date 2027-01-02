import { randomUUID } from 'node:crypto'
import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { isAbsolute, join, resolve } from 'node:path'
import { meshSha256, ordinaryDirectory } from './meshDeliveryReceipt'
import { inspectPrivateStudioGlb } from './privateStudioMeshReceipt'
import { privateStudioStage } from './studioPrivateStage'

export const PRIVATE_UPLOAD_BYTES = 16 * 1024 * 1024
const OWNER_SLOTS = 24

type Facts = NonNullable<ReturnType<typeof inspectPrivateStudioGlb>>
export type StudioStageReview = Facts & {
  sourceSha256: string
  runtimeSha256: string
  bytes: number
}
type License = 'owner-original' | 'owner-authorized-private'
type Serialize = (
  digest: string,
  write: () => Promise<StudioStageReview>,
) => Promise<StudioStageReview>

export class StudioStagingError extends Error {
  readonly statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

export function studioUploadRoot(
  root = process.env.KR_STUDIO_PRIVATE_MESH_STAGE_ROOT,
  enabled = process.env.KR_STUDIO_PRIVATE_MESH_UPLOAD,
) {
  return enabled === '1' && root && isAbsolute(root) ? resolve(root) : null
}

export function privateUploadRights(value: unknown): License | undefined {
  return value === 'owner-original' || value === 'owner-authorized-private'
    ? value
    : undefined
}

const errorCode = (error: unknown) =>
  error && typeof error === 'object' && 'code' in error ? error.code : null

async function exists(path: string) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return false
    throw error
  }
}

/** Serialize the quota check and installation under the account row lock. */
export async function stageStudioUpload(
  root: string,
  owner: number,
  license: License,
  bytes: Buffer,
  serialize: Serialize,
): Promise<StudioStageReview> {
  if (!isAbsolute(root))
    throw new StudioStagingError(503, 'Private upload is unavailable.')
  if (
    !Number.isInteger(owner) ||
    owner < 1 ||
    owner > 2_147_483_647 ||
    !privateUploadRights(license)
  )
    throw new StudioStagingError(403, 'Private owner approval is required.')
  if (bytes.length > PRIVATE_UPLOAD_BYTES)
    throw new StudioStagingError(413, 'Choose a GLB under 16 MiB.')
  const facts = inspectPrivateStudioGlb(bytes)
  if (!facts)
    throw new StudioStagingError(400, 'Choose a supported self-contained GLB.')
  const base = resolve(root)
  const digest = meshSha256(bytes)
  const reader = privateStudioStage(base)!
  const review = {
    ...facts,
    sourceSha256: digest,
    runtimeSha256: digest,
    bytes: bytes.length,
  }
  return serialize(digest, async () => {
    await ordinaryDirectory(base)
    const ownerDir = join(base, String(owner))
    await mkdir(ownerDir, { mode: 0o700 }).catch((error: unknown) => {
      if (errorCode(error) !== 'EEXIST') throw error
    })
    await ordinaryDirectory(ownerDir)
    const target = join(ownerDir, digest)
    if (await exists(target)) {
      const current = await reader(owner, digest)
      if (current?.license === license) return review
      throw new StudioStagingError(
        409,
        'The existing private grant cannot be replaced.',
      )
    }
    if ((await readdir(ownerDir)).length >= OWNER_SLOTS)
      throw new StudioStagingError(
        409,
        'Your private staging allowance is full.',
      )
    const pending = await mkdtemp(join(ownerDir, '.upload-'))
    let installed = false
    try {
      const exclusive = { mode: 0o600, flag: 'wx' }
      await writeFile(join(pending, 'model.glb'), bytes, exclusive)
      const grant = {
        producer: 'owner-staged-glb',
        ownerId: owner,
        sourceDigest: digest,
        rightsId: randomUUID(),
        status: 'active',
        isMature: false,
        license,
      }
      await writeFile(
        join(pending, 'grant.json'),
        JSON.stringify(grant),
        exclusive,
      )
      await rename(pending, target)
      installed = true
    } finally {
      if (!installed) await rm(pending, { recursive: true, force: true })
    }
    return review
  })
}
