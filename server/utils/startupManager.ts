// /server/utils/startupManager.ts
import { parse as parseYaml } from 'yaml'
import prisma from './prisma'
import { errorHandler } from './error'
import { conductorGet, conductorList } from './conductor-github'
import { GAME_EXPERIENCES } from '../../utils/gameExperience/registry'
import {
  DEFAULT_DECK_KEY,
  artImageFileUrl,
  conductorProjectForGame,
  loopLedgerPrefix,
  loopIsPlayable,
  loopPlaybackSources,
  type LoadingMessageView,
  type ScreenFxSettingView,
  type StartupBootLoop,
  type StartupLoopRequestView,
  type StartupLoopView,
} from '../../utils/startupManager'

const BOOT_CACHE_MS = 30_000
const VIDEO_ENGINES = new Set(['wan', 'ltx'])
const CLIP_KEY = /^(.+)-(a-to-b|b-to-a)$/

export interface StartupBootConfig {
  loopsByGame: Map<string, StartupBootLoop[]>
  decks: Map<string, string[]>
  disabledEffects: string[]
}

let bootCache: { at: number; config: StartupBootConfig } | null = null
let bootLoading: Promise<StartupBootConfig> | null = null

const EMPTY_BOOT_CONFIG: StartupBootConfig = {
  loopsByGame: new Map(),
  decks: new Map(),
  disabledEffects: [],
}

export function invalidateStartupBootConfig(): void {
  bootCache = null
}

export const GAME_KEYS: ReadonlySet<string> = new Set(
  GAME_EXPERIENCES.map((game) => game.key),
)

export function isDeckKey(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (value === DEFAULT_DECK_KEY || GAME_KEYS.has(value))
  )
}

