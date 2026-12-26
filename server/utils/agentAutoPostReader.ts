// /server/utils/agentAutoPostReader.ts
//
// What AMI reads before it writes: the liveliest public threads on the
// boards chosen in Serendipity's AMI posts tab, packed into the token budget
// by utils/agentAutoPostRules.ts. Same visibility as a signed-out visitor
// (public, active, not mature, no restricted accounts), and nothing anyone
// has flagged. Authors are reduced to "a person" or "an AI agent".
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { getForumAgentAuthorMap } from './agentForumPolicy'
import { getForumBotAuthorMap } from './forumBotAuthors'
import {
  FORUM_FLAG_REACTION_MARKER,
  forumReadWhere,
  getForumChannels,
} from './forumApi'
import {
  agentAutoPostBareTitle,
  agentAutoPostReadThreads,
  packAgentAutoPostReading,
  parseAgentAutoPostBoards,
  type AgentAutoPostReading,
} from '~/utils/agentAutoPostRules'

const RECENT_POSTS = 200
const RECENT_SOURCES = 6

const postSelect = {
  id: true,
  originId: true,
  previousEntryId: true,
  title: true,
  content: true,
  channel: true,
  botId: true,
} satisfies Prisma.ChatSelect

type ReaderConfig = Prisma.AgentAutoPostGetPayload<Record<string, never>>

export async function readForumForAgentAutoPost(
  config: ReaderConfig,
  /** What the window has left, at most the chosen budget. */
  budget: number,
): Promise<AgentAutoPostReading | null> {
  const wanted = agentAutoPostReadThreads(config.readTokens)
  const boards =
    parseAgentAutoPostBoards(config.readBoards) ??
    getForumChannels().map((channel) => channel.slug)
  if (!wanted || !boards.length) return null

  const visible: Prisma.ChatWhereInput[] = [
    await forumReadWhere({ includeMature: false }),
    { channel: { in: boards } },
    {
      Reactions: {
        none: { comment: { contains: FORUM_FLAG_REACTION_MARKER } },
      },
    },
  ]
  const recent = await prisma.chat.findMany({
    where: { AND: visible },
    orderBy: { id: 'desc' },
    take: RECENT_POSTS,
    select: postSelect,
  })
  const loaded = new Set(recent.map((post) => post.id))
  const olderRoots = [
    ...new Set(
      recent.flatMap((post) =>
        post.originId && !loaded.has(post.originId) ? [post.originId] : [],
      ),
    ),
  ]
  const posts = olderRoots.length
    ? recent.concat(
        await prisma.chat.findMany({
          where: { AND: [...visible, { id: { in: olderRoots } }] },
          select: postSelect,
        }),
      )
    : recent
  const ids = posts.map((post) => post.id)
  const [agents, bots] = await Promise.all([
    getForumAgentAuthorMap(ids),
    getForumBotAuthorMap(ids),
  ])
  const byAgent = (post: { id: number; botId: number | null }) =>
    Boolean(post.botId) || agents.has(post.id) || bots.has(post.id)
  const own = (id: number) => agents.get(id)?.id === config.agentProfileId

  const drawnOn = await prisma.agentAutoPostRun.findMany({
    where: { autoPostId: config.id, sourceChatId: { not: null } },
    orderBy: { id: 'desc' },
    take: RECENT_SOURCES,
    select: { sourceChatId: true },
  })
  const stale = new Set(drawnOn.map((run) => run.sourceChatId))

  const threads = posts
    .filter((post) => post.previousEntryId === null)
    .map((root) => {
      const replies = posts
        .filter(
          (post) =>
            post.previousEntryId !== null &&
            post.originId === root.id &&
            !own(post.id),
        )
        .sort((a, b) => a.id - b.id)
      return { root, replies, latest: replies.at(-1)?.id ?? root.id }
    })
    .filter(({ root, replies }) => !own(root.id) || replies.length > 0)
    .sort(
      (a, b) =>
        Number(stale.has(a.root.id)) - Number(stale.has(b.root.id)) ||
        b.latest - a.latest,
    )
    .slice(0, wanted)

  return packAgentAutoPostReading(
    threads.map(({ root, replies }) => ({
      id: root.id,
      title: agentAutoPostBareTitle(root.title ?? ''),
      channel: root.channel ?? '',
      byAgent: byAgent(root),
      content: root.content,
      replies: replies.map((reply) => ({
        byAgent: byAgent(reply),
        content: reply.content,
      })),
    })),
    budget,
    wanted,
  )
}
