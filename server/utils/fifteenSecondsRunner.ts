// /server/utils/fifteenSecondsRunner.ts
//
// Makes the films of "We Gave AI 15 Seconds" (rainbow-butterflies). Poll-driven
// like the forum posters: the local text worker's polls call `runFilms`, so
// nothing runs while the home machine is off. Each pass moves every open film
// one step:
//   WRITING  the director's shot list, one local TextJob
//   STILLS   one picture per shot (Krea 2 or the director's checkpoint)
//   CLIPS    one LTX clip per still, and one ACE-Step instrumental
//   CUTTING  ffmpeg in this container joins them behind the opening card
// Only local models and the home queue are used. A finished film appears on
// the site; sharing it anywhere else is always done by a person.
// Kill switch: FIFTEEN_SECONDS_DISABLED=true.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { enqueueArtForUser } from './artEnqueueForUser'
import { readArtImageBytes, readArtImageDataUrl } from './artImageBytes'
import { joinFilm, type FilmShotBytes } from './filmJoin'
import { readDbMaxPacketBytes } from './musicVideo'
import { cancelTextJob, enqueueTextJob } from './textJobQueue'
import { parseTextJobEnqueue, textJobDefaultsFromEnv } from './textJobContract'
import { listTextWorkers } from './textWorkerRegistry'
import { pickAgentAutoPostModel } from '~/utils/agentAutoPostRules'
import { clampUploadToPacket } from '~/utils/musicVideoFinal'
import { clipFrameSize } from '~/utils/musicVideoMotion'
import {
  MUSIC_VIDEO_KREA_CFG,
  MUSIC_VIDEO_KREA_STEPS,
  kreaFrameSize,
} from '~/utils/musicVideoScenes'
import { getVideoPreset } from '~/utils/videoPresets'
import {
  FIFTEEN_SECONDS_PROJECT,
  FILM_MAX_CUTS,
  FILM_MAX_TRIES,
  FILM_MUSIC_SECONDS,
  FILM_OPEN_STATUSES,
  FILM_SETTINGS_DEFAULTS,
  applyFilmScript,
  filmClipPrompt,
  filmClipSeconds,
  filmDirectorPrompt,
  filmDirectorSystem,
  filmFileName,
  filmHasRoom,
  filmStillPrompt,
  filmTextProblem,
  newFilmDoc,
  parseFilmDoc,
  readFilmScript,
  pickedFilmIdea,
  type FilmDoc,
  type FilmIdea,
  type FilmLook,
  type FilmSettings,
  type FilmShot,
} from '~/utils/fifteenSeconds'

const DAY_MS = 24 * 60 * 60_000
const CUT_STALE_MS = 25 * 60_000
/** Just ahead of the ordinary art backlog, so a film is not days in coming. */
const FILM_PRIORITY = 110
const MAX_FILM_BYTES = 24 * 1024 * 1024
const CLIP_PRESET = 'ltx-12gb-balanced'
/** Every step can be repeated safely, so a passing fault gets more chances. */
const MAX_FAULTS = 3
const faults = new Map<number, number>()

type FilmRow = Prisma.FifteenSecondsFilmGetPayload<Record<string, never>>

export type FilmDirector = {
  id: number | null
  name: string
  bio: string | null
  look: FilmLook
}

export function filmsKillSwitch(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return /^(1|true|yes)$/i.test(env.FIFTEEN_SECONDS_DISABLED?.trim() ?? '')
}

function short(value: unknown, max = 380): string {
  const text = value instanceof Error ? value.message : String(value ?? '')
  return text.replace(/\s+/g, ' ').trim().slice(0, max) || 'error'
}

export async function filmSettings(userId: number): Promise<FilmSettings> {
  const row = await prisma.fifteenSecondsSettings.findUnique({
    where: { userId },
    select: {
      enabled: true,
      dailyLimit: true,
      smooth: true,
      music: true,
      wide: true,
    },
  })
  return row ?? { ...FILM_SETTINGS_DEFAULTS }
}

