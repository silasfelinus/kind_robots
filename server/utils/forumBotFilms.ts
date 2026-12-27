// /server/utils/forumBotFilms.ts
//
// Director bots: the ideas in We Gave AI 15 Seconds that nobody filmed yet,
// and a film started in one director's own look. The film maker itself is
// fifteenSecondsRunner.ts; forumBotRunner.ts gives directors their turns and
// posts what they finish.
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { chooseFilmModels } from './forumBotArt'
import { startFilm } from './fifteenSecondsRunner'
import { findForumRoom, roomPosts } from './forumRooms'
import {
  FIFTEEN_SECONDS_BOARD,
  FILM_HOUSE_LOOK,
  FILM_IDEAS_SHOWN,
  filmShotCount,
  pickFilmIdeas,
  type FilmIdea,
} from '~/utils/fifteenSeconds'
import { storedForumBotLoras, type ForumBotFilm } from '~/utils/forumBots'

type BotRow = Prisma.ForumBotGetPayload<Record<string, never>>

/** Posts of the last week a director may film, the best offer first. */
export async function openFilmIdeas(now: Date): Promise<FilmIdea[]> {
  const room = await findForumRoom(FIFTEEN_SECONDS_BOARD)
  if (!room) return []
  const posts = await roomPosts(room, now)
  const ids = posts.map((post) => post.id)
  const films = await prisma.fifteenSecondsFilm.findMany({
    where: { OR: [{ ideaChatId: { in: ids } }, { chatId: { in: ids } }] },
    select: { ideaChatId: true, chatId: true },
  })
  return pickFilmIdeas(
    posts,
    new Set(films.flatMap((film) => [film.ideaChatId ?? 0, film.chatId ?? 0])),
  ).slice(0, FILM_IDEAS_SHOWN)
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
export async function startDirectorFilm(input: {
  bot: BotRow
  ownerIsAdmin: boolean
  ideas: readonly FilmIdea[]
  botRunId: number | null
}): Promise<{ id: number }> {
  const { bot } = input
  const film = (await forumBotFilmLooks([bot.id])).get(bot.id)
  const models = await chooseFilmModels({
    bot,
    ownerIsAdmin: input.ownerIsAdmin,
    videoLoras: film?.videoLoras ?? [],
  })
  return startFilm({
    userId: bot.userId,
    ideas: input.ideas,
    botRunId: input.botRunId,
    director: {
      id: bot.id,
      name: bot.name,
      bio: [bot.bio, bot.statement].filter(Boolean).join(' '),
      look: {
        style: bot.style,
        inspirations: bot.inspirations,
        shots: filmShotCount(film?.shots),
        music: film?.music || FILM_HOUSE_LOOK.music,
        ...models,
      },
    },
  })
}
