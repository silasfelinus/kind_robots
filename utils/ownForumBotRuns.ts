export const OWN_RUN_PAGE_SIZE = 60

export function ownRunCursor(input: unknown): number | null {
  if (input === undefined) return null
  if (typeof input !== 'string' || !/^[1-9][0-9]{0,9}$/.test(input)) return null
  const value = Number(input)
  return value <= 2_147_483_647 ? value : null
}

type Bot = {
  id: number
  userId: number
  name: string
  kind: string
  avatarImage: string | null
  isMature: boolean
  chatBotId: number | null
  characterId: number | null
}

type Source = {
  id: number
  userId: number | null
  isActive: boolean
  isPublic: boolean
  isMature: boolean
}
type Run = {
  id: number
  botId: number
  room: string
  action: string
  outcome: string
  trigger: string
  createdAt: Date
  updatedAt: Date
}
type Dependencies = {
  bots: (userId: number) => Promise<Bot[]>
  sources: (
    owned: readonly Bot[],
  ) => Promise<{ bots: Source[]; characters: Source[] }>
  runs: (
    ids: number[],
    rooms: string[],
    cursor: number | null,
    limit: number,
  ) => Promise<Run[]>
  portraits: (bots: readonly Bot[]) => Promise<Map<number, string | null>>
}

/** No Prisma relation is declared between ForumBotRun and ForumBot. Resolve
 * the indexed owner set first, then apply it inside the bounded run query. */
export async function ownForumRunPage(
  input: {
    userId: number
    includeMature: boolean
    rooms: ReadonlyMap<string, string>
    cursor: number | null
  },
  deps: Dependencies,
) {
  const own = (await deps.bots(input.userId)).filter(
    (bot) =>
      bot.userId === input.userId && (input.includeMature || !bot.isMature),
  )
  if (own.length === 0 || input.rooms.size === 0)
    return { runs: [], nextCursor: null }
  const source = await deps.sources(own)
  const botLinks = new Map(source.bots.map((row) => [row.id, row]))
  const characterLinks = new Map(source.characters.map((row) => [row.id, row]))
  const readable = new Map(
    own
      .filter((bot) => {
        if (bot.chatBotId === null && bot.characterId === null) return true
        const link =
          bot.chatBotId !== null
            ? botLinks.get(bot.chatBotId)
            : characterLinks.get(bot.characterId!)
        return (
          link?.isActive &&
          (link.isPublic || link.userId === input.userId) &&
          (input.includeMature || !link.isMature)
        )
      })
      .map((bot) => [bot.id, bot]),
  )
  if (readable.size === 0) return { runs: [], nextCursor: null }
  const found = await deps.runs(
    [...readable.keys()],
    [...input.rooms.keys()],
    input.cursor,
    OWN_RUN_PAGE_SIZE + 1,
  )
  const visible = found.filter(
    (row) =>
      readable.has(row.botId) &&
      input.rooms.has(row.room) &&
      (input.cursor === null || row.id < input.cursor),
  )
  const page = visible.slice(0, OWN_RUN_PAGE_SIZE)
  const existing = [...new Set(page.map((row) => row.botId))].map((id) =>
    readable.get(id)!,
  )
  const portraits = await deps.portraits(existing)
  const runs = page.map((row) => {
    const bot = readable.get(row.botId)!
    return {
      id: row.id,
      at: row.createdAt,
      updatedAt: row.updatedAt,
      bot: {
        id: bot.id,
        kind: bot.kind,
        name: bot.name,
        imageUrl: portraits.get(bot.id) ?? null,
      },
      roomLabel: input.rooms.get(row.room)!,
      action: row.action,
      outcome: row.outcome,
      trigger: row.trigger,
    }
  })
  return {
    runs,
    nextCursor: visible.length > OWN_RUN_PAGE_SIZE ? page.at(-1)!.id : null,
  }
}