/** Why a film cannot start now, or null when it can. */
export async function filmRoom(
  userId: number,
  now: Date = new Date(),
): Promise<string | null> {
  if (filmsKillSwitch()) return 'Film making is switched off on the server.'
  const [settings, startedLastDay, open] = await Promise.all([
    filmSettings(userId),
    prisma.fifteenSecondsFilm.count({
      where: {
        userId,
        status: { not: 'CANCELLED' },
        createdAt: { gte: new Date(now.getTime() - DAY_MS) },
      },
    }),
    prisma.fifteenSecondsFilm.count({
      where: { userId, status: { in: [...FILM_OPEN_STATUSES] } },
    }),
  ])
  return filmHasRoom({ settings, startedLastDay, open })
}

async function enqueueScript(
  film: { id: number; userId: number },
  doc: FilmDoc,
  director: Pick<FilmDirector, 'name' | 'bio'>,
  problem: string | null,
): Promise<number> {
  const model = pickAgentAutoPostModel(
    listTextWorkers()
      .filter((worker) => worker.live && worker.providers.includes('ollama'))
      .flatMap((worker) => worker.models),
  )
  const enqueue = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      system: filmDirectorSystem({ ...director, look: doc.look }),
      prompt: filmDirectorPrompt(doc, problem),
      format: 'json',
      maxTokens: 1200,
      temperature: 0.9,
      priority: -5,
      maxAttempts: 2,
      idempotencyKey: `film-script:${film.id}:${doc.scriptTries}`,
    },
    textJobDefaultsFromEnv(process.env),
  )
  const { job } = await enqueueTextJob(film.userId, enqueue)
  return job.id
}

export type NewFilm = {
  userId: number
  /** One idea to film, or a few for the director to choose from. */
  ideas: readonly FilmIdea[]
  director: FilmDirector
  /** The forum bot's turn this film belongs to. */
  botRunId?: number | null
}

export async function startFilm(input: NewFilm): Promise<{ id: number }> {
  const { ideas, director } = input
  if (!ideas.length) throw new Error('There is no idea to film.')
  for (const { text } of ideas) {
    const problem = filmTextProblem(text)
    if (problem) throw new Error(`This idea can't be filmed. ${problem}`)
  }
  const doc = newFilmDoc(ideas, director.look, director.bio)
  const only = ideas.length === 1 ? ideas[0]! : null
  const film = await prisma.fifteenSecondsFilm.create({
    data: {
      userId: input.userId,
      doc: JSON.stringify(doc),
      directorId: director.id,
      directorName: director.name.slice(0, 256),
      ideaChatId: only?.chatId ?? null,
      authorName: only?.author?.slice(0, 256) ?? null,
      botRunId: input.botRunId ?? null,
    },
    select: { id: true, userId: true },
  })
  try {
    const textJobId = await enqueueScript(film, doc, director, null)
    await prisma.fifteenSecondsFilm.update({
      where: { id: film.id },
      data: { textJobId },
    })
  } catch (error) {
    await failFilm(film.id, error)
    throw error
  }
  return { id: film.id }
}

async function failFilm(id: number, error: unknown): Promise<void> {
  await prisma.fifteenSecondsFilm.updateMany({
    where: { id, status: { in: [...FILM_OPEN_STATUSES] } },
    data: { status: 'FAILED', error: short(error) },
  })
}

/** Save a step only if nobody cancelled or advanced the film meanwhile. */
async function saveStep(
  film: FilmRow,
  doc: FilmDoc,
  data: Prisma.FifteenSecondsFilmUncheckedUpdateManyInput = {},
): Promise<boolean> {
  const saved = await prisma.fifteenSecondsFilm.updateMany({
    where: { id: film.id, status: film.status },
    data: { ...data, doc: JSON.stringify(doc) },
  })
  return saved.count === 1
}

