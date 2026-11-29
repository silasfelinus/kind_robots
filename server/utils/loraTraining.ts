// /server/utils/loraTraining.ts
//
// Server side of Admin > LoRA Studio. Training images live on the media share
// at images/lora/<folder>/ (IMAGES_PATH), so a folder Silas fills by hand and a
// folder filled by uploads are the same thing. A LoraTraining row picks images
// from one folder; the render box (kr-lora-train) pulls them through the
// machine dataset routes, never from a public URL.
import { createReadStream } from 'node:fs'
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, type H3Event } from 'h3'
import prisma from './prisma'
import { errorHandler } from './error'
import { getImageStorageRoot } from './imageStorageRoot'
import { requireAdminApiUser, requireMachineUser } from './authGuard'
import type { LoraTraining } from '~/prisma/generated/prisma/client'
import {
  buildLoraCaption,
  buildLoraSamplePrompt,
  captionSidecarName,
  estimateLoraTrainingSeconds,
  estimateLoraTrainingSteps,
  isLoraTrainingImageFile,
  isValidLoraFolderName,
  LORA_SAMPLE_STYLES,
  LORA_TRAINING_FOLDER_PREFIX,
  LORA_TRAINING_MIN_IMAGES,
  loraOutputName,
  loraSampleLanes,
  normalizeLoraSamplePlan,
  normalizeLoraTrainingArchitecture,
  normalizeLoraTrainingImages,
  normalizeLoraTrainingKind,
  normalizeLoraTrainingSettings,
  parseJsonField,
  type LoraSampleJob,
  type LoraSamplePlan,
  type LoraTrainingImage,
  type LoraTrainingProgress,
} from '~/utils/loraTraining'

export const MAX_LORA_UPLOAD_BYTES = 25 * 1024 * 1024

export type LoraFolderImage = {
  file: string
  url: string
  bytes: number
  modifiedAt: string
  caption: string
}

export type LoraFolderSummary = {
  folder: string
  imageCount: number
  coverUrl: string | null
  modifiedAt: string | null
  trainingIds: number[]
}

export async function requireLoraAdmin(event: H3Event) {
  return requireAdminApiUser(event)
}

export async function requireLoraOperator(event: H3Event) {
  const auth = await requireMachineUser(event)
  if (!auth.isAdmin && !auth.isServerKey) {
    throw createError({
      statusCode: 403,
      message: 'Admin or render-box credentials required.',
    })
  }
  return auth
}

export function loraErrorResponse(
  event: H3Event,
  error: unknown,
  fallback: string,
) {
  const handled = errorHandler(error)
  const statusCode = handled.statusCode || 500
  event.node.res.statusCode = statusCode
  return {
    success: false,
    message: handled.message || fallback,
    statusCode,
  }
}

export function parseTrainingId(value: unknown): number {
  const id = Number(value)
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid LoRA training id.' })
  }
  return id
}

export async function findTrainingOr404(id: number): Promise<LoraTraining> {
  const row = await prisma.loraTraining.findUnique({ where: { id } })
  if (!row) {
    throw createError({ statusCode: 404, message: 'LoRA training not found.' })
  }
  return row
}

export function loraFolderRoot(): string {
  return path.join(getImageStorageRoot(), LORA_TRAINING_FOLDER_PREFIX)
}

export function loraFolderPath(folder: string): string {
  if (!isValidLoraFolderName(folder)) {
    throw createError({ statusCode: 400, message: 'Invalid LoRA folder name.' })
  }
  return path.join(loraFolderRoot(), folder)
}

export function loraImageFilePath(folder: string, file: string): string {
  if (!isLoraTrainingImageFile(file)) {
    throw createError({ statusCode: 400, message: 'Invalid image file name.' })
  }
  const directory = loraFolderPath(folder)
  const resolved = path.resolve(directory, file)
  if (!resolved.startsWith(`${path.resolve(directory)}${path.sep}`)) {
    throw createError({ statusCode: 400, message: 'Invalid image file name.' })
  }
  return resolved
}

function folderImageUrl(folder: string, file: string): string {
  return `/images/${LORA_TRAINING_FOLDER_PREFIX}/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`
}

async function readSidecarCaption(directory: string, file: string) {
  try {
    const text = await readFile(
      path.join(directory, captionSidecarName(file)),
      'utf8',
    )
    return text.replace(/\s+/g, ' ').trim().slice(0, 1000)
  } catch {
    return ''
  }
}

