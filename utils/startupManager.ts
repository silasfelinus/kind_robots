export type StartupLoopStatus = 'PENDING' | 'APPROVED' | 'RETIRED'

export const STARTUP_LOOP_STATUSES: readonly StartupLoopStatus[] = [
  'PENDING',
  'APPROVED',
  'RETIRED',
]

export interface StartupLoopView {
  id: number
  gameKey: string
  sceneKey: string
  title: string
  status: StartupLoopStatus
  clipAbImageId: number | null
  clipBaImageId: number | null
  posterImageId: number | null
  clipAbJobId: number | null
  clipBaJobId: number | null
  src: string | null
  durationMs: number
  comment: string | null
  sourceNote: string | null
  sourceLedger: string | null
  reviewedAt: string | null
  updatedAt: string
}

export interface StartupLoopRequestView {
  id: number
  gameKey: string
  note: string
  status: string
  createdAt: string
}

export interface LoadingMessageView {
  id: number
  gameKey: string
  text: string
  enabled: boolean
  sortOrder: number
}

export interface ScreenFxSettingView {
  effectId: string
  startupEnabled: boolean
  comment: string | null
  updatedAt: string
}

export interface StartupManagerSnapshot {
  loops: StartupLoopView[]
  requests: StartupLoopRequestView[]
  messages: LoadingMessageView[]
  screenFx: ScreenFxSettingView[]
}

export interface StartupBootLoop {
  sources: string[]
  durationMs: number
  poster: string | null
}

export interface StartupBootDeck {
  gameKey: string
  messages: string[] | null
  disabledEffects: string[]
  returnSrc: string | null
  durationMs: number
}

export const DEFAULT_DECK_KEY = ''
export const STARTUP_BOOT_DECK_ID = 'kr-startup-deck'
export const LOADING_MESSAGE_MAX = 512
export const LOOP_COMMENT_MAX = 4000
export const LOOP_REQUEST_MAX = 2000
export const LOOP_REQUEST_ANY =
  "Your choice: pick a scene from the game's own characters, places and jokes that none of its loops show yet."
export const LOOP_PITCH_COUNT = 3

export interface StartupLoopPitch {
  title: string
  frameA: string
  frameB: string
  motion: string
}

const PITCH_LIMITS: Readonly<Record<keyof StartupLoopPitch, number>> = {
  title: 80,
  frameA: 500,
  frameB: 500,
  motion: 400,
}

export function cleanLoopPitches(value: unknown): StartupLoopPitch[] {
  const list = (value as { pitches?: unknown } | null)?.pitches
  if (!Array.isArray(list)) return []
  return list
    .map((entry) => {
      const source = (entry ?? {}) as Record<string, unknown>
      const field = (key: keyof StartupLoopPitch) =>
        typeof source[key] === 'string'
          ? source[key].replace(/\s+/g, ' ').trim().slice(0, PITCH_LIMITS[key])
          : ''
      return {
        title: field('title'),
        frameA: field('frameA'),
        frameB: field('frameB'),
        motion: field('motion'),
      }
    })
    .filter((pitch) => pitch.title && pitch.frameA && pitch.frameB)
    .slice(0, LOOP_PITCH_COUNT)
}

export function loopPitchNote(pitch: StartupLoopPitch): string {
  return [
    pitch.title,
    `Frame A: ${pitch.frameA}`,
    `Frame B: ${pitch.frameB}`,
    pitch.motion ? `Between them: ${pitch.motion}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export const ART_IMAGE_FILE_PATTERN = /^\/api\/art\/images\/\d+\/file$/

export function artImageFileUrl(id: number | null | undefined): string | null {
  return id && Number.isInteger(id) && id > 0
    ? `/api/art/images/${id}/file`
    : null
}

export function loopPlaybackSources(loop: {
  src: string | null
  clipAbImageId: number | null
  clipBaImageId: number | null
}): string[] {
  if (loop.src) return [loop.src]
  return [
    artImageFileUrl(loop.clipAbImageId),
    artImageFileUrl(loop.clipBaImageId),
  ].filter((entry): entry is string => Boolean(entry))
}

export function loopIsPlayable(loop: {
  src: string | null
  clipAbImageId: number | null
}): boolean {
  return Boolean(loop.src || loop.clipAbImageId)
}

export function isStartupLoopStatus(
  value: unknown,
): value is StartupLoopStatus {
  return STARTUP_LOOP_STATUSES.includes(value as StartupLoopStatus)
}

export function isSafeStartupSource(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const source = value.trim()
  if (!source || source.length > 764 || source.includes('..')) return false
  if (ART_IMAGE_FILE_PATTERN.test(source)) return true
  return /^\/images\/[a-z0-9][a-z0-9/_.-]*\.(webp|gif|png)$/i.test(source)
}

/*
 * Conductor names a few game projects differently from the game registry.
 * Every other Play game uses the same slug in both places.
 */
export const CONDUCTOR_LOOP_PROJECTS: Readonly<Record<string, string>> = {
  arcade: 'kr-arcade',
  'sliding-tile-gallery': 'kind-sliding-tile-gallery',
  'zuzu-ghost-trail': 'kr-arcade',
  aquarium: 'cthulhuquarium',
  monstrique: 'monstress-convention',
  ecotone: 'weird-humboldt',
}

export function conductorProjectForGame(gameKey: string): string {
  return CONDUCTOR_LOOP_PROJECTS[gameKey] ?? gameKey
}

/*
 * The arcade hall shares its Conductor project with Ghost Trail, whose loops
 * already use the plain ledger name, so the hall keeps its own.
 */
export function loopLedgerPrefix(gameKey: string): string {
  return gameKey === 'arcade' ? 'ARCADE-LOADING-LOOPS' : 'LOADING-LOOPS'
}

let bootDeck: StartupBootDeck | null | undefined

export function readStartupBootDeck(): StartupBootDeck | null {
  if (bootDeck !== undefined) return bootDeck
  bootDeck = null
  if (typeof document === 'undefined') return bootDeck
  const raw = document.getElementById(STARTUP_BOOT_DECK_ID)?.textContent
  if (!raw) return bootDeck
  try {
    const parsed = JSON.parse(raw) as Partial<StartupBootDeck>
    bootDeck = {
      gameKey: typeof parsed.gameKey === 'string' ? parsed.gameKey : '',
      messages: Array.isArray(parsed.messages)
        ? parsed.messages.filter(
            (message): message is string => typeof message === 'string',
          )
        : null,
      disabledEffects: Array.isArray(parsed.disabledEffects)
        ? parsed.disabledEffects.filter(
            (effect): effect is string => typeof effect === 'string',
          )
        : [],
      returnSrc: isSafeStartupSource(parsed.returnSrc)
        ? parsed.returnSrc
        : null,
      durationMs:
        typeof parsed.durationMs === 'number' && parsed.durationMs >= 500
          ? Math.min(parsed.durationMs, 30_000)
          : 2000,
    }
  } catch {
    bootDeck = null
  }
  return bootDeck
}