/** Stop a film and whatever it still has waiting in the queues. */
export async function cancelFilm(id: number): Promise<boolean> {
  const film = await prisma.fifteenSecondsFilm.findUnique({ where: { id } })
  if (!film) return false
  const stopped = await prisma.fifteenSecondsFilm.updateMany({
    where: { id, status: { in: [...FILM_OPEN_STATUSES] } },
    data: { status: 'CANCELLED', error: null },
  })
  if (stopped.count !== 1) return false
  const doc = parseFilmDoc(film.doc)
  const jobs = [
    ...doc.shots.flatMap((shot) => [shot.stillJobId, shot.clipJobId]),
    doc.music?.jobId ?? null,
  ].filter((jobId): jobId is number => jobId !== null)
  await prisma.artJob.updateMany({
    where: {
      id: { in: jobs },
      userId: film.userId,
      projectSlug: FIFTEEN_SECONDS_PROJECT,
      status: 'PENDING',
    },
    data: { status: 'CANCELLED' },
  })
  if (film.textJobId) await cancelTextJob(film.textJobId).catch(() => null)
  return true
}

function scriptAnswer(result: string | null): string {
  try {
    const parsed = JSON.parse(result || '{}') as { text?: unknown }
    return typeof parsed.text === 'string' ? parsed.text : ''
  } catch {
    return ''
  }
}

async function stepWriting(film: FilmRow, doc: FilmDoc): Promise<void> {
  const job = film.textJobId
    ? await prisma.textJob.findUnique({
        where: { id: film.textJobId },
        select: { status: true, result: true, error: true },
      })
    : null
  if (job && ['PENDING', 'CLAIMED'].includes(job.status)) return
  const verdict =
    job?.status === 'DONE'
      ? readFilmScript(scriptAnswer(job.result), doc.look)
      : ({
          ok: false,
          reason: job?.error || 'The director did not answer.',
        } as const)
  if (!verdict.ok) {
    if (doc.scriptTries >= FILM_MAX_TRIES + 1) {
      throw new Error(`No usable script. ${verdict.reason}`)
    }
    const next = { ...doc, scriptTries: doc.scriptTries + 1 }
    const textJobId = await enqueueScript(
      film,
      next,
      { name: film.directorName, bio: doc.bio ?? null },
      verdict.reason,
    )
    await saveStep(film, next, { textJobId })
    return
  }
  const { script } = verdict
  const picked = pickedFilmIdea(doc, script)
  await saveStep(film, applyFilmScript(doc, script), {
    status: 'STILLS',
    ...(picked
      ? {
          ideaChatId: picked.chatId,
          authorName: picked.author?.slice(0, 256) ?? null,
        }
      : {}),
    title: script.title,
    logline: script.logline || null,
  })
}

type JobState = { status: string; artImageId: number | null }

async function jobStates(
  ids: Array<number | null | undefined>,
): Promise<Map<number, JobState>> {
  const wanted = ids.filter((id): id is number => typeof id === 'number')
  if (!wanted.length) return new Map()
  const jobs = await prisma.artJob.findMany({
    where: { id: { in: wanted } },
    select: { id: true, status: true, artImageId: true },
  })
  return new Map(jobs.map(({ id, ...state }) => [id, state]))
}

type JobOutcome =
  | { kind: 'done'; artImageId: number }
  | { kind: 'waiting' }
  | { kind: 'ask' }
  | { kind: 'lost' }

/** What to do about one render, given how often it was asked for. */
function renderOutcome(
  jobId: number | null,
  tries: number,
  jobs: Map<number, JobState>,
): JobOutcome {
  const job = jobId === null ? undefined : jobs.get(jobId)
  if (job?.status === 'DONE' && job.artImageId) {
    return { kind: 'done', artImageId: job.artImageId }
  }
  if (job && ['PENDING', 'RUNNING'].includes(job.status)) {
    return { kind: 'waiting' }
  }
  return tries < FILM_MAX_TRIES ? { kind: 'ask' } : { kind: 'lost' }
}

