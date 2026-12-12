import { timingSafeEqual } from 'node:crypto'
import { createError, getHeader, type H3Event } from 'h3'
import prisma from './prisma'
import {
  isPitchIdeaStatus,
  normalizePitchMatchKind,
  normalizePitchSlug,
  PITCH_IDEA_SCREEN_MESSAGES,
  screenPitchIdea,
  type PitchIdeaStatus,
  type PitchMatchKind,
} from '~/utils/missionPitchIdeaContract'

// Suggestions arrive through the Rainbow Butterflies server, so every visitor
// shares one caller address here. Rainbow limits each visitor; this is only a
// process-wide backstop against a flood.
const IDEA_WINDOW_MS = 60_000
const IDEA_WINDOW_MAX = 120
const UNLOCK_CACHE_MS = 30_000

let ideaWindow = { count: 0, resetAt: 0 }
let unlockCache: { at: number; data: MissionPitchUnlockRow[] } | null = null

export type MissionPitchUnlockRow = {
  slug: string
  unlockedOn: string
  suggestionCount: number
}

export type MissionPitchIdeaInput = {
  text: string
  flagged: boolean
  matchedKind: PitchMatchKind
  matchedSlug: string | null
}

export type MissionPitchIdeaResult = {
  stored: boolean
  unlocked: boolean
  firstFind: boolean
}

export function assertPitchIdeaRateLimit(event: H3Event): void {
  const now = Date.now()
  if (ideaWindow.resetAt <= now)
    ideaWindow = { count: 0, resetAt: now + IDEA_WINDOW_MS }
  if (ideaWindow.count >= IDEA_WINDOW_MAX) {
    event.node.res.setHeader(
      'Retry-After',
      String(Math.max(1, Math.ceil((ideaWindow.resetAt - now) / 1000))),
    )
    throw createError({
      statusCode: 429,
      message:
        'Lots of ideas arriving right now. Please try again in a minute.',
    })
  }
  ideaWindow.count += 1
}

// Optional shared key between the Rainbow server and Kind Robots. When
// RAINBOW_VAULT_KEY is set here, only callers that send the same key in
// x-rainbow-vault-key can unlock a secret style; a suggestion without it is
// still stored, just never as a find. Unset keeps unlocks open.
export function hasVaultKey(event: H3Event): boolean {
  const expected = process.env.RAINBOW_VAULT_KEY?.trim()
  if (!expected) return true
  const given = getHeader(event, 'x-rainbow-vault-key')?.trim() ?? ''
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function parsePitchIdeaBody(body: unknown): MissionPitchIdeaInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({
      statusCode: 400,
      message: 'Send the idea as a JSON object.',
    })
  }
  const row = body as Record<string, unknown>
  const allowed = new Set(['text', 'matchedKind', 'matchedSlug'])
  const unknownField = Object.keys(row).find((key) => !allowed.has(key))
  if (unknownField) {
    throw createError({
      statusCode: 400,
      message: `Unsupported field: ${unknownField}.`,
    })
  }

  const screen = screenPitchIdea(row.text)
  if (!screen.ok) {
    throw createError({
      statusCode: 400,
      message: PITCH_IDEA_SCREEN_MESSAGES[screen.reason],
    })
  }

  const matchedSlug = normalizePitchSlug(row.matchedSlug)
  const matchedKind = matchedSlug
    ? normalizePitchMatchKind(row.matchedKind)
    : 'none'
  return {
    text: screen.text,
    flagged: screen.flagged,
    matchedKind,
    matchedSlug: matchedKind === 'none' ? null : matchedSlug,
  }
}

export async function recordPitchIdea(
  input: MissionPitchIdeaInput,
  canUnlock: boolean,
): Promise<MissionPitchIdeaResult> {
  const unlocking =
    canUnlock &&
    !input.flagged &&
    input.matchedKind === 'secret' &&
    Boolean(input.matchedSlug)

  await prisma.missionPitchIdea.create({
    data: {
      text: input.text,
      status: input.flagged ? 'flagged' : 'new',
      matchedKind: input.matchedKind,
      matchedSlug: input.matchedSlug,
    },
  })

  if (!unlocking || !input.matchedSlug) {
    return { stored: true, unlocked: false, firstFind: false }
  }

  const existing = await prisma.missionPitchUnlock.findUnique({
    where: { slug: input.matchedSlug },
  })
  if (existing) {
    await prisma.missionPitchUnlock.update({
      where: { slug: input.matchedSlug },
      data: { suggestionCount: { increment: 1 } },
    })
    return { stored: true, unlocked: true, firstFind: false }
  }

  try {
    await prisma.missionPitchUnlock.create({
      data: { slug: input.matchedSlug },
    })
    unlockCache = null
    return { stored: true, unlocked: true, firstFind: true }
  } catch {
    // Two visitors found it in the same moment; the other one was first.
    return { stored: true, unlocked: true, firstFind: false }
  }
}

export async function listPitchUnlocks(): Promise<MissionPitchUnlockRow[]> {
  const now = Date.now()
  if (unlockCache && now - unlockCache.at < UNLOCK_CACHE_MS)
    return unlockCache.data

  const rows = await prisma.missionPitchUnlock.findMany({
    orderBy: { unlockedAt: 'asc' },
  })
  const data = rows.map((row) => ({
    slug: row.slug,
    // A day is enough to say when it was found.
    unlockedOn: row.unlockedAt.toISOString().slice(0, 10),
    suggestionCount: row.suggestionCount,
  }))
  unlockCache = { at: now, data }
  return data
}

export async function listPitchIdeas(options: {
  status?: unknown
  limit?: unknown
}) {
  const status: PitchIdeaStatus | undefined = isPitchIdeaStatus(options.status)
    ? options.status
    : undefined
  const limit = Math.min(200, Math.max(1, Number(options.limit) || 50))
  return prisma.missionPitchIdea.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}

export async function setPitchIdeaStatus(id: number, status: unknown) {
  if (!isPitchIdeaStatus(status)) {
    throw createError({ statusCode: 400, message: 'Unknown idea status.' })
  }
  return prisma.missionPitchIdea.update({ where: { id }, data: { status } })
}
