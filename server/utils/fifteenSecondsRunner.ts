// /server/utils/fifteenSecondsRunner.ts
//
// Makes the films of "We Gave AI 5 Seconds" (rainbow-butterflies). Poll-driven
// like the forum posters: the local text worker's polls call `runFilms`, so
// nothing runs while the home machine is off. Each pass moves every open film
// one step:
//   WRITING  the director's shot list, one local TextJob
//   STILLS   how the shot opens (Krea 2 or the director's checkpoint), then how
//            it ends, painted over that by Kontext so the place stays the same
//   CLIPS    one LTX clip from the first picture to the last, and one ACE-Step
//            instrumental
//   CUTTING  ffmpeg in this container joins them behind the opening card
// A film of a private film board goes the same way, but its jobs are sealed and
// its files stay in that forum (forumRoomFilms.ts).
// Only local models and the home queue are used. A finished film appears on
// the site; sharing it anywhere else is always done by a person.
// Kill switch: FIFTEEN_SECONDS_DISABLED=true.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { CommunityIdeaTransaction } from './communityIdeaRunner'
import { enqueueArtForUser } from './artEnqueueForUser'
import { checkArtPromptContract } from './artPromptContract'
import { readArtImageBytes, type ArtImageBytes } from './artImageBytes'
import { joinFilm, type FilmShotBytes, type JoinedFilm } from './filmJoin'
import { readDbMaxPacketBytes } from './musicVideo'
import {
  FORUM_FILM_TAG,
  dropPrivateCut,
  dropPrivateWork,
  privateFilmFileIds,
  readPrivateFilmFile,
  storePrivateCut,
} from './forumRoomFilms'
import { openTextJobResult } from './sealedJob'
import {
  cancelTextJob,
  enqueueSealedTextJob,
  enqueueTextJob,
} from './textJobQueue'
import {
  TEXT_JOB_INTERACTIVE_PRIORITY,
  parseTextJobEnqueue,
  textJobDefaultsFromEnv,
} from './textJobContract'
import { listTextWorkers } from './textWorkerRegistry'
import { FORUM_ADULT_NEGATIVE, forumAgeProblem } from '~/utils/forumAdultCheck'
import { clampUploadToPacket } from '~/utils/musicVideoFinal'
import { clipFrameSize } from '~/utils/musicVideoMotion'
import {
  MUSIC_VIDEO_KREA_CFG,
  MUSIC_VIDEO_KREA_STEPS,
} from '~/utils/musicVideoScenes'
import { getVideoPreset } from '~/utils/videoPresets'
import {
  FIFTEEN_SECONDS_PROJECT,
  FILM_MAX_CUTS,
  FILM_MAX_TRIES,
  FILM_MUSIC_SECONDS,
  FILM_OPEN_STATUSES,
  FILM_SCRIPT_TOKENS,
  FILM_SETTINGS_DEFAULTS,
  FILM_STILL_SIZE,
  applyFilmScript,
  filmBoardOf,
  filmClipPrompt,
  filmClipSeconds,
  filmDirectorPrompt,
  filmDirectorSystem,
  filmEndPrompt,
  filmFileName,
  filmHasRoom,
  filmJobIds,
  filmStillPrompt,
  filmTextProblem,
  newFilmDoc,
  parseFilmDoc,
  pickFilmScriptModel,
  readFilmScript,
  pickedFilmIdea,
  type FilmDoc,
  type FilmIdea,
  type FilmLook,
  type FilmScript,
  type FilmScriptVerdict,
  type FilmSettings,
  type FilmShot,
} from '~/utils/fifteenSeconds'

const DAY_MS = 24 * 60 * 60_000
const CUT_STALE_MS = 25 * 60_000
/** Just ahead of the ordinary art backlog, so a film is not days in coming. */
const FILM_PRIORITY = 110
/** A film waits for its script, so scripts are written before waiting
 * pictures, like the bots' posts. There are at most a few a day. */
const SCRIPT_PRIORITY = TEXT_JOB_INTERACTIVE_PRIORITY
const MAX_FILM_BYTES = 24 * 1024 * 1024
const CLIP_PRESET = 'ltx-12gb-balanced'
const END_STEPS = 24
const END_GUIDANCE = 2.5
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

/** The private film board a film is made in; null for the public forum. */
export type PrivateFilmBoard = { id: number; dailyPictures: number } | null

/** Why a film cannot start now, or null when it can. The home computer makes
 * one film at a time wherever it is for; a private board counts its own films
 * a day. */