function filmKey(film: FilmRow, part: string, tries: number): string {
  return `fifteen-seconds:${film.id}:${part}:${tries}`
}

async function askStill(
  film: FilmRow,
  doc: FilmDoc,
  shot: FilmShot,
  index: number,
): Promise<FilmShot> {
  const { checkpoint, loras } = doc.look
  const tries = shot.stillTries + 1
  const { jobId } = await enqueueArtForUser(film.userId, {
    ...(checkpoint
      ? {
          engine: 'comfy',
          checkpoint,
          negativePrompt:
            'text, letters, watermark, signature, logo, blurry, deformed, extra limbs',
        }
      : {
          engine: 'krea2',
          steps: MUSIC_VIDEO_KREA_STEPS,
          cfg: MUSIC_VIDEO_KREA_CFG,
        }),
    promptString: filmStillPrompt(doc, shot),
    ...kreaFrameSize('9:16'),
    loras,
    isPublic: false,
    isMature: false,
    designer: film.directorName,
    priority: FILM_PRIORITY,
    projectSlug: FIFTEEN_SECONDS_PROJECT,
    requestKey: filmKey(film, `still-${index + 1}`, tries),
  })
  return { ...shot, stillJobId: jobId, stillTries: tries }
}

async function stepStills(film: FilmRow, doc: FilmDoc): Promise<void> {
  const jobs = await jobStates(doc.shots.map((shot) => shot.stillJobId))
  const shots: FilmShot[] = []
  let waiting = false
  for (const [index, shot] of doc.shots.entries()) {
    if (shot.stillArtImageId || shot.dropped) {
      shots.push(shot)
      continue
    }
    const outcome = renderOutcome(shot.stillJobId, shot.stillTries, jobs)
    if (outcome.kind === 'done') {
      shots.push({ ...shot, stillArtImageId: outcome.artImageId })
    } else if (outcome.kind === 'lost') {
      shots.push({ ...shot, dropped: true })
    } else {
      waiting = true
      shots.push(
        outcome.kind === 'ask' ? await askStill(film, doc, shot, index) : shot,
      )
    }
  }
  const next = { ...doc, shots }
  if (waiting) {
    await saveStep(film, next)
    return
  }
  if (shots.filter((shot) => !shot.dropped).length < 2) {
    throw new Error('Too few pictures could be made for a film.')
  }
  await saveStep(film, next, { status: 'CLIPS' })
}

async function askClip(
  film: FilmRow,
  doc: FilmDoc,
  shot: FilmShot,
  index: number,
  smooth: boolean,
): Promise<FilmShot> {
  const preset = getVideoPreset(CLIP_PRESET)!
  const firstImageBase64 = await readArtImageDataUrl(shot.stillArtImageId)
  if (!firstImageBase64) throw new Error('A finished picture has no file.')
  const kept = doc.shots.filter((entry) => !entry.dropped).length
  const tries = shot.clipTries + 1
  const { jobId } = await enqueueArtForUser(film.userId, {
    engine: 'ltx',
    presetId: preset.id,
    promptString: filmClipPrompt(doc, shot),
    negativePrompt: '',
    firstImageBase64,
    imageFit: 'crop',
    ...clipFrameSize(preset, '9:16'),
    durationSeconds: filmClipSeconds(kept),
    fps: smooth ? 24 : preset.fps,
    loop: false,
    outputFormat: 'mp4',
    renderScale: preset.renderScale,
    latentUpscaleModel: preset.latentUpscaleModel,
    refineSampler: preset.refineSampler,
    refineSigmas: preset.refineSigmas,
    timeoutSeconds: preset.timeoutSeconds,
    loras: doc.look.videoLoras,
    isPublic: false,
    isMature: false,
    designer: film.directorName,
    priority: FILM_PRIORITY,
    projectSlug: FIFTEEN_SECONDS_PROJECT,
    requestKey: filmKey(film, `clip-${index + 1}`, tries),
  })
  return { ...shot, clipJobId: jobId, clipTries: tries }
}

