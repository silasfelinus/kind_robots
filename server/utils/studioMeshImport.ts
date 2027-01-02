import {
  importedMeshEntry,
  importedMeshFingerprint,
  type ImportedMeshStorage,
  readImportedMesh,
  sameImportedReview,
} from './meshImportReceipt'
import {
  authorizePrivateStudioImport,
  privateStudioMeshEntry,
  type ReadPrivateStudioMaterial,
} from './privateStudioMeshReceipt'

import { parseStudioImportClass } from '../../utils/studioImportClassification'

export function studioImportClassification(payload: unknown) {
  try {
    const row = typeof payload === 'string' ? JSON.parse(payload) : payload
    return (
      parseStudioImportClass(row?.studioDraft?.classification) ?? 'unclassified'
    )
  } catch {
    return 'unclassified' as const
  }
}

export function studioRegistrationMatches(
  row: { userId: number | null; payload: unknown },
  userId: number,
) {
  const entry = importedMeshEntry(row.payload)
  if (row.userId !== userId || entry?.approvedBy !== userId) return false
  const payload =
    typeof row.payload === 'string' ? row.payload : JSON.stringify(row.payload)
  return typeof payload === 'string' && !payload.includes('"meshDeleted":')
}

export type StudioImportRow = {
  id: number
  userId: number | null
  attemptFingerprint: string | null
  payload: unknown
}

export const STUDIO_IMPORT_SELECT = {
  id: true,
  userId: true,
  attemptFingerprint: true,
  payload: true,
} as const

export function studioImportCursor(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,9}$/.test(value)) return null
  const id = Number(value)
  return id <= 2_147_483_647 ? id : null
}

export async function inspectStudioImport(
  row: StudioImportRow,
  userId: number,
  storage: ImportedMeshStorage | null,
  options: {
    query?: string
    runtime?: boolean
    readPrivate?: ReadPrivateStudioMaterial
  } = {},
  read = readImportedMesh,
) {
  if (row.userId !== userId) return null
  const local = privateStudioMeshEntry(row.payload)
  if (local) {
    if (
      !options.readPrivate ||
      local.ownerId !== userId ||
      local.approvedBy !== userId ||
      local.isPublic !== false ||
      local.isMature !== false ||
      local.visibility !== 'private' ||
      typeof local.title !== 'string' ||
      typeof local.sourceSha256 !== 'string' ||
      (options.query && !local.title.toLowerCase().includes(options.query))
    )
      return null
    const source = await options
      .readPrivate(userId, local.sourceSha256)
      .catch(() => null)
    const current =
      source &&
      authorizePrivateStudioImport(
        userId,
        local.sourceSha256,
        local.title,
        source,
      )
    if (!current || row.attemptFingerprint !== current.attemptFingerprint)
      return null
    const item = current.payload.meshImport
    if (
      local.rightsId !== item.rightsId ||
      local.license !== item.license ||
      local.runtimeSha256 !== item.runtimeSha256 ||
      local.bytes !== item.bytes ||
      local.skinned !== item.skinned ||
      local.joints !== item.joints ||
      local.clips !== item.clips ||
      local.triangles !== item.triangles
    )
      return null
    return {
      item: {
        id: row.id,
        title: item.title,
        classification: studioImportClassification(row.payload),
        producer: item.producer,
        bytes: item.bytes,
        triangles: item.triangles,
        skinned: item.skinned,
        joints: item.joints,
        clips: item.clips,
      },
      data: options.runtime ? source!.bytes : undefined,
    }
  }
  const item = importedMeshEntry(row.payload)
  if (
    !storage ||
    !item ||
    item.approvedBy !== userId ||
    row.attemptFingerprint !== importedMeshFingerprint(item.sourceSha256) ||
    (options.query && !item.title.toLowerCase().includes(options.query))
  )
    return null
  const current = await read(
    storage,
    item.sourceSha256,
    options.runtime ? 'runtime' : 'metadata',
  ).catch(() => null)
  if (
    !current ||
    !sameImportedReview(item, current.review) ||
    (options.runtime && !current.data)
  )
    return null
  return {
    item: {
      id: row.id,
      title: item.title,
      classification: studioImportClassification(row.payload),
      bytes: item.bytes,
      triangles: item.triangles,
    },
    data: options.runtime ? current.data : undefined,
  }
}