export async function filmRoom(
  userId: number,
  now: Date = new Date(),
  board: PrivateFilmBoard = null,
): Promise<string | null> {
  if (filmsKillSwitch()) return 'Film making is switched off on the server.'
  const [settings, startedLastDay, open] = await Promise.all([
    filmSettings(userId),
    prisma.fifteenSecondsFilm.count({
      where: {
        userId,
        roomId: board?.id ?? null,
        status: { not: 'CANCELLED' },
        createdAt: { gte: new Date(now.getTime() - DAY_MS) },
      },
    }),
    prisma.fifteenSecondsFilm.count({
      where: { userId, status: { in: [...FILM_OPEN_STATUSES] } },
    }),
  ])
  return filmHasRoom({
    settings: board
      ? { ...settings, dailyLimit: board.dailyPictures }
      : settings,
    startedLastDay,
    open,
  })
}

async function enqueueScript(
  film: { id: number; userId: number; roomId: number | null },
  doc: FilmDoc,
  director: Pick<FilmDirector, 'name' | 'bio'>,
  problem: string | null,
  db: Pick<CommunityIdeaTransaction, 'textJob'> = prisma,
): Promise<number> {
  const model = pickFilmScriptModel(
    listTextWorkers()
      .filter((worker) => worker.live && worker.providers.includes('ollama'))
      .flatMap((worker) => worker.models),
  )
  const enqueue = parseTextJobEnqueue(
    {
      provider: 'ollama',
      model,
      system: filmDirectorSystem({
        ...director,
        look: doc.look,
        board: doc.board,
      }),
      prompt: filmDirectorPrompt(doc, problem),
      format: 'json',
      maxTokens: FILM_SCRIPT_TOKENS,
      temperature: 0.9,
      priority: SCRIPT_PRIORITY,
      maxAttempts: 2,
      idempotencyKey: `film-script:${film.id}:${doc.scriptTries}`,
    },
    textJobDefaultsFromEnv(process.env),
  )
  if (film.roomId) return enqueueSealedTextJob(film.userId, enqueue)
  const { job } = await enqueueTextJob(film.userId, enqueue, db)
  return job.id
}

export type NewFilm = {
  userId: number
  /** One idea to film, or a few for the director to choose from. */
  ideas: readonly FilmIdea[]
  director: FilmDirector
  community?: { quote: string; official: boolean }
  /** The forum bot's turn this film belongs to. */
  botRunId?: number | null
  /** The private film board it is made in. */
  room?: { id: number; isPrivate: boolean; isMature: boolean } | null
}

export function startFilm(input: NewFilm): Promise<{ id: number }>
export function startFilm(
  input: NewFilm,
  tx: CommunityIdeaTransaction,
): Promise<{ id: number; scriptJobId: number }>
export async function startFilm(
  input: NewFilm,
  tx?: CommunityIdeaTransaction,
): Promise<{ id: number; scriptJobId?: number }> {
  const db = tx ?? prisma
  const { ideas, director } = input
  const board = input.room ? filmBoardOf(input.room) : 'public'
  const roomId = board === 'public' ? null : input.room!.id
  if (tx && roomId)
    throw new Error('Transactional community films must be public.')
  if (!ideas.length) throw new Error('There is no idea to film.')
  for (const { text, author } of ideas) {
    const problem = filmTextProblem(text, board, author ?? '')
    if (problem) throw new Error(`This idea can't be filmed. ${problem}`)
  }
  if (board === 'mature') {
    const problem = forumAgeProblem(director.look.style)
    if (problem) throw new Error(`This look can't be filmed here. ${problem}`)
  }
  const doc = newFilmDoc(ideas, director.look, director.bio, board)
  if (!roomId && input.community) doc.community = input.community
  const only = ideas.length === 1 ? ideas[0]! : null
  const film = await db.fifteenSecondsFilm.create({
    data: {
      userId: input.userId,
      doc: JSON.stringify(doc),
      directorId: director.id,
      directorName: director.name.slice(0, 256),
      ideaChatId: only?.chatId ?? null,
      authorName: only?.author?.slice(0, 256) ?? null,
      botRunId: input.botRunId ?? null,
      roomId,
      isPublic: roomId === null,
    },
    select: { id: true, userId: true, roomId: true },
  })
  try {
    const textJobId = await enqueueScript(film, doc, director, null, db)
    await db.fifteenSecondsFilm.update({
      where: { id: film.id },
      data: { textJobId },
    })
    return tx ? { id: film.id, scriptJobId: textJobId } : { id: film.id }
  } catch (error) {
    if (!tx) await failFilm(film.id, error)
    throw error
  }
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
  await prisma.artJob.updateMany({
    where: {
      id: { in: filmJobIds(doc) },
      userId: film.userId,
      projectSlug: filmProject(film),
      status: 'PENDING',
    },
    data: { status: 'CANCELLED' },
  })
  if (film.textJobId) await cancelTextJob(film.textJobId).catch(() => null)
  return true
}