async function stepMusic(
  film: FilmRow,
  music: FilmDoc['music'],
  wanted: boolean,
  jobs: Map<number, JobState>,
): Promise<{ music: FilmDoc['music']; waiting: boolean }> {
  if (!music || music.artImageId || music.lost) return { music, waiting: false }
  if (!wanted) return { music: { ...music, lost: true }, waiting: false }
  const outcome = renderOutcome(music.jobId, music.tries, jobs)
  if (outcome.kind === 'done') {
    return {
      music: { ...music, artImageId: outcome.artImageId },
      waiting: false,
    }
  }
  if (outcome.kind === 'lost') {
    return { music: { ...music, lost: true }, waiting: false }
  }
  if (outcome.kind === 'waiting') return { music, waiting: true }
  const tries = music.tries + 1
  const { jobId } = await enqueueArtForUser(film.userId, {
    engine: 'acestep',
    promptString: music.prompt,
    lyrics: '',
    durationSeconds: FILM_MUSIC_SECONDS,
    isPublic: false,
    isMature: false,
    designer: film.directorName,
    priority: FILM_PRIORITY,
    projectSlug: FIFTEEN_SECONDS_PROJECT,
    requestKey: filmKey(film, 'music', tries),
  })
  return { music: { ...music, jobId, tries }, waiting: true }
}

async function stepClips(film: FilmRow, doc: FilmDoc): Promise<void> {
  const settings = await filmSettings(film.userId)
  const jobs = await jobStates([
    ...doc.shots.map((shot) => shot.clipJobId),
    doc.music?.jobId,
  ])
  const shots: FilmShot[] = []
  let waiting = false
  for (const [index, shot] of doc.shots.entries()) {
    if (shot.dropped || shot.clipArtImageId || shot.clipLost) {
      shots.push(shot)
      continue
    }
    const outcome = renderOutcome(shot.clipJobId, shot.clipTries, jobs)
    if (outcome.kind === 'done') {
      shots.push({ ...shot, clipArtImageId: outcome.artImageId })
    } else if (outcome.kind === 'lost') {
      shots.push({ ...shot, clipLost: true })
    } else {
      waiting = true
      shots.push(
        outcome.kind === 'ask'
          ? await askClip(film, doc, shot, index, settings.smooth)
          : shot,
      )
    }
  }
  const song = await stepMusic(film, doc.music, settings.music, jobs)
  const next = { ...doc, shots, music: song.music }
  if (waiting || song.waiting) {
    await saveStep(film, next)
    return
  }
  if (!shots.some((shot) => shot.clipArtImageId)) {
    throw new Error('None of the clips could be made.')
  }
  if (next.cutTries >= FILM_MAX_CUTS) {
    throw new Error('The film could not be joined.')
  }
  const cutting = { ...next, cutTries: next.cutTries + 1 }
  if (await saveStep(film, cutting, { status: 'CUTTING' })) {
    void cutFilm({ ...film, status: 'CUTTING' }, cutting, settings)
  }
}

async function shotBytes(shot: FilmShot): Promise<FilmShotBytes> {
  if (shot.clipArtImageId) {
    const clip = await readArtImageBytes(shot.clipArtImageId)
    if (clip) {
      return {
        kind: 'clip',
        bytes: Buffer.from(clip.base64, 'base64'),
        extension: clip.fileType,
      }
    }
  }
  const still = await readArtImageBytes(shot.stillArtImageId)
  if (!still) throw new Error('A finished shot has no file.')
  return {
    kind: 'still',
    bytes: Buffer.from(still.base64, 'base64'),
    extension: still.fileType,
  }
}

