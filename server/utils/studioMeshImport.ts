import {
  importedMeshEntry,
  importedMeshFingerprint,
  type ImportedMeshStorage,
  readImportedMesh,
  sameImportedReview,
} from './meshImportReceipt'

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
  storage: ImportedMeshStorage,
  options: { query?: string; runtime?: boolean } = {},
  read = readImportedMesh,
) {
  if (row.userId !== userId) return null
  const item = importedMeshEntry(row.payload)
  if (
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
      bytes: item.bytes,
      triangles: item.triangles,
    },
    data: options.runtime ? current.data : undefined,
  }
}
