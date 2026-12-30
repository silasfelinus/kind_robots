import {
  createError,
  defineEventHandler,
  getMethod,
  getQuery,
  readBody,
  setResponseHeaders,
} from 'h3'
import { requireOwnSignIn } from '~/server/utils/forumRooms'
import { readAccountSave, writeAccountSave } from '~/server/utils/gameSaves'
import prisma from '~/server/utils/prisma'
import {
  canDiscoverClub,
  nextClubState,
  normalizeClubName,
} from '~/server/utils/rainbowClubRules'

const progress = 'rainbow-malaria-progress-v1'
const club = 'rainbow-secret-club-v1'
const invitation = {
  title: 'Super Secret Rainbow Club',
  pitch:
    'You’ve seen every way we tell the story. This club is for people curious enough to look at it from every angle. Will you join us?',
} as const
const stateView = (state: 'invited' | 'joined') => ({ state, ...invitation })

const denied = () =>
  createError({ statusCode: 404, message: 'That did not open anything.' })
const attempts = new Map<number, { end: number; count: number }>()
function allowGuess(user: number) {
  const now = Date.now()
  for (const [id, entry] of attempts) if (entry.end <= now) attempts.delete(id)
  const entry = attempts.get(user)
  if (entry) return ++entry.count <= 6
  if (attempts.size >= 2048) return false
  attempts.set(user, { end: now + 60_000, count: 1 })
  return true
}

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
  })
  const { user } = await requireOwnSignIn(event)
  if (user.isGuest || user.id === 10) throw denied()
  const read = (key: string) =>
    readAccountSave(prisma.arcadeCabinetSave, user.id, key)
  const method = getMethod(event)
  if (method === 'GET' && getQuery(event).badge === '1') {
    return {
      success: true,
      data: { member: (await read(club))?.payload === 'joined' },
    }
  }
  const recorded: unknown = JSON.parse((await read(progress))?.payload ?? '[]')
  if (!canDiscoverClub(recorded)) throw denied()
  const answer = normalizeClubName(process.env.KR_RAINBOW_CLUB_ANSWER || '')
  const clue = (process.env.KR_RAINBOW_CLUB_CLUE || '').trim()
  const readClub = await read(club)
  if (!answer || !clue || answer.length > 100 || clue.length > 300)
    throw denied()
  if (method === 'GET') {
    const state = readClub?.payload
    return {
      success: true,
      data:
        state === 'joined' || state === 'invited'
          ? stateView(state)
          : { state: 'clue', clue },
    }
  }
  if (method !== 'POST') throw denied()
  const body = await readBody<{ name?: unknown; join?: unknown } | null>(event)
  if (!body || typeof body !== 'object' || Object.keys(body).length !== 1)
    throw denied()
  const join = body.join === true
  if (
    !join &&
    (typeof body.name !== 'string' ||
      body.name.length > 100 ||
      !allowGuess(user.id) ||
      normalizeClubName(body.name) !== answer)
  )
    throw denied()
  for (let i = 0; i < 4; i++) {
    const current = i === 0 ? readClub : await read(club)
    const state = nextClubState(
      current?.payload,
      join ? 'join' : 'guess',
      !join,
    )
    if (!state) throw denied()
    if (state === current?.payload)
      return { success: true, data: stateView(state) }
    const written = await writeAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      club,
      state,
      current?.revision ?? null,
    )
    if (written.ok) return { success: true, data: stateView(state) }
  }
  throw denied()
})