async function storeCut(
  film: FilmRow,
  bytes: Buffer,
  fileName: string,
  fileType: 'mp4' | 'webp',
  isMature: boolean,
): Promise<number> {
  const image = await prisma.artImage.create({
    data: {
      imageData: bytes.toString('base64'),
      fileName,
      fileType,
      promptString: film.title,
      designer: film.directorName.slice(0, 190),
      isPublic: false,
      isMature,
      User: { connect: { id: film.userId } },
    },
    select: { id: true },
  })
  return image.id
}

/** Runs apart from the poll that started it, because joining takes a while. */
export async function cutFilm(
  film: FilmRow,
  doc: FilmDoc,
  settings: Pick<FilmSettings, 'wide'>,
): Promise<void> {
  try {
    const shots = doc.shots.filter((shot) => !shot.dropped)
    const used = shots.flatMap((shot) => [
      shot.stillArtImageId,
      shot.clipArtImageId,
    ])
    // A mature LoRA marks its renders mature whoever picked it. Such a film
    // is kept for its owner and never shown on the public shelf.
    const isMature =
      (await prisma.artImage.count({
        where: {
          id: { in: used.filter((id): id is number => id !== null) },
          isMature: true,
        },
      })) > 0
    const music = await readArtImageBytes(doc.music?.artImageId)
    const joined = await joinFilm({
      shots: await Promise.all(shots.map(shotBytes)),
      music: music ? Buffer.from(music.base64, 'base64') : null,
      maxBytes: clampUploadToPacket(
        MAX_FILM_BYTES,
        await readDbMaxPacketBytes(),
      ),
      wide: settings.wide,
    })
    const name = (wide: boolean) => filmFileName(film.title, film.id, wide)
    const uprightArtImageId = await storeCut(
      film,
      joined.upright,
      name(false),
      'mp4',
      isMature,
    )
    const wideArtImageId = joined.wide
      ? await storeCut(film, joined.wide, name(true), 'mp4', isMature)
      : null
    const posterArtImageId = await storeCut(
      film,
      joined.poster,
      name(false).replace(/mp4$/, 'webp'),
      'webp',
      isMature,
    )
    await saveStep(film, doc, {
      status: 'DONE',
      uprightArtImageId,
      wideArtImageId,
      posterArtImageId,
      finishedAt: new Date(),
      error: null,
      ...(isMature ? { isPublic: false } : {}),
    })
  } catch (error) {
    console.warn('[fifteen-seconds] join failed:', short(error))
    const retry = doc.cutTries < FILM_MAX_CUTS
    await saveStep(film, doc, {
      status: retry ? 'CLIPS' : 'FAILED',
      error: short(error),
    }).catch(() => false)
  }
}

export async function advanceFilms(now: Date = new Date()): Promise<number> {
  // A join that a restart cut short goes back a step and is joined again.
  await prisma.fifteenSecondsFilm.updateMany({
    where: {
      status: 'CUTTING',
      updatedAt: { lt: new Date(now.getTime() - CUT_STALE_MS) },
    },
    data: { status: 'CLIPS' },
  })
  const films = await prisma.fifteenSecondsFilm.findMany({
    where: { status: { in: ['WRITING', 'STILLS', 'CLIPS'] } },
    orderBy: { id: 'asc' },
    take: 5,
  })
  for (const film of films) {
    try {
      const doc = parseFilmDoc(film.doc)
      if (film.status === 'WRITING') await stepWriting(film, doc)
      else if (film.status === 'STILLS') await stepStills(film, doc)
      else await stepClips(film, doc)
      faults.delete(film.id)
    } catch (error) {
      const count = (faults.get(film.id) ?? 0) + 1
      if (count < MAX_FAULTS) {
        faults.set(film.id, count)
        continue
      }
      faults.delete(film.id)
      await failFilm(film.id, error)
    }
  }
  return films.length
}

/** Never throws: called from the text worker's polls. */
export async function runFilms(now: Date = new Date()): Promise<number | null> {
  if (filmsKillSwitch()) return null
  try {
    return await advanceFilms(now)
  } catch (error) {
    console.warn('[fifteen-seconds] run failed:', short(error))
    return null
  }
}