export async function listLoraFolderImages(
  folder: string,
): Promise<LoraFolderImage[]> {
  const directory = loraFolderPath(folder)
  let entries: string[]
  try {
    entries = await readdir(directory)
  } catch {
    return []
  }
  const files = entries
    .filter(isLoraTrainingImageFile)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const images = await Promise.all(
    files.map(async (file) => {
      try {
        const info = await stat(path.join(directory, file))
        if (!info.isFile()) return null
        return {
          file,
          url: folderImageUrl(folder, file),
          bytes: info.size,
          modifiedAt: info.mtime.toISOString(),
          caption: await readSidecarCaption(directory, file),
        }
      } catch {
        return null
      }
    }),
  )
  return images.filter((image): image is LoraFolderImage => image !== null)
}

export async function listLoraFolders(): Promise<LoraFolderSummary[]> {
  const root = loraFolderRoot()
  let entries: import('node:fs').Dirent[]
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch {
    return []
  }
  const folders = entries
    .filter((entry) => entry.isDirectory() && isValidLoraFolderName(entry.name))
    .map((entry) => entry.name)

  const trainings = folders.length
    ? await prisma.loraTraining.findMany({
        where: { folder: { in: folders } },
        select: { id: true, folder: true },
        orderBy: { id: 'desc' },
      })
    : []

  const summaries = await Promise.all(
    folders.map(async (folder) => {
      const images = await listLoraFolderImages(folder)
      const newest = images.reduce<string | null>(
        (latest, image) =>
          !latest || image.modifiedAt > latest ? image.modifiedAt : latest,
        null,
      )
      return {
        folder,
        imageCount: images.length,
        coverUrl: images[0]?.url ?? null,
        modifiedAt: newest,
        trainingIds: trainings
          .filter((row) => row.folder === folder)
          .map((row) => row.id),
      }
    }),
  )
  return summaries.sort((a, b) =>
    (b.modifiedAt || '').localeCompare(a.modifiedAt || ''),
  )
}

export async function ensureLoraFolder(folder: string): Promise<string> {
  const directory = loraFolderPath(folder)
  await mkdir(directory, { recursive: true })
  return directory
}

