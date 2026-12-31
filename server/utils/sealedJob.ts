// /server/utils/sealedJob.ts
//
// Work for a private forum goes through the same TextJob and ArtJob queues as
// everything else, and many admin pages, counters and maintenance tools read
// those rows. So a private forum's row is sealed: everyone who lists it sees
// a stand-in, and only three places open it. The worker's claim opens the
// request, the completion opens the render to check it, and the forum's own
// runner opens the answer. Once a picture is delivered nothing is left of it
// in the row.
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
  type ArtJobPayloadRecord,
} from './artJobPayload'

export const SEALED_JOB_LABEL = 'Private forum'

function sealKey(): Buffer {
  const secret = useRuntimeConfig().jwtSecret
  if (typeof secret !== 'string' || !secret) {
    throw new Error('JWT_SECRET is not configured or is not a string.')
  }
  return createHash('sha256').update(`forum-room-seal:v1:${secret}`).digest()
}

function seal(text: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', sealKey(), iv)
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}

function open(sealed: string): string {
  const bytes = Buffer.from(sealed, 'base64')
  const decipher = createDecipheriv(
    'aes-256-gcm',
    sealKey(),
    bytes.subarray(0, 12),
  )
  decipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([
    decipher.update(bytes.subarray(28)),
    decipher.final(),
  ]).toString('utf8')
}

function sealedPart(raw: string | null): string | null {
  if (!raw?.includes('"sealed":"')) return null
  try {
    const value = (JSON.parse(raw) as { sealed?: unknown } | null)?.sealed
    return typeof value === 'string' && value ? value : null
  } catch {
    return null
  }
}

/** Seal a stored TextJob request, keeping the limits the queue checks. */
export function sealTextJobRequest<
  T extends { maxTokens: number; temperature: number | null; format: string },
>(request: T): string {
  return JSON.stringify({
    messages: [{ role: 'user', content: SEALED_JOB_LABEL }],
    maxTokens: request.maxTokens,
    temperature: request.temperature,
    format: request.format,
    sealed: seal(JSON.stringify(request)),
  })
}

/** A row sealed under a secret that has since changed can't be opened. It
 * comes back as its stand-in, which fails as one job, not as the whole queue. */
function opened(sealed: string): string | null {
  try {
    return open(sealed)
  } catch {
    return null
  }
}

export function isSealedTextJob(request: string): boolean {
  return sealedPart(request) !== null
}

export function openTextJobRequest(raw: string): string {
  const sealed = sealedPart(raw)
  return (sealed && opened(sealed)) || raw
}

/** Seal the answer of a job whose request was sealed; others pass through. */
export function sealTextJobResult(request: string, result: string): string {
  return sealedPart(request)
    ? JSON.stringify({ text: SEALED_JOB_LABEL, sealed: seal(result) })
    : result
}

export function openTextJobResult(raw: string | null): string | null {
  const sealed = sealedPart(raw)
  return sealed ? opened(sealed) : raw
}

export function isSealedArtJob(payload: unknown): boolean {
  return typeof parseArtJobPayload(payload).sealed === 'string'
}

/** Queue listing may name the contract rule, never the private prompt. */
export function sealedArtValidationError(message: string): string {
  const rules = [
    ...new Set(
      [...message.matchAll(/\[([a-z0-9][a-z0-9-]*)\]/g)].map(
        (match) => match[1],
      ),
    ),
  ]
  if (!rules.length) return 'A private forum picture did not pass validation.'
  return `A private forum picture did not pass validation (${rules.join(', ')}).`
}

/** What anyone listing the queue sees of a private forum's picture. */
export function sealArtJobPayload(payload: ArtJobPayloadRecord): string {
  return serializeArtJobPayload({
    promptString: SEALED_JOB_LABEL,
    save: { isPublic: false, isMature: true },
    sealed: seal(serializeArtJobPayload(payload)),
  })
}

export function openArtJobPayload(payload: unknown): ArtJobPayloadRecord {
  const { sealed } = parseArtJobPayload(payload)
  return typeof sealed === 'string'
    ? parseArtJobPayload(opened(sealed))
    : parseArtJobPayload(payload)
}

/** Write a claimed payload back the way it was stored. */
export function resealArtJobPayload(
  stored: unknown,
  payload: ArtJobPayloadRecord,
): string {
  return isSealedArtJob(stored)
    ? sealArtJobPayload(payload)
    : serializeArtJobPayload(payload)
}

export function openArtJob<T extends { payload: string }>(
  job: T,
): Omit<T, 'payload'> & { payload: ArtJobPayloadRecord } {
  return { ...job, payload: openArtJobPayload(job.payload) }
}

/** The row's payload once its picture is in the private forum. */
export function deliveredSealedPayload(): string {
  return serializeArtJobPayload({
    promptString: SEALED_JOB_LABEL,
    save: { isPublic: false, isMature: true },
  })
}
