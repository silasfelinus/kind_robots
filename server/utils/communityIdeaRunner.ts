import type prismaClient from './prisma'
import type { ForumRoomInfo } from './forumRooms'
import { filmTextProblem, type FilmIdea } from '~/utils/fifteenSeconds'

export type CommunityIdeaTransaction = Parameters<
  Parameters<typeof prismaClient.$transaction>[0]
>[0]

const collective = 'the-collective'
const films = 'fifteen-seconds'

type Board = Pick<ForumRoomInfo, 'slug' | 'isPrivate' | 'isMature'>
type Idea = { id: number; revision: number; title: string; body: string }
export function communityBoard(room: Board, official = false) {
  if (room.isPrivate || room.isMature) return false
  return room.slug === films || (!official && room.slug === collective)
}

export function communityIdeaQuote(idea: Pick<Idea, 'title' | 'body'>) {
  const clean = (s: string, max: number) =>
    s
      .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max)
  const title = clean(idea.title, 96)
  const body = clean(idea.body, 245)
  return { title, body }
}

type Appointment = {
  id: number
  botId: number
  room: string
  everyMinutes: number
  slotAt: Date
  nextAt: Date
}

export function communityIdeaRunner(
  prisma: Pick<typeof prismaClient, 'forumCommunityIdea' | '$transaction'>,
  env: NodeJS.ProcessEnv = process.env,
) {
  const enabled = () => env.KR_RAINBOW_COMMUNITY_IDEAS_ENABLED === 'true'
  const briefs = () =>
    env.KR_RAINBOW_COMMUNITY_DIRECTOR_BRIEFS_ENABLED === 'true'
  async function ordinaryCommunityInspiration(room: Board) {
    if (!enabled() || !communityBoard(room)) return null
    try {
      const rows = await prisma.forumCommunityIdea.findMany({
        where: { board: room.slug, published: true, official: false },
        orderBy: [{ votes: { _count: 'desc' } }, { id: 'asc' }],
        select: { title: true, body: true },
        take: 12,
      })
      const picks = new Map<string, ReturnType<typeof communityIdeaQuote>>()
      for (const row of rows) {
        const q = communityIdeaQuote(row)
        if (!q.body || filmTextProblem(q.title + ' ' + q.body)) continue
        const key = JSON.stringify(q)
        picks.set(key, q)
        if (picks.size === 2) break
      }
      return picks.size ? JSON.stringify([...picks.values()]) : null
    } catch {
      // Optional public inspiration must not break the original scheduled work.
      console.warn('[forum-bots] community inspiration unavailable')
      return null
    }
  }

  async function nextOfficialFilmIdea(room: Board, hasEligibleOffer: boolean) {
    if (
      !hasEligibleOffer ||
      !enabled() ||
      !briefs() ||
      !communityBoard(room, true)
    )
      return null
    const rows = await prisma.forumCommunityIdea.findMany({
      where: {
        board: films,
        published: true,
        official: true,
        directorReceipt: null,
      },
      orderBy: { id: 'asc' },
      select: { id: true, revision: true, title: true, body: true },
      take: 24,
    })
    return (
      rows.find((row) => {
        const q = communityIdeaQuote(row)
        return q.body && !filmTextProblem(q.title + ' ' + q.body)
      }) ?? null
    )
  }

  async function bookOfficialFilm(
    room: Board,
    candidate: Idea,
    slot: Appointment,
    stage: (
      tx: CommunityIdeaTransaction,
      runId: number,
      idea: FilmIdea,
      community: { quote: string; official: true },
    ) => Promise<{ id: number; scriptJobId: number }>,
  ): Promise<'started' | 'lost-slot' | 'no-idea'> {
    if (!enabled() || !briefs() || !communityBoard(room, true)) return 'no-idea'
    return prisma.$transaction(
      async (tx) => {
        // Same row lock moderation uses. The read occurs before spending the slot;
        // taking the idea, run, film, and first screenplay is all-or-nothing.
        const [row] = await tx.$queryRaw<Idea[]>`
      SELECT id, revision, title, body FROM ForumCommunityIdea
      WHERE id = ${candidate.id} AND revision = ${candidate.revision}
        AND board = ${films} AND published = TRUE AND official = TRUE
      FOR UPDATE
    `
        if (
          !row ||
          (await tx.forumCommunityIdeaReceipt.findUnique({
            where: { ideaId: row.id },
          }))
        )
          return 'no-idea'
        const q = communityIdeaQuote(row)
        const premise = q.title + ' — ' + q.body
        if (!q.body || filmTextProblem(premise)) return 'no-idea'
        const won = await tx.forumBotSchedule.updateMany({
          where: {
            id: slot.id,
            botId: slot.botId,
            room: slot.room,
            everyMinutes: slot.everyMinutes,
            action: 'FILM',
            nextRunAt: slot.slotAt,
            calledTo: null,
          },
          data: { nextRunAt: slot.nextAt, beatAt: null, calledTo: null },
        })
        if (won.count !== 1) return 'lost-slot'
        const run = await tx.forumBotRun.create({
          data: {
            botId: slot.botId,
            room: slot.room,
            action: 'FILM',
            trigger: 'SLOT',
            scheduleId: slot.id,
            slotAt: slot.slotAt,
            outcome: 'DRAWING',
          },
        })
        const film = await stage(
          tx,
          run.id,
          { chatId: null, text: premise, author: null },
          { quote: JSON.stringify(q), official: true },
        )
        await tx.forumCommunityIdeaReceipt.create({
          data: {
            ideaId: row.id,
            ideaRevision: row.revision,
            forumBotRunId: run.id,
            filmId: film.id,
            scriptJobId: film.scriptJobId,
          },
        })
        return 'started'
      },
      { isolationLevel: 'ReadCommitted' },
    )
  }

  return {
    ordinaryCommunityInspiration,
    nextOfficialFilmIdea,
    bookOfficialFilm,
  }
}
