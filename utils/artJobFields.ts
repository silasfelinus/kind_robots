// /utils/artJobFields.ts
//
// One reader for the loosely-shaped ArtJob.payload blob.
//
// A job's brief arrives from several producers (the generator, kr-relay's
// ComfyUI workflow graph, the conductor art-request path), so the same fact
// lives under a different key depending on who queued it: a prompt is
// `promptString`, `artPrompt`, `positivePrompt`, `prompt`, or only the `text`
// input of a CLIP node buried in `workflow`. artjob-queue-card.vue grew a set
// of tolerant readers for exactly this, and every new surface that renders a
// job (the slideshow, next time something else) would otherwise copy them --
// the near-duplicate pattern AGENTS.md calls out as this codebase's
// highest-risk shape. These are those readers, extracted verbatim in behaviour.
//
// Structurally typed on purpose: no Prisma or Pinia import, so this stays a
// pure util that both components and stores can call without a cycle.
import { resolveMaturityPrivacy } from './maturityPrivacy'
import type { MaturityPrivacy } from './maturityPrivacy'
import { isMesh3dRequest, isMeshProgressStage } from './mesh3dArtJob'

export type ArtJobFieldsSource = {
  id: number
  payload?: unknown
  projectSlug?: string | null
  artImageId?: number | null
  updatedAt?: Date | string | null
  engine?: string | null
}

type JsonRecord = Record<string, unknown>

export function asRecord(value: unknown): JsonRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as JsonRecord
}

