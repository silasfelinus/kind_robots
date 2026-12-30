// /server/utils/forumBotFilms.ts
//
// Director bots: the ideas in We Gave AI 5 Seconds that nobody filmed yet,
// and a film started in one director's own look. The film maker itself is
// fifteenSecondsRunner.ts; forumBotRunner.ts gives directors their turns and
// posts what they finish.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { chooseFilmModels } from './forumBotArt'
import { forumBotAs, suggestedFilm } from './forumBotCrafts'
import { startFilm } from './fifteenSecondsRunner'
import { findForumRoom, roomPosts, type ForumRoomInfo } from './forumRooms'
import {
  FIFTEEN_SECONDS_BOARD,
  FILM_HOUSE_LOOK,
  FILM_IDEAS_SHOWN,
  filmBoardOf,
  filmShotCount,
  pickFilmIdeas,
  type FilmIdea,
} from '~/utils/fifteenSeconds'
import { forumBotThought } from '~/utils/forumBotMind'
import { storedForumBotLoras, type ForumBotFilm } from '~/utils/forumBots'

/** Films became one surprise of five seconds. The characters' pitches from
 * before that are little stories, so none of them is filmed any more. */
const FIVE_SECONDS_SINCE = new Date('2026-12-29T07:03:00Z')

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>

/** Posts of the last week a director may film, the best offer first: from the
 * public forum, or from one private film board. */
export async function openFilmIdeas(
  now: Date,
  board: ForumRoomInfo | null = null,
): Promise<FilmIdea[]> {
  const room = board ?? (await findForumRoom(FIFTEEN_SECONDS_BOARD))
  if (!room?.isFilms) return []
  const posts = (await roomPosts(room, now)).filter(
    (post) => post.botId === null || post.at >= FIVE_SECONDS_SINCE,
  )
  const ids = posts.map((post) => post.id)
  const films = await prisma.fifteenSecondsFilm.findMany({
    // A private board counts its posts on its own, so the same id means
    // another post there.
    where: {
      roomId: room.isPrivate ? room.id : null,
      OR: [{ ideaChatId: { in: ids } }, { chatId: { in: ids } }],
    },
    select: { ideaChatId: true, chatId: true },
  })
  return pickFilmIdeas(
    posts,
    new Set(films.flatMap((film) => [film.ideaChatId ?? 0, film.chatId ?? 0])),
    filmBoardOf(room),
  ).slice(0, FILM_IDEAS_SHOWN)
}

/** Pitches a director should have to choose from. */
const PITCHES_READY = 3

/** Whether a director films from this forum and has too few ideas for it. A
 * writer that works in every forum came here about once a day by chance, so
 * the director mostly had nothing to film. */
export async function needsFilmPitch(
  room: ForumRoomInfo,
  now: Date,
): Promise<boolean> {
  if (!room.isFilms) return false
  const jobs = await prisma.forumBotSchedule.findMany({
    where: { room: room.slug, action: 'FILM', nextRunAt: { not: null } },
    select: { botId: true },
  })
  const directors = await prisma.forumBot.count({
    where: {
      id: { in: jobs.map(({ botId }) => botId) },
      isActive: true,
      enabled: true,
    },
  })
  if (!directors) return false
  // Pitches still being written, and any that failed. Writers must not all be
  // sent here one after the other when something is wrong with pitching.
  const lately = await prisma.forumBotRun.count({
    where: {
      room: room.slug,
      action: 'POST',
      parentId: null,
      outcome: { not: 'POSTED' },
      createdAt: { gte: new Date(now.getTime() - 6 * 3_600_000) },
    },
  })
  const ideas = await openFilmIdeas(now, room)
  return ideas.length + lately < PITCHES_READY
}

export async function forumBotFilmLooks(
  botIds: readonly number[],
): Promise<Map<number, ForumBotFilm>> {
  const rows = await prisma.forumBotFilmLook.findMany({
    where: { botId: { in: [...botIds] } },
  })
  return new Map(
    rows.map((row) => [
      row.botId,
      {
        shots: filmShotCount(row.shots),
        music: row.music,
        videoLoras: storedForumBotLoras(row.videoLoras),
      },
    ]),
  )
}

/** Start one film in this director's look. One checkpoint and one set of
 * LoRAs is drawn for the whole film, so its shots belong together. */
type DirectorFilmInput = {
  bot: BotRow
  ownerIsAdmin: boolean
  ideas: readonly FilmIdea[]
  botRunId: number | null
  /** The private film board it films in; left out for the public forum. */
  room?: ForumRoomInfo | null
  community?: { quote: string; official: boolean }
}

export async function startDirectorFilm(input: DirectorFilmInput) {
  return startFilm({
    ...(await prepareDirectorFilm(input)),
    ideas: input.ideas,
    botRunId: input.botRunId,
    community: input.community,
  })
}

export async function prepareDirectorFilm(
  input: Pick<DirectorFilmInput, 'bot' | 'ownerIsAdmin' | 'room'>,
) {
  const bot = await forumBotAs(input.bot, 'DIRECTOR')
  if (!bot) throw new Error('Another profile of this character films.')
  const room = input.room?.isPrivate ? input.room : null
  const film = (await forumBotFilmLooks([bot.id])).get(bot.id) ?? {
    ...suggestedFilm(bot.name),
    videoLoras: [],
  }
  const models = await chooseFilmModels({
    bot,
    ownerIsAdmin: input.ownerIsAdmin,
    videoLoras: film.videoLoras,
    mature: room?.isMature ?? false,
  })
  return {
    userId: bot.userId,
    room: room?.id ? { ...room, id: room.id } : null,
    director: {
      id: bot.id,
      name: bot.name,
      bio: [bot.bio, bot.statement].filter(Boolean).join(' '),
      look: {
        style: bot.style,
        inspirations: bot.inspirations,
        shots: filmShotCount(film.shots),
        music: film.music || FILM_HOUSE_LOOK.music,
        belief: forumBotThought(bot.philosophies, bot.id, Date.now()),
        ...models,
      },
    },
  }
}