async function loadBootConfig(): Promise<StartupBootConfig> {
  const [loops, messages, effects] = await Promise.all([
    prisma.startupLoop.findMany({
      where: { status: 'APPROVED' },
      select: {
        gameKey: true,
        src: true,
        clipAbImageId: true,
        clipBaImageId: true,
        posterImageId: true,
        durationMs: true,
      },
      orderBy: { id: 'asc' },
    }),
    prisma.loadingMessage.findMany({
      select: { gameKey: true, text: true, enabled: true },
      orderBy: [{ gameKey: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
    }),
    prisma.screenFxSetting.findMany({
      where: { startupEnabled: false },
      select: { effectId: true },
    }),
  ])

  const loopsByGame = new Map<string, StartupBootLoop[]>()
  for (const loop of loops) {
    if (!loopIsPlayable(loop)) continue
    const pool = loopsByGame.get(loop.gameKey) ?? []
    pool.push({
      sources: loopPlaybackSources(loop),
      durationMs: loop.durationMs,
      poster: artImageFileUrl(loop.posterImageId),
    })
    loopsByGame.set(loop.gameKey, pool)
  }

  const decks = new Map<string, string[]>()
  for (const message of messages) {
    const deck = decks.get(message.gameKey) ?? []
    if (message.enabled) deck.push(message.text)
    decks.set(message.gameKey, deck)
  }

  return {
    loopsByGame,
    decks,
    disabledEffects: effects.map((effect) => effect.effectId),
  }
}

/*
 * Read on every server render, so it is cached and can never fail the page:
 * with the database unreachable the boot screen falls back to the code decks
 * and the default launch animation, exactly as before this table existed.
 */
export async function readStartupBootConfig(): Promise<StartupBootConfig> {
  if (bootCache && Date.now() - bootCache.at < BOOT_CACHE_MS) {
    return bootCache.config
  }
  if (bootLoading) return bootLoading

  bootLoading = loadBootConfig()
    .then((config) => {
      bootCache = { at: Date.now(), config }
      return config
    })
    .catch(() => bootCache?.config ?? EMPTY_BOOT_CONFIG)
    .finally(() => {
      bootLoading = null
    })

  return bootLoading
}

type LoopRow = Awaited<ReturnType<typeof prisma.startupLoop.findFirstOrThrow>>

export function loopView(loop: LoopRow): StartupLoopView {
  return {
    id: loop.id,
    gameKey: loop.gameKey,
    sceneKey: loop.sceneKey,
    title: loop.title,
    status: loop.status,
    clipAbImageId: loop.clipAbImageId,
    clipBaImageId: loop.clipBaImageId,
    posterImageId: loop.posterImageId,
    clipAbJobId: loop.clipAbJobId,
    clipBaJobId: loop.clipBaJobId,
    src: loop.src,
    durationMs: loop.durationMs,
    comment: loop.comment,
    sourceNote: loop.sourceNote,
    sourceLedger: loop.sourceLedger,
    reviewedAt: loop.reviewedAt?.toISOString() ?? null,
    updatedAt: loop.updatedAt.toISOString(),
  }
}

export async function readStartupManagerSnapshot() {
  const [loops, requests, messages, screenFx] = await Promise.all([
    prisma.startupLoop.findMany({
      orderBy: [{ gameKey: 'asc' }, { id: 'asc' }],
    }),
    prisma.startupLoopRequest.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
    }),
    prisma.loadingMessage.findMany({
      orderBy: [{ gameKey: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
    }),
    prisma.screenFxSetting.findMany({ orderBy: { effectId: 'asc' } }),
  ])

  return {
    loops: loops.map(loopView),
    requests: requests.map((request): StartupLoopRequestView => ({
      id: request.id,
      gameKey: request.gameKey,
      note: request.note,
      status: request.status,
      createdAt: request.createdAt.toISOString(),
    })),
    messages: messages.map((message): LoadingMessageView => ({
      id: message.id,
      gameKey: message.gameKey,
      text: message.text,
      enabled: message.enabled,
      sortOrder: message.sortOrder,
    })),
    screenFx: screenFx.map((setting): ScreenFxSettingView => ({
      effectId: setting.effectId,
      startupEnabled: setting.startupEnabled,
      comment: setting.comment,
      updatedAt: setting.updatedAt.toISOString(),
    })),
  }
}

type LedgerLane = { key?: unknown; engine?: unknown }
type LedgerSubject = {
  key?: unknown
  lane?: unknown
  title?: unknown
  notes?: unknown
  duration?: unknown
  source_image_id?: unknown
  jobs?: Record<string, unknown>
  art?: Record<string, { status?: unknown; art_image_id?: unknown }>
}

interface LedgerClip {
  sceneKey: string
  direction: 'a-to-b' | 'b-to-a'
  title: string
  note: string | null
  durationMs: number
  jobId: number | null
  imageId: number | null
  sourceImageId: number | null
  ledger: string
}

function positiveInt(value: unknown): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function sceneTitle(title: unknown, sceneKey: string): string {
  const text = typeof title === 'string' ? title : ''
  const named = text.includes(':') ? text.split(':').slice(1).join(':') : text
  return (named.trim() || sceneKey).slice(0, 200)
}

export function clipsFromLedger(source: string, ledger: string): LedgerClip[] {
  const document = parseYaml(source) as {
    lanes?: LedgerLane[]
    subjects?: LedgerSubject[]
  } | null
  if (!document || !Array.isArray(document.subjects)) return []

  const videoLanes = new Set(
    (Array.isArray(document.lanes) ? document.lanes : [])
      .filter(
        (lane) =>
          typeof lane.key === 'string' &&
          typeof lane.engine === 'string' &&
          VIDEO_ENGINES.has(lane.engine),
      )
      .map((lane) => String(lane.key)),
  )

  const clips: LedgerClip[] = []
  for (const subject of document.subjects) {
    const lane = typeof subject.lane === 'string' ? subject.lane : ''
    const key = typeof subject.key === 'string' ? subject.key : ''
    const match = CLIP_KEY.exec(key)
    if (!videoLanes.has(lane) || !match) continue
    const art = subject.art?.[lane]
    const done = art?.status === 'DONE'
    const seconds = Number(subject.duration)
    clips.push({
      sceneKey: match[1]!.slice(0, 160),
      direction: match[2] as LedgerClip['direction'],
      title: sceneTitle(subject.title, match[1]!),
      note: typeof subject.notes === 'string' ? subject.notes : null,
      durationMs:
        Number.isFinite(seconds) && seconds > 0 && seconds <= 30
          ? Math.round(seconds * 1000)
          : 2000,
      jobId: positiveInt(subject.jobs?.[lane]),
      imageId: done ? positiveInt(art?.art_image_id) : null,
      sourceImageId: positiveInt(subject.source_image_id),
      ledger,
    })
  }
  return clips
}

async function ledgerPathsForGame(gameKey: string): Promise<string[]> {
  const directory = `projects/${conductorProjectForGame(gameKey)}/art`
  const ledgerFile = new RegExp(
    `^${loopLedgerPrefix(gameKey)}-[0-9]+[A-Z]?\\.yaml$`,
    'i',
  )
  const entries = await conductorList(directory).catch(() => null)
  return (entries ?? [])
    .filter((entry) => entry.type === 'file' && ledgerFile.test(entry.name))
    .map((entry) => `${directory}/${entry.name}`)
    .sort()
}

export interface StartupLoopSyncResult {
  games: number
  ledgers: number
  created: number
  updated: number
  rendering: number
  errors: string[]
}

/*
 * Conductor's LOADING-LOOPS ledgers are the record of what was rendered: each
 * scene is a pair of image-to-video clips keyed <scene>-a-to-b / <scene>-b-to-a.
 * Sync copies their ArtImage ids here so they can be reviewed. It never touches
 * a loop's status or comment, and it never queues or cancels a render.
 */
export async function syncStartupLoopsFromConductor(): Promise<StartupLoopSyncResult> {
  const result: StartupLoopSyncResult = {
    games: 0,
    ledgers: 0,
    created: 0,
    updated: 0,
    rendering: 0,
    errors: [],
  }

  for (const game of GAME_EXPERIENCES) {
    const paths = await ledgerPathsForGame(game.key)
    if (!paths.length) continue
    result.games += 1

    const scenes = new Map<
      string,
      { ab?: LedgerClip; ba?: LedgerClip; title: string }
    >()
    for (const path of paths) {
      try {
        const file = await conductorGet(path)
        if (!file) continue
        result.ledgers += 1
        for (const clip of clipsFromLedger(file.content, path)) {
          const scene = scenes.get(clip.sceneKey) ?? { title: clip.title }
          if (clip.direction === 'a-to-b') scene.ab = clip
          else scene.ba = clip
          scenes.set(clip.sceneKey, scene)
        }
      } catch (error) {
        result.errors.push(
          `${path}: ${error instanceof Error ? error.message : 'unreadable'}`,
        )
      }
    }

    for (const [sceneKey, scene] of scenes) {
      const data = {
        title: scene.title,
        clipAbImageId: scene.ab?.imageId ?? null,
        clipBaImageId: scene.ba?.imageId ?? null,
        posterImageId: scene.ab?.sourceImageId ?? null,
        clipAbJobId: scene.ab?.jobId ?? null,
        clipBaJobId: scene.ba?.jobId ?? null,
        durationMs: scene.ab?.durationMs ?? scene.ba?.durationMs ?? 2000,
        sourceNote: scene.ab?.note ?? scene.ba?.note ?? null,
        sourceLedger: scene.ab?.ledger ?? scene.ba?.ledger ?? null,
      }
      if (!data.clipAbImageId || !data.clipBaImageId) result.rendering += 1

      const existing = await prisma.startupLoop.findUnique({
        where: { gameKey_sceneKey: { gameKey: game.key, sceneKey } },
        select: { id: true },
      })
      if (existing) {
        const synced = await prisma.startupLoop.update({
          where: { id: existing.id },
          data,
        })
        if (synced.status === 'APPROVED') await publishLoopArt(synced)
        result.updated += 1
      } else {
        await prisma.startupLoop.create({
          data: { ...data, gameKey: game.key, sceneKey },
        })
        result.created += 1
      }
    }
  }

  invalidateStartupBootConfig()
  return result
}

/*
 * Clips render private. A loop on the public boot screen must be viewable by
 * anyone, so approving one publishes its two clips and its poster still.
 */
export async function publishLoopArt(loop: {
  clipAbImageId: number | null
  clipBaImageId: number | null
  posterImageId: number | null
}): Promise<void> {
  const ids = [
    loop.clipAbImageId,
    loop.clipBaImageId,
    loop.posterImageId,
  ].filter((id): id is number => typeof id === 'number' && id > 0)
  if (!ids.length) return
  await prisma.artImage.updateMany({
    where: { id: { in: ids } },
    data: { isPublic: true },
  })
}

export function startupFailure(
  event: { node: { res: { statusCode: number } } },
  error: unknown,
  fallback: string,
) {
  const handled = errorHandler(error)
  const statusCode = handled.statusCode || 500
  event.node.res.statusCode = statusCode
  return {
    success: false as const,
    statusCode,
    message: handled.message || fallback,
  }
}