function safeUploadName(original: string, taken: Set<string>): string {
  const extension = path.extname(original).toLowerCase()
  const stem =
    path
      .basename(original, path.extname(original))
      .replace(/[^A-Za-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'image'
  let name = `${stem}${extension}`
  let counter = 2
  while (taken.has(name.toLowerCase())) {
    name = `${stem}-${counter}${extension}`
    counter += 1
  }
  taken.add(name.toLowerCase())
  return name
}

export async function saveLoraUploads(
  folder: string,
  uploads: Array<{ filename: string; data: Buffer }>,
  overwrite = false,
): Promise<string[]> {
  const directory = await ensureLoraFolder(folder)
  const existing = overwrite
    ? []
    : await readdir(directory).catch(() => [] as string[])
  const taken = new Set(existing.map((name) => name.toLowerCase()))
  const saved: string[] = []
  for (const upload of uploads) {
    const extension = path.extname(upload.filename || '').toLowerCase()
    if (!isLoraTrainingImageFile(`x${extension}`)) {
      throw createError({
        statusCode: 400,
        message: `${upload.filename || 'A file'} is not a PNG, JPEG or WebP image.`,
      })
    }
    if (upload.data.length > MAX_LORA_UPLOAD_BYTES) {
      throw createError({
        statusCode: 413,
        message: `${upload.filename} is larger than 25 MB.`,
      })
    }
    const name = safeUploadName(upload.filename, taken)
    await writeFile(path.join(directory, name), upload.data, {
      flag: overwrite ? 'w' : 'wx',
    })
    saved.push(name)
  }
  return saved
}

export function streamLoraImage(folder: string, file: string) {
  return createReadStream(loraImageFilePath(folder, file))
}

export async function writeLoraCaptionSidecars(
  folder: string,
  images: LoraTrainingImage[],
) {
  const directory = loraFolderPath(folder)
  await Promise.all(
    images
      .filter((image) => image.caption)
      .map((image) =>
        writeFile(
          path.join(directory, captionSidecarName(image.file)),
          `${image.caption}\n`,
          'utf8',
        ).catch(() => undefined),
      ),
  )
}

export type LoraTrainingInput = {
  name?: unknown
  trigger?: unknown
  classWord?: unknown
  kind?: unknown
  identityTags?: unknown
  folder?: unknown
  architecture?: unknown
  baseModel?: unknown
  settings?: unknown
  images?: unknown
  samplePlan?: unknown
  notes?: unknown
  isMature?: unknown
  priority?: unknown
}

function text(value: unknown, max: number): string | undefined {
  if (value === undefined || value === null) return undefined
  return String(value).replace(/\s+/g, ' ').trim().slice(0, max)
}

/**
 * The editable fields of a LoraTraining from a request body. Fields the body
 * leaves out stay undefined so a PATCH only touches what it names; settings
 * are always re-normalized against the (possibly new) architecture and kind.
 */
export function trainingFieldsFromInput(
  input: LoraTrainingInput,
  current?: LoraTraining | null,
) {
  const architecture = normalizeLoraTrainingArchitecture(
    input.architecture ?? current?.architecture,
  )
  const kind = normalizeLoraTrainingKind(input.kind ?? current?.kind)
  const folder =
    input.folder === undefined
      ? undefined
      : input.folder === null || input.folder === ''
        ? null
        : String(input.folder)
  if (folder && !isValidLoraFolderName(folder)) {
    throw createError({ statusCode: 400, message: 'Invalid LoRA folder name.' })
  }
  const settingsSource =
    input.settings !== undefined
      ? input.settings
      : parseJsonField(current?.settings, {})
  const priority =
    input.priority === undefined
      ? undefined
      : Math.max(-100, Math.min(1000, Math.round(Number(input.priority) || 0)))

  return {
    name: text(input.name, 255),
    classWord: text(input.classWord, 128),
    kind,
    identityTags:
      input.identityTags === undefined
        ? undefined
        : String(input.identityTags ?? '')
            .trim()
            .slice(0, 4000),
    folder,
    architecture,
    baseModel: text(input.baseModel, 512),
    settings: JSON.stringify(
      normalizeLoraTrainingSettings(settingsSource, architecture, kind),
    ),
    images:
      input.images === undefined
        ? undefined
        : JSON.stringify(normalizeLoraTrainingImages(input.images)),
    samplePlan:
      input.samplePlan === undefined
        ? undefined
        : JSON.stringify(normalizeLoraSamplePlan(input.samplePlan)),
    notes:
      input.notes === undefined
        ? undefined
        : String(input.notes ?? '').slice(0, 8000),
    isMature: typeof input.isMature === 'boolean' ? input.isMature : undefined,
    priority,
  }
}

export async function assertTrainingReady(row: LoraTraining) {
  const training = serializeLoraTraining(row)
  const problems: string[] = []
  if (!training.folder) problems.push('Pick an images/lora folder.')
  if (!training.baseModel) problems.push('Pick a base model to train on.')
  if (training.images.length < LORA_TRAINING_MIN_IMAGES) {
    problems.push(
      `Select at least ${LORA_TRAINING_MIN_IMAGES} images (${training.images.length} selected).`,
    )
  }
  if (training.folder && training.images.length) {
    const onDisk = new Set(
      (await listLoraFolderImages(training.folder)).map((image) => image.file),
    )
    const missing = training.images.filter((image) => !onDisk.has(image.file))
    if (missing.length) {
      problems.push(
        `${missing.length} selected image${missing.length === 1 ? ' is' : 's are'} no longer in the folder: ${missing
          .slice(0, 3)
          .map((image) => image.file)
          .join(', ')}`,
      )
    }
  }
  if (problems.length) {
    throw createError({ statusCode: 400, message: problems.join(' ') })
  }
}

export type SerializedLoraTraining = ReturnType<typeof serializeLoraTraining>

export function serializeLoraTraining(row: LoraTraining) {
  const architecture = normalizeLoraTrainingArchitecture(row.architecture)
  const kind = normalizeLoraTrainingKind(row.kind)
  const settings = normalizeLoraTrainingSettings(
    parseJsonField(row.settings, {}),
    architecture,
    kind,
  )
  const images = normalizeLoraTrainingImages(parseJsonField(row.images, []))
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    status: row.status,
    source: row.source,
    name: row.name,
    trigger: row.trigger,
    version: row.version,
    outputName: loraOutputName(row.trigger, row.version),
    classWord: row.classWord,
    kind,
    identityTags: row.identityTags ?? '',
    folder: row.folder,
    architecture,
    baseModel: row.baseModel,
    settings,
    images,
    samplePlan: normalizeLoraSamplePlan(parseJsonField(row.samplePlan, {})),
    sampleJobs: parseJsonField<LoraSampleJob[]>(row.sampleJobs, []),
    progress: parseJsonField<LoraTrainingProgress | null>(row.progress, null),
    logTail: row.logTail,
    error: row.error,
    notes: row.notes ?? '',
    isMature: row.isMature,
    priority: row.priority,
    attempts: row.attempts,
    claimedAt: row.claimedAt,
    claimedBy: row.claimedBy,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    outputFile: row.outputFile,
    resourceId: row.resourceId,
    sourceTrainingId: row.sourceTrainingId,
    estimatedSteps: estimateLoraTrainingSteps(images.length, settings),
    estimatedSeconds: estimateLoraTrainingSeconds(
      architecture,
      images.length,
      settings,
    ),
  }
}

export function machineDataset(row: LoraTraining) {
  const training = serializeLoraTraining(row)
  return {
    id: training.id,
    status: training.status,
    name: training.name,
    trigger: training.trigger,
    version: training.version,
    outputName: training.outputName,
    classWord: training.classWord,
    kind: training.kind,
    folder: training.folder,
    architecture: training.architecture,
    baseModel: training.baseModel,
    settings: training.settings,
    isMature: training.isMature,
    images: training.images.map((image) => ({
      file: image.file,
      caption: buildLoraCaption(
        training.trigger,
        training.classWord,
        training.identityTags,
        image.caption,
      ),
      url: `/api/lora/training/${training.id}/image?file=${encodeURIComponent(image.file)}`,
    })),
  }
}

type EnqueueResponse = {
  success?: boolean
  message?: string
  data?: { jobId?: number }
}

export async function queueLoraSamples(
  event: H3Event,
  row: LoraTraining,
  planOverride?: Partial<LoraSamplePlan> | null,
): Promise<LoraSampleJob[]> {
  if (!row.resourceId) {
    throw createError({
      statusCode: 409,
      message: 'This LoRA has no registered Resource yet.',
    })
  }
  const training = serializeLoraTraining(row)
  const plan = normalizeLoraSamplePlan({
    ...training.samplePlan,
    ...(planOverride ?? {}),
  })
  const styles = LORA_SAMPLE_STYLES.filter((style) =>
    plan.styles.includes(style.key),
  )
  const lanes = loraSampleLanes(
    training.architecture,
    training.baseModel,
    plan.checkpoints,
  )
  if (!lanes.length || !styles.length) {
    throw createError({
      statusCode: 400,
      message:
        'Set a base model or a sample checkpoint, and at least one style, before queueing samples.',
    })
  }
  const batch = Date.now().toString(36)
  const jobs: LoraSampleJob[] = []

  for (const lane of lanes) {
    for (const style of styles) {
      for (let index = 0; index < plan.imagesPerStyle; index += 1) {
        const job: LoraSampleJob = {
          styleKey: style.key,
          styleLabel: style.label,
          checkpoint: lane.checkpoint,
          engine: lane.engine,
          jobId: null,
        }
        try {
          const response = await event.$fetch<EnqueueResponse, string>(
            '/api/art/enqueue',
            {
              method: 'POST',
              body: {
                engine: lane.engine,
                checkpoint: lane.checkpoint,
                promptString: buildLoraSamplePrompt(
                  training.kind,
                  training.trigger,
                  training.classWord,
                  training.identityTags,
                  style,
                ),
                loras: [
                  { resourceId: row.resourceId, strength: plan.strength },
                ],
                width: lane.width,
                height: lane.height,
                isPublic: false,
                isMature: training.isMature,
                designer: 'LoRA Studio',
                projectSlug: 'lora-studio',
                requestKey: `lora-studio:${training.id}:${batch}:${lane.engine}:${style.key}:${index}`,
              },
            },
          )
          const jobId = Number(response?.data?.jobId)
          if (response?.success && Number.isInteger(jobId) && jobId > 0) {
            job.jobId = jobId
          } else {
            job.error = response?.message || 'Enqueue returned no job id.'
          }
        } catch (error) {
          job.error = errorHandler(error).message || 'Enqueue failed.'
        }
        jobs.push(job)
      }
    }
  }

  const previous = training.sampleJobs.filter((job) => job.jobId)
  await prisma.loraTraining.update({
    where: { id: row.id },
    data: {
      samplePlan: JSON.stringify(plan),
      sampleJobs: JSON.stringify([...jobs, ...previous].slice(0, 120)),
    },
  })
  return jobs
}

export async function sampleGallery(jobs: LoraSampleJob[]) {
  const ids = jobs
    .map((job) => job.jobId)
    .filter((id): id is number => Number.isInteger(id))
  if (!ids.length) return []
  const rows = await prisma.artJob.findMany({
    where: { id: { in: ids } },
    select: { id: true, status: true, artImageId: true, error: true },
  })
  const imageIds = rows
    .map((row) => row.artImageId)
    .filter((id): id is number => Number.isInteger(id))
  const images = imageIds.length
    ? await prisma.artImage.findMany({
        where: { id: { in: imageIds } },
        select: { id: true, imagePath: true },
      })
    : []
  return jobs.map((job) => {
    const row = rows.find((candidate) => candidate.id === job.jobId)
    const image = images.find((candidate) => candidate.id === row?.artImageId)
    return {
      ...job,
      status: row?.status ?? (job.jobId ? 'UNKNOWN' : 'NOT_QUEUED'),
      artImageId: row?.artImageId ?? null,
      imageUrl: image
        ? image.imagePath || `/api/art/images/${image.id}/file`
        : null,
      jobError: row?.error ?? job.error ?? null,
    }
  })
}
