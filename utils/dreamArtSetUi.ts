export type DreamArtSetSummary = {
  id: number
  count: number
  engine: string
  isPublic: boolean
  isMature: boolean
  createdAt: string
}
export type DreamArtSetPage = {
  items: DreamArtSetSummary[]
  nextBefore: number | null
}
export type DreamArtSetPreview = {
  id: number
  count: number
  engine: string
  checkpointId: number | null
  checkpointFamily: string
  isPublic: boolean
  isMature: boolean
  chunkIndex: number
  chunkCount: number
  images: {
    ordinal: number
    seed: number
    prompt: string
    references: { key: string; kind: string; id: number; label: string }[]
  }[]
}
export type DreamArtSetReceipt = {
  ordinal: number
  jobId: number | null
  status: string
}
export type DreamArtSetStatus = {
  id: number
  count: number
  images: DreamArtSetReceipt[]
}

export function dreamArtSetNextOrdinals(
  receipts: readonly DreamArtSetReceipt[],
  chunk: number,
) {
  if (!Number.isInteger(chunk) || chunk < 0 || chunk > 1) return []
  return receipts
    .filter(
      (row) =>
        row.ordinal > chunk * 25 &&
        row.ordinal <= (chunk + 1) * 25 &&
        row.status === 'NOT_QUEUED' &&
        row.jobId === null,
    )
    .map((row) => row.ordinal)
}

export function dreamArtSetRetryable(receipt: DreamArtSetReceipt | undefined) {
  return (
    !!receipt &&
    receipt.jobId !== null &&
    ['FAILED', 'CANCELLED'].includes(receipt.status)
  )
}

export type DreamArtSetCheckpoint = {
  id: number
  label: string
  family: string
}
export function dreamArtSetCompletedOrdinals(
  receipts: readonly DreamArtSetReceipt[],
  chunk: number,
) {
  if (!Number.isInteger(chunk) || chunk < 0 || chunk > 1) return []
  return receipts
    .filter(
      (row) =>
        row.ordinal > chunk * 25 &&
        row.ordinal <= (chunk + 1) * 25 &&
        row.status === 'DONE' &&
        row.jobId !== null,
    )
    .map((row) => row.ordinal)
}
