import { createError } from 'h3'
import { conductorGithubToken } from './conductor-github'
import { ensureProjectLabel, kindRobotsGithub } from './kindRobotsIssues'
import prisma from './prisma'
import {
  SOUNDS,
  WORKSHOP_ID,
  parseSettings,
  settingsOf,
  type SavedRequest,
  type SavedVerdict,
  type Settings,
  type Verdict,
  type VerdictInput,
  type WorkshopSound,
  type WorkshopState,
} from '~/utils/squishWorkshop/workshop'

const VERDICT_SELECT = {
  soundId: true,
  soundVersion: true,
  soundName: true,
  verdict: true,
  comment: true,
  settings: true,
  createdAt: true,
} as const
const REQUEST_SELECT = {
  id: true,
  text: true,
  issue: true,
  createdAt: true,
} as const
type VerdictRow = {
  soundId: string
  soundVersion: number
  soundName: string
  verdict: string
  comment: string | null
  settings: string
  createdAt: Date
}
type RequestRow = {
  id: number
  text: string
  issue: number | null
  createdAt: Date
}

function readSettings(sound: WorkshopSound, text: string): Settings {
  try {
    return parseSettings(JSON.parse(text))
  } catch {
    return settingsOf(sound)
  }
}
function readVerdict(row: VerdictRow): SavedVerdict | null {
  const sound = SOUNDS.find((s) => s.id === row.soundId)
  if (!sound) return null
  return {
    soundId: row.soundId,
    soundVersion: row.soundVersion,
    soundName: row.soundName,
    verdict: row.verdict as Verdict,
    comment: row.comment,
    settings: readSettings(sound, row.settings),
    at: row.createdAt.toISOString(),
  }
}
const readRequest = (row: RequestRow): SavedRequest => ({
  id: row.id,
  text: row.text,
  issue: row.issue,
  at: row.createdAt.toISOString(),
})

/** One account's newest word on every sound, and everything it asked for. */
export async function loadWorkshop(userId: number): Promise<WorkshopState> {
  const where = { userId, workshop: WORKSHOP_ID }
  const newest = await prisma.soundWorkshopVerdict.groupBy({
    by: ['soundId'],
    where,
    _max: { id: true },
  })
  const ids = newest.flatMap((group) =>
    group._max.id === null ? [] : [group._max.id],
  )
  const [verdicts, requests] = await Promise.all([
    ids.length
      ? prisma.soundWorkshopVerdict.findMany({
          where: { id: { in: ids } },
          orderBy: { id: 'asc' },
          select: VERDICT_SELECT,
        })
      : [],
    prisma.soundWorkshopRequest.findMany({
      where,
      orderBy: { id: 'desc' },
      take: 100,
      select: REQUEST_SELECT,
    }),
  ])
  return {
    verdicts: verdicts.flatMap((row) => readVerdict(row) ?? []),
    requests: requests.map(readRequest),
  }
}

export async function saveVerdict(
  userId: number,
  input: VerdictInput,
): Promise<SavedVerdict> {
  const sound = SOUNDS.find((s) => s.id === input.soundId)
  if (!sound) throw createError({ statusCode: 400, message: 'No such sound.' })
  const row = await prisma.soundWorkshopVerdict.create({
    data: {
      userId,
      workshop: WORKSHOP_ID,
      soundId: sound.id,
      soundVersion: sound.version,
      soundName: sound.name,
      verdict: input.verdict,
      comment: input.comment,
      settings: JSON.stringify(input.settings),
    },
    select: VERDICT_SELECT,
  })
  const saved = readVerdict(row)
  if (!saved) throw createError({ statusCode: 500, message: 'Not saved.' })
  return saved
}

export async function saveRequest(
  userId: number,
  text: string,
): Promise<SavedRequest> {
  return readRequest(
    await prisma.soundWorkshopRequest.create({
      data: { userId, workshop: WORKSHOP_ID, text },
      select: REQUEST_SELECT,
    }),
  )
}

export async function findRequest(
  userId: number,
  id: number,
): Promise<SavedRequest | null> {
  const row = await prisma.soundWorkshopRequest.findFirst({
    where: { id, userId, workshop: WORKSHOP_ID },
    select: REQUEST_SELECT,
  })
  return row ? readRequest(row) : null
}

export async function noteIssue(
  userId: number,
  id: number,
  issue: number,
): Promise<void> {
  await prisma.soundWorkshopRequest.updateMany({
    where: { id, userId, workshop: WORKSHOP_ID, issue: null },
    data: { issue },
  })
}

/** Tells the agents, the way the owner's other feedback reaches them. */
export async function openWorkshopIssue(issue: {
  title: string
  body: string
}): Promise<{ number: number; url: string }> {
  const token = conductorGithubToken()
  if (!token)
    throw createError({
      statusCode: 503,
      message: 'GitHub write access is not configured on this server.',
    })
  const labels = await ensureProjectLabel(token, WORKSHOP_ID)
  const response = await kindRobotsGithub('/issues', token, 'POST', {
    ...issue,
    labels,
  })
  if (!response.ok)
    throw createError({
      statusCode: 502,
      message: 'GitHub issue creation failed (' + response.status + ').',
    })
  const made = (await response.json()) as { number: number; html_url: string }
  return { number: made.number, url: made.html_url }
}
