import type { ArtJob } from '~/prisma/generated/prisma/client'
import { parseArtJobPayload } from './artJobPayload'
import {
  PRIVATE_VIDEO_PRESETS,
  type PrivateVideoRetryDraft,
} from '../../utils/serendipityVideo'
import { getVideoPreset } from '../../utils/videoPresets'

export type VideoGeneratorJobSummary = {
  id: number
  status: ArtJob['status']
  model: 'ltx' | 'wan'
  prompt: string
  isMature: boolean
  createdAt: Date
  updatedAt: Date | null
  claimedAt: Date | null
  artImageId: number | null
  attempts: number
  error: string | null
  durationSeconds: number | null
  frames: number | null
  width: number | null
  height: number | null
  outputFormat: string | null
}

export function videoGeneratorMetadata(
  job: Pick<ArtJob, 'payload' | 'projectSlug'>,
): { model: 'ltx' | 'wan'; video: Record<string, unknown> } | null {
  if (job.projectSlug && job.projectSlug !== 'video-generator') return null
  const payload = parseArtJobPayload(job.payload)
  if (payload.media !== 'video') return null
  const video =
    payload.video &&
    typeof payload.video === 'object' &&
    !Array.isArray(payload.video)
      ? (payload.video as Record<string, unknown>)
      : {}
  if (video.model !== 'ltx' && video.model !== 'wan') return null
  return { model: video.model, video }
}

function validNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function summarizeVideoGeneratorJob(
  job: ArtJob,
): VideoGeneratorJobSummary | null {
  const metadata = videoGeneratorMetadata(job)
  if (!metadata) return null
  const payload = parseArtJobPayload(job.payload)
  const save = payload.save as { isMature?: boolean } | undefined
  return {
    id: job.id,
    status: job.status,
    model: metadata.model,
    prompt: String(payload.promptString || '').slice(0, 300),
    isMature: save?.isMature === true,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    claimedAt: job.claimedAt,
    artImageId: job.artImageId,
    attempts: job.attempts,
    error: job.error,
    durationSeconds: validNumber(metadata.video.durationSeconds),
    frames: validNumber(metadata.video.frames),
    width: validNumber(metadata.video.width),
    height: validNumber(metadata.video.height),
    outputFormat:
      typeof metadata.video.outputFormat === 'string'
        ? metadata.video.outputFormat
        : null,
  }
}

// A draft, not an exact replay: never return stored source bytes or enqueue.
export function privateVideoRetryDraft(
  job: ArtJob,
): PrivateVideoRetryDraft | null {
  if (
    !['FAILED', 'CANCELLED'].includes(job.status) ||
    job.artImageId !== null ||
    job.projectSlug !== 'video-generator'
  )
    return null
  const metadata = videoGeneratorMetadata(job)
  if (metadata?.model !== 'wan') return null
  const payload = parseArtJobPayload(job.payload)
  const save = payload.save as
    { isPublic?: unknown; isMature?: unknown } | undefined
  if (
    typeof payload.requestKey !== 'string' ||
    !/^serendipity-video:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
      payload.requestKey,
    ) ||
    save?.isPublic !== false ||
    typeof save.isMature !== 'boolean'
  )
    return null
  const video = metadata.video
  const presetId = PRIVATE_VIDEO_PRESETS.find((id) => id === video.presetId)
  const preset = getVideoPreset(presetId)
  const prompt =
    typeof payload.promptString === 'string' ? payload.promptString.trim() : ''
  if (
    !presetId ||
    !preset ||
    !prompt ||
    prompt.length > 2000 ||
    video.videoWanMode !== 'ti2v' ||
    video.hasLastImage !== false ||
    video.hasLora !== false ||
    typeof video.hasFirstImage !== 'boolean' ||
    video.width !== preset.width ||
    video.height !== preset.height ||
    video.fps !== preset.fps ||
    video.durationSeconds !== preset.durationSeconds ||
    video.outputFormat !== preset.outputFormat ||
    video.loop !== preset.loop
  )
    return null
  return {
    jobId: job.id,
    promptString: prompt,
    presetId,
    isMature: save.isMature,
    requiresReference: video.hasFirstImage,
  }
}
