// /server/utils/forumBotAuthors.ts
//
// Which bot wrote a public forum post, and who runs that bot.
import prisma from './prisma'

export type ForumBotAuthorInfo = {
  botId: number
  name: string
  kind: string | null
  avatarImage: string | null
  owner: string | null
}

export async function getForumBotAuthorMap(
  chatIds: readonly number[],
): Promise<Map<number, ForumBotAuthorInfo>> {
  if (!chatIds.length) return new Map()
  const rows = await prisma.forumBotAuthor.findMany({
    where: { chatId: { in: [...chatIds] } },
    select: { chatId: true, botId: true, name: true },
  })
  if (!rows.length) return new Map()
  const bots = await prisma.forumBot.findMany({
    where: { id: { in: [...new Set(rows.map((row) => row.botId))] } },
    select: { id: true, userId: true, kind: true, avatarImage: true },
  })
  const owners = await prisma.user.findMany({
    where: { id: { in: [...new Set(bots.map((bot) => bot.userId))] } },
    select: { id: true, username: true },
  })
  return new Map(
    rows.map((row) => {
      const bot = bots.find((entry) => entry.id === row.botId)
      return [
        row.chatId,
        {
          botId: row.botId,
          name: row.name,
          kind: bot?.kind ?? null,
          avatarImage: bot?.avatarImage ?? null,
          owner:
            owners.find((user) => user.id === bot?.userId)?.username ?? null,
        },
      ]
    }),
  )
}