function scalar(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function nestedScalar(value: unknown, keys: string[], depth = 0): string {
  if (depth > 6 || value === null || value === undefined) return ''
  if (Array.isArray(value)) {
    for (const child of value) {
      const result = nestedScalar(child, keys, depth + 1)
      if (result) return result
    }
    return ''
  }

  const record = asRecord(value)
  for (const key of keys) {
    const direct = scalar(record[key])
    if (direct) return direct
  }
  for (const child of Object.values(record)) {
    const result = nestedScalar(child, keys, depth + 1)
    if (result) return result
  }
  return ''
}

export function directPayloadScalar(
  job: ArtJobFieldsSource,
  keys: string[],
): string {
  const payload = asRecord(job.payload)
  for (const key of keys) {
    const value = scalar(payload[key])
    if (value) return value
  }
  return ''
}

export function payloadScalar(job: ArtJobFieldsSource, keys: string[]): string {
  const direct = directPayloadScalar(job, keys)
  if (direct) return direct
  return nestedScalar(asRecord(job.payload).workflow, keys)
}

export function workflowPrompt(
  job: ArtJobFieldsSource,
  kind: 'positive' | 'negative',
): string {
  const workflow = asRecord(asRecord(job.payload).workflow)
  for (const value of Object.values(workflow)) {
    const node = asRecord(value)
    const classType = scalar(node.class_type).toLowerCase()
    const inputs = asRecord(node.inputs)
    const title = scalar(asRecord(node._meta).title).toLowerCase()
    const isNegative = title.includes('negative')
    if (kind === 'negative' && !isNegative) continue
    if (kind === 'positive' && isNegative) continue
    if (!classType.includes('clip') && !classType.includes('wildcard')) continue
    const text =
      scalar(inputs.text) ||
      scalar(inputs.wildcard_text) ||
      scalar(inputs.populated_text) ||
      scalar(inputs.t5xxl) ||
      scalar(inputs.clip_l)
    if (text) return text
  }
  return ''
}

export function artJobPrompt(job: ArtJobFieldsSource): string {
  return (
    payloadScalar(job, [
      'promptString',
      'artPrompt',
      'positivePrompt',
      'prompt',
    ]) || workflowPrompt(job, 'positive')
  )
}

export function artJobNegativePrompt(job: ArtJobFieldsSource): string {
  return (
    payloadScalar(job, ['negativePrompt', 'negative_prompt', 'negative']) ||
    workflowPrompt(job, 'negative')
  )
}

export function artJobTitle(job: ArtJobFieldsSource): string {
  const payload = asRecord(job.payload)
  if (isMesh3dRequest(payload)) {
    return `Image to 3D mesh · ArtImage #${payload.mesh3d.referenceArtImageId}`
  }
  return (
    directPayloadScalar(job, ['title', 'label', 'name']) ||
    job.projectSlug ||
    `ArtJob #${job.id}`
  )
}

export function artJobPage(job: ArtJobFieldsSource): string {
  return directPayloadScalar(job, [
    'page',
    'pagePath',
    'route',
    'destinationPage',
  ])
}

export function artJobPageLabel(job: ArtJobFieldsSource): string {
  const page = artJobPage(job)
  if (!page) return ''
  if (page === 'index' || page === 'home') return '/'
  return page.startsWith('/') ? page : `/${page}`
}

export function artJobVariant(job: ArtJobFieldsSource): string {
  return directPayloadScalar(job, ['variant', 'breakpoint'])
}

export function artJobRequestId(job: ArtJobFieldsSource): string {
  return directPayloadScalar(job, ['requestId', 'requestID', 'request_id'])
}

export function artJobImagePath(job: ArtJobFieldsSource): string {
  return directPayloadScalar(job, [
    'imagePath',
    'outputPath',
    'destinationPath',
  ])
}

/** Trailing path segment of the job's destination path, query/hash stripped. */
export function artJobFileName(job: ArtJobFieldsSource): string {
  const path = artJobImagePath(job)
  if (!path) return ''
  const bare = path.split(/[?#]/)[0] || ''
  const segments = bare.split('/').filter(Boolean)
  return segments[segments.length - 1] || ''
}

export function artJobSettings(job: ArtJobFieldsSource): string[] {
  const values: Array<[string, string]> = [
    [
      'size',
      `${payloadScalar(job, ['width'])}×${payloadScalar(job, ['height'])}`,
    ],
    [
      'model',
      payloadScalar(job, [
        'checkpoint',
        'ckpt_name',
        'unet_name',
        'model_name',
      ]),
    ],
    ['sampler', payloadScalar(job, ['sampler', 'sampler_name'])],
    ['scheduler', payloadScalar(job, ['scheduler'])],
    ['steps', payloadScalar(job, ['steps'])],
    ['cfg', payloadScalar(job, ['cfg', 'cfg_scale'])],
    ['guidance', payloadScalar(job, ['guidance'])],
    ['denoise', payloadScalar(job, ['denoise'])],
    ['seed', payloadScalar(job, ['seed', 'noise_seed'])],
  ]

  return values
    .filter(([, value]) => value && value !== '×')
    .map(([label, value]) => `${label}: ${value}`)
}

export function artJobVisibility(job: ArtJobFieldsSource): MaturityPrivacy {
  return resolveMaturityPrivacy(asRecord(asRecord(job.payload).save))
}

function validTimestamp(value: unknown): string {
  const text = scalar(value)
  if (!text) return ''
  const parsed = new Date(text).getTime()
  return Number.isFinite(parsed) ? text : ''
}

/**
 * Best available timestamp for when a successful ArtJob actually finished.
 *
 * Completion provenance is written as the relay reports success and survives
 * later feedback edits that bump ArtJob.updatedAt. OVERWRITE retries also carry
 * retry.completedAt from the same completion transaction. updatedAt remains the
 * fallback for legacy rows created before either payload timestamp existed.
 */
export function artJobFinishedAt(
  job: ArtJobFieldsSource,
): string | Date | null {
  const payload = asRecord(job.payload)

  const direct = validTimestamp(payload.completedAt)
  if (direct) return direct

  const retryCompletedAt = validTimestamp(asRecord(payload.retry).completedAt)
  if (retryCompletedAt) return retryCompletedAt

  const verifiedAt = validTimestamp(
    asRecord(asRecord(payload.provenance).completion).verifiedAt,
  )
  if (verifiedAt) return verifiedAt

  return job.updatedAt ?? null
}

export function formatArtJobProcessingTime(
  start: string | Date | null,
  finish: string | Date | null,
): string {
  if (!start || !finish) return ''
  const elapsed = new Date(finish).getTime() - new Date(start).getTime()
  if (!Number.isFinite(elapsed) || elapsed < 0) return ''

  const seconds = Math.floor(elapsed / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return [
    ...(hours ? [`${hours}h`] : []),
    ...(hours || minutes ? [`${minutes}m`] : []),
    `${remainder}s`,
  ].join(' ')
}

/**
 * Cache-buster derived from the job's own updatedAt. updatedAt is DateTime? in
 * the schema, so a null timestamp simply means no cache-buster. An OVERWRITE
 * retry replaces the bytes of an existing ArtImage id in place, so the id alone
 * is not a safe cache key -- this version string is what makes it one.
 */
export function artJobImageVersion(job: ArtJobFieldsSource): string {
  const updatedAt = job.updatedAt
    ? new Date(job.updatedAt).getTime()
    : Number.NaN
  return Number.isFinite(updatedAt) ? `?v=${updatedAt}` : ''
}

/**
 * The unauthenticated file URL for a finished job, or '' when the job's own
 * visibility says the bytes need the protected preview route instead.
 */
export function artJobPublicImageSrc(job: ArtJobFieldsSource): string {
  const id = job.artImageId
  if (typeof id !== 'number') return ''
  const visibility = artJobVisibility(job)
  if (!visibility.isPublic || visibility.isMature) return ''
  return `/api/art/images/${id}/file${artJobImageVersion(job)}`
}

export type ArtJobOutputKind = 'image' | 'video' | 'audio'

/** Prefer the stored preview kind, with job metadata for public file URLs. */
export function artJobOutputKind(
  job: ArtJobFieldsSource,
  cachedKind?: string | null,
): ArtJobOutputKind {
  if (job.engine === 'acestep') return 'audio'
  if (cachedKind === 'video' || cachedKind === 'audio') return cachedKind
  if (cachedKind === 'image') return 'image'
  const media = directPayloadScalar(job, ['media']).toLowerCase()
  if (media === 'video' || media === 'video-restyle-vace') return 'video'
  return 'image'
}

/*
 * WHAT THIS IMAGE WAS MADE FOR.
 *
 * Silas, 2026-09-17: "each artimage should be either a unique art gen,
 * something made manually in the art generator page, or something created for
 * another object." The payload carries five discriminators rather than three,
 * so they are reported as they are rather than collapsed:
 *
 *   entityArt        art FOR an object -- a LoRA probe, a character portrait
 *   narrativeContext a storybook/taskmaster/davinci beat
 *   brainstorm       a Brainstorm candidate
 *   dream            the daily-dream pipeline
 *   standalone       everything else: the art generator page, or a one-off
 *
 * Only `entity` has somewhere to link; see utils/entityArtLink.ts.
 */
export type ArtJobOrigin =
  | { kind: 'entity'; entityType: string; entityId: number }
  | { kind: 'narrative'; product: string; sessionId: string }
  | { kind: 'brainstorm'; candidateId: string }
  | { kind: 'dream'; dreamId: number | null }
  | { kind: 'standalone' }

export function artJobOrigin(job: ArtJobFieldsSource): ArtJobOrigin {
  const payload = asRecord(job.payload)

  const entityArt = asRecord(payload.entityArt)
  const entityType = scalar(entityArt.entityType)
  const entityId = Number(entityArt.entityId)
  if (entityType && Number.isInteger(entityId) && entityId > 0) {
    return { kind: 'entity', entityType, entityId }
  }

  const narrative = asRecord(payload.narrativeContext)
  const product = scalar(narrative.product)
  if (product) {
    return {
      kind: 'narrative',
      product,
      sessionId: scalar(narrative.sessionId),
    }
  }

  const brainstorm = asRecord(payload.brainstormContext)
  const candidateId = scalar(brainstorm.candidateId)
  if (candidateId) return { kind: 'brainstorm', candidateId }

  const dreamId = Number(
    scalar(payload.dreamId) || scalar(asRecord(payload.dream).id),
  )
  if (Number.isInteger(dreamId) && dreamId > 0)
    return { kind: 'dream', dreamId }

  return { kind: 'standalone' }
}

/** Short human phrase for an origin, for surfaces with no room for a link. */
export function artJobOriginLabel(origin: ArtJobOrigin): string {
  switch (origin.kind) {
    case 'entity':
      return `For ${origin.entityType}`
    case 'narrative':
      return `Narrative · ${origin.product}`
    case 'brainstorm':
      return 'Brainstorm candidate'
    case 'dream':
      return 'Daily dream'
    default:
      return 'Standalone generation'
  }
}

export type ArtJobOverwriteSource = ArtJobFieldsSource & {
  status?: string | null
}

/**
 * Which cached ArtImage ids an OVERWRITE retry has actually invalidated.
 *
 * A LoRA probe overwrites its resource's preview ArtImage in place, so the
 * queue's whole visible page is usually `retry.mode: OVERWRITE` -- on
 * 2026-09-18 all 20 DONE jobs on page 1 were. artJobStore used to drop the
 * cached bytes for EVERY such job on every `fetchJobs`, and fetchJobs is the
 * live poll, so each card blinked back to "Loading preview" every 15 seconds
 * with no new render anywhere near it (Silas: "still getting artqueue elements
 * refreshing even between new artimage creations").
 *
 * The job's own updatedAt already tells the two apart, and it is the same
 * version string the image cache is keyed by. An id is stale only when
 * something IS cached for it AND that cache is keyed to a different version --
 * a genuine overwrite invalidates on the very next poll, a settled job never
 * does.
 *
 * Kept here rather than inside the store so the rule can be asserted directly;
 * it is a pure function of the payload and the cache.
 */
export function staleOverwriteImageIds(
  jobs: ArtJobOverwriteSource[],
  cachedVersionById: Record<number, string | undefined>,
): number[] {
  // Newest job wins when two on the same page claim one ArtImage id.
  const versionById = new Map<number, string>()
  const stampById = new Map<number, number>()

  for (const job of jobs) {
    const retry = asRecord(asRecord(job.payload).retry)
    if (
      job.status !== 'DONE' ||
      retry.mode !== 'OVERWRITE' ||
      typeof job.artImageId !== 'number'
    ) {
      continue
    }

    const id = job.artImageId
    const parsed = job.updatedAt ? new Date(job.updatedAt).getTime() : 0
    const stamp = Number.isFinite(parsed) ? parsed : 0
    const seen = stampById.get(id)
    if (seen !== undefined && seen >= stamp) continue

    stampById.set(id, stamp)
    versionById.set(id, artJobImageVersion(job))
  }

  const stale: number[] = []

  for (const [id, version] of versionById) {
    const cached = cachedVersionById[id]
    // Nothing cached for this id, or cached at this exact version already:
    // there is nothing stale to drop, and dropping it is what made the card
    // blink.
    if (cached === undefined || cached === version) continue
    stale.push(id)
  }

  return stale
}

export function artJobMeshSummary(
  job: ArtJobFieldsSource & { status: string; attempts: number },
) {
  const payload = asRecord(job.payload)
  const request = job.payload
  if (!isMesh3dRequest(request)) return null
  const spec = request.mesh3d
  const delivery = asRecord(payload.meshDelivery)
  const receipt = asRecord(delivery.receipt)
  const artifact = asRecord(receipt.artifact)
  const bytes = artifact.bytes
  const sha256 = scalar(artifact.sha256)
  const verified =
    job.status === 'DONE' &&
    receipt.schemaVersion === 1 &&
    receipt.status === 'private-delivery' &&
    receipt.approval === 'not-catalogued' &&
    receipt.jobId === job.id &&
    receipt.attempt === job.attempts &&
    receipt.referenceArtImageId === spec.referenceArtImageId &&
    delivery.catalogApproved === false &&
    /^[a-f0-9]{64}$/.test(scalar(delivery.deliveryReceiptSha256)) &&
    artifact.filename === 'model.glb' &&
    typeof bytes === 'number' &&
    Number.isSafeInteger(bytes) &&
    bytes >= 20 &&
    bytes <= 64 * 1024 * 1024 &&
    /^[a-f0-9]{64}$/.test(sha256)
  const progress = asRecord(payload.meshProgress)
  const progressStage =
    job.status === 'RUNNING' &&
    progress.attempt === job.attempts &&
    isMeshProgressStage(progress.stage) &&
    validTimestamp(progress.reportedAt)
      ? progress.stage
      : null
  const labels = {
    reference: 'Resolving source image',
    generating: 'ComfyUI generation or prompt recovery',
    staging: 'Staging generated geometry',
    validating: 'Blender validation and optimization',
    delivering: 'Delivering validated GLB',
    acknowledging: 'Awaiting server completion acknowledgement',
    retrying: 'Recovery retry scheduled · GPU reserved',
    blocked: 'Recovery blocked · GPU reserved',
  }
  const stage =
    job.status === 'PENDING'
      ? 'Waiting for a mesh-capable relay'
      : job.status === 'RUNNING'
        ? progressStage
          ? labels[progressStage]
          : 'Claimed by relay · stage not yet reported'
        : job.status === 'DONE'
          ? verified
            ? 'Delivery verified · awaiting catalog approval'
            : 'Completed · delivery receipt unavailable'
          : job.status === 'FAILED'
            ? 'Failed'
            : job.status === 'CANCELLED'
              ? 'Cancelled'
              : job.status
  return {
    referenceArtImageId: spec.referenceArtImageId,
    profile: spec.profile,
    seed: spec.seed,
    requestKey: scalar(payload.meshRequestKey),
    stage,
    progressStage,
    reportedAt: progressStage ? validTimestamp(progress.reportedAt) : '',
    delivery: verified ? { bytes, sha256 } : null,
  }
}