function scriptAnswer(result: string | null): string {
  try {
    const parsed = JSON.parse(openTextJobResult(result) || '{}') as {
      text?: unknown
    }
    return typeof parsed.text === 'string' ? parsed.text : ''
  } catch {
    return ''
  }
}

function promptProblem(doc: FilmDoc, script: FilmScript): string | null {
  for (const shot of script.shots) {
    const [problem] = checkArtPromptContract({
      prompt: filmStillPrompt(doc, shot),
      engine: doc.look.checkpoint ? 'comfy' : 'krea2',
    })
    if (problem) return `A picture can't be painted. ${problem.detail}`
    const [stuck] = checkArtPromptContract({
      prompt: filmClipPrompt(doc, shot),
      engine: 'ltx',
    })
    if (stuck) return `A shot can't be filmed. ${stuck.detail}`
    const [odd] = shot.ending
      ? checkArtPromptContract({
          prompt: filmEndPrompt(shot),
          engine: 'kontext',
        })
      : []
    if (odd) return `The ending can't be painted. ${odd.detail}`
  }
  return null
}

async function stepWriting(film: FilmRow, doc: FilmDoc): Promise<void> {
  const job = film.textJobId
    ? await prisma.textJob.findUnique({
        where: { id: film.textJobId },
        select: { status: true, result: true, error: true, priority: true },
      })
    : null
  if (job && ['PENDING', 'CLAIMED'].includes(job.status)) {
    // One asked for before scripts went first moves up the line.
    if (job.status === 'PENDING' && job.priority < SCRIPT_PRIORITY) {
      await prisma.textJob.updateMany({
        where: { id: film.textJobId!, status: 'PENDING' },
        data: { priority: SCRIPT_PRIORITY },
      })
    }
    return
  }
  const lastTry = doc.scriptTries >= FILM_MAX_TRIES + 1
  let verdict: FilmScriptVerdict =
    job?.status === 'DONE'
      ? readFilmScript(
          scriptAnswer(job.result),
          doc.look,
          doc.board,
          film.directorName,
          {
            lastTry,
            titles: [
              ...(doc.ideas ?? []).map((idea) => idea.text),
              doc.idea,
            ].map((idea) => idea.split('\n')[0] ?? ''),
          },
        )
      : {
          ok: false,
          reason:
            `The writing model did not finish. ${job?.error ?? ''}`.trim(),
        }
  // The art queue refuses a picture with wording it knows paints badly, so
  // the director hears about it now, while there is time to write it again.
  const unpaintable =
    verdict.ok && !lastTry ? promptProblem(doc, verdict.script) : null
  if (unpaintable) verdict = { ok: false, reason: unpaintable }
  if (!verdict.ok) {
    if (lastTry) throw new Error(`No usable script. ${verdict.reason}`)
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

/** `artImageId` is the finished file: an ArtImage, or for a private film a
 * ForumRoomFilmFile. filmFile() reads either. */
type JobState = { status: string; artImageId: number | null }

async function jobStates(
  film: FilmRow,
  doc: FilmDoc,
): Promise<Map<number, JobState>> {
  const wanted = filmJobIds(doc)
  if (!wanted.length) return new Map()
  const jobs = await prisma.artJob.findMany({
    where: { id: { in: wanted } },
    select: { id: true, status: true, artImageId: true },
  })
  const kept = film.roomId ? await privateFilmFileIds(film.id, wanted) : null
  return new Map(
    jobs.map(({ id, status, artImageId }) => [
      id,
      { status, artImageId: kept ? (kept.get(id) ?? null) : artImageId },
    ]),
  )
}

function filmFile(
  film: FilmRow,
  id: number | null | undefined,
): Promise<ArtImageBytes | null> {
  return film.roomId ? readPrivateFilmFile(film.id, id) : readArtImageBytes(id)
}

/** A private film's jobs look like any other private forum's. */
function filmProject(film: Pick<FilmRow, 'roomId'>): string {
  return film.roomId ? 'rainbow-butterflies' : FIFTEEN_SECONDS_PROJECT
}

/** Queue one render of a film. */
async function askRender(
  film: FilmRow,
  doc: FilmDoc,
  part: string,
  body: Omit<
    Parameters<typeof enqueueArtForUser>[1],
    | 'isPublic'
    | 'isMature'
    | 'designer'
    | 'priority'
    | 'projectSlug'
    | 'requestKey'
  >,
): Promise<number> {
  const { jobId } = await enqueueArtForUser(
    film.userId,
    {
      ...body,
      isPublic: false,
      isMature: doc.board === 'mature',
      designer: film.directorName,
      priority: FILM_PRIORITY,
      projectSlug: filmProject(film),
      requestKey: `fifteen-seconds:${film.id}:${part}`,
    },
    film.roomId ? { [FORUM_FILM_TAG]: film.id } : {},
    {
      sealed: film.roomId !== null,
      ...(doc.board === 'mature' ? { refuses: forumAgeProblem } : {}),
    },
  )
  return jobId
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

/** Why the newest of these renders failed, for the owner's log. */
async function lastRenderError(ids: Array<number | null>): Promise<string> {
  const job = await prisma.artJob.findFirst({
    where: {
      id: { in: ids.filter((id) => id !== null) },
      error: { not: null },
    },
    orderBy: { id: 'desc' },
    select: { error: true },
  })
  return job?.error ?? ''
}

async function askStill(
  film: FilmRow,
  doc: FilmDoc,
  shot: FilmShot,
  index: number,
): Promise<FilmShot> {
  const { checkpoint, loras } = doc.look
  const tries = shot.stillTries + 1
  const jobId = await askRender(film, doc, `still-${index + 1}:${tries}`, {
    ...(checkpoint
      ? {
          engine: 'comfy',
          checkpoint,
          negativePrompt: [
            'text, letters, watermark, signature, logo, blurry, deformed, extra limbs',
            ...(doc.board === 'mature' ? [FORUM_ADULT_NEGATIVE] : []),
          ].join(', '),
        }
      : {
          engine: 'krea2',
          steps: MUSIC_VIDEO_KREA_STEPS,
          cfg: MUSIC_VIDEO_KREA_CFG,
        }),
    promptString: filmStillPrompt(doc, shot),
    ...FILM_STILL_SIZE,
    loras,
  })
  return { ...shot, stillJobId: jobId, stillTries: tries }
}

/** How the shot ends, painted over how it opens. */
async function askEnd(
  film: FilmRow,
  doc: FilmDoc,
  shot: FilmShot,
  index: number,
): Promise<FilmShot> {
  const tries = (shot.endTries ?? 0) + 1
  const jobId = await askRender(film, doc, `end-${index + 1}:${tries}`, {
    engine: 'kontext',
    promptString: filmEndPrompt(shot),
    sourceImageBase64: await filmPicture(film, shot.stillArtImageId),
    ...FILM_STILL_SIZE,
    steps: END_STEPS,
    guidance: END_GUIDANCE,
  })
  return { ...shot, endJobId: jobId, endTries: tries }
}

async function stepStills(film: FilmRow, doc: FilmDoc): Promise<void> {
  const jobs = await jobStates(film, doc)
  const shots: FilmShot[] = []
  let waiting = false
  for (const [index, shot] of doc.shots.entries()) {
    if (shot.dropped) {
      shots.push(shot)
      continue
    }
    if (shot.stillArtImageId) {
      if (!shot.ending || shot.endArtImageId || shot.endLost) {
        shots.push(shot)
        continue
      }
      const end = renderOutcome(shot.endJobId ?? null, shot.endTries ?? 0, jobs)
      if (end.kind === 'done') {
        shots.push({ ...shot, endArtImageId: end.artImageId })
      } else if (end.kind === 'lost') {
        shots.push({ ...shot, endLost: true })
      } else {
        waiting = true
        shots.push(
          end.kind === 'ask' ? await askEnd(film, doc, shot, index) : shot,
        )
      }
      continue
    }
    const outcome = renderOutcome(shot.stillJobId, shot.stillTries, jobs)
    if (outcome.kind === 'done') {
      // Its ending is asked for on the next pass.
      if (shot.ending && !shot.endLost) waiting = true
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
  if (
    shots.filter((shot) => !shot.dropped).length < Math.min(2, shots.length)
  ) {
    throw new Error(
      `Too few pictures could be made for a film. ${await lastRenderError(shots.map((shot) => shot.stillJobId))}`,
    )
  }
  await saveStep(film, next, { status: 'CLIPS' })
}

async function filmPicture(
  film: FilmRow,
  id: number | null | undefined,
): Promise<string> {
  const picture = await filmFile(film, id)
  if (!picture) throw new Error('A finished picture has no file.')
  return `data:image/${picture.fileType};base64,${picture.base64}`
}

async function askClip(
  film: FilmRow,
  doc: FilmDoc,
  shot: FilmShot,
  index: number,
  smooth: boolean,
): Promise<FilmShot> {
  const preset = getVideoPreset(CLIP_PRESET)!
  const kept = doc.shots.filter((entry) => !entry.dropped).length
  const tries = shot.clipTries + 1
  const jobId = await askRender(film, doc, `clip-${index + 1}:${tries}`, {
    engine: 'ltx',
    presetId: preset.id,
    promptString: filmClipPrompt(doc, shot),
    negativePrompt: doc.board === 'mature' ? FORUM_ADULT_NEGATIVE : '',
    firstImageBase64: await filmPicture(film, shot.stillArtImageId),
    ...(shot.endArtImageId
      ? { secondImageBase64: await filmPicture(film, shot.endArtImageId) }
      : {}),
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
  })
  return { ...shot, clipJobId: jobId, clipTries: tries }
}

async function stepMusic(
  film: FilmRow,
  doc: FilmDoc,
  wanted: boolean,
  jobs: Map<number, JobState>,
): Promise<{ music: FilmDoc['music']; waiting: boolean }> {
  const { music } = doc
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
  const jobId = await askRender(film, doc, `music:${tries}`, {
    engine: 'acestep',
    promptString: music.prompt,
    lyrics: '',
    durationSeconds: FILM_MUSIC_SECONDS,
  })
  return { music: { ...music, jobId, tries }, waiting: true }
}

async function stepClips(film: FilmRow, doc: FilmDoc): Promise<void> {
  const settings = await filmSettings(film.userId)
  const jobs = await jobStates(film, doc)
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
  const song = await stepMusic(film, doc, settings.music, jobs)
  const next = { ...doc, shots, music: song.music }
  if (waiting || song.waiting) {
    await saveStep(film, next)
    return
  }
  if (!shots.some((shot) => shot.clipArtImageId)) {
    throw new Error(
      `None of the clips could be made. ${await lastRenderError(doc.shots.map((shot) => shot.clipJobId))}`,
    )
  }
  if (next.cutTries >= FILM_MAX_CUTS) {
    throw new Error('The film could not be joined.')
  }
  const cutting = { ...next, cutTries: next.cutTries + 1 }
  if (await saveStep(film, cutting, { status: 'CUTTING' })) {
    void cutFilm({ ...film, status: 'CUTTING' }, cutting, settings)
  }
}

async function shotBytes(
  film: FilmRow,
  shot: FilmShot,
): Promise<FilmShotBytes> {
  if (shot.clipArtImageId) {
    const clip = await filmFile(film, shot.clipArtImageId)
    if (clip) {
      return {
        kind: 'clip',
        bytes: Buffer.from(clip.base64, 'base64'),
        extension: clip.fileType,
      }
    }
  }
  const still = await filmFile(film, shot.stillArtImageId)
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

async function finishPrivateFilm(
  film: FilmRow & { roomId: number },
  doc: FilmDoc,
  joined: JoinedFilm,
): Promise<void> {
  await storePrivateCut(film, [
    { part: 'UPRIGHT', bytes: joined.upright, fileType: 'mp4' },
    ...(joined.wide
      ? [{ part: 'WIDE' as const, bytes: joined.wide, fileType: 'mp4' }]
      : []),
    { part: 'POSTER', bytes: joined.poster, fileType: 'webp' },
  ])
  const done = await saveStep(film, doc, {
    status: 'DONE',
    finishedAt: new Date(),
    error: null,
  })
  // It was stopped or erased while it was being joined.
  await (done ? dropPrivateWork(film.id) : dropPrivateCut(film.id))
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
      shot.endArtImageId ?? null,
      shot.clipArtImageId,
    ])
    // A mature LoRA marks its renders mature whoever picked it. Such a film
    // is kept for its owner and never shown on the public shelf.
    const isMature =
      !film.roomId &&
      (await prisma.artImage.count({
        where: {
          id: { in: used.filter((id): id is number => id !== null) },
          isMature: true,
        },
      })) > 0
    const music = await filmFile(film, doc.music?.artImageId)
    const joined = await joinFilm({
      shots: await Promise.all(shots.map((shot) => shotBytes(film, shot))),
      music: music ? Buffer.from(music.base64, 'base64') : null,
      maxBytes: clampUploadToPacket(
        MAX_FILM_BYTES,
        await readDbMaxPacketBytes(),
      ),
      wide: settings.wide,
    })
    if (film.roomId) {
      await finishPrivateFilm({ ...film, roomId: film.roomId }, doc, joined)
      return
    }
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
