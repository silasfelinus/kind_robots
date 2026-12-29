import prisma from './prisma'
import {
  verifiedForumModelLabels,
  type ForumBylinePost,
} from '~/utils/forumByline'

/** Only expose a coarse provider from a completed text receipt tied to this
 * exact post, account, bot and room. No checkpoint paths or prompts leave it. */
export async function forumPostModelLabels(posts: readonly ForumBylinePost[]) {
  if (posts.length === 0) return new Map<number, string>()
  const ids = new Set(posts.map((post) => post.id))
  const runs = await prisma.forumBotRun.findMany({
    where: {
      postId: { in: [...ids] },
      botId: { in: [...new Set(posts.map((post) => post.botId))] },
      room: { in: [...new Set(posts.map((post) => post.room))] },
      outcome: 'POSTED',
      textJobId: { not: null },
    },
    select: { postId: true, botId: true, room: true, textJobId: true },
    orderBy: { id: 'desc' },
  })
  const jobIds = [...new Set(runs.flatMap((run) => run.textJobId ?? []))]
  if (!jobIds.length) return new Map<number, string>()
  const jobs = await prisma.textJob.findMany({
    where: {
      id: { in: jobIds },
      userId: { in: [...new Set(posts.map((post) => post.userId))] },
      status: 'DONE',
    },
    select: { id: true, userId: true, provider: true },
  })
  return verifiedForumModelLabels(posts, runs, jobs)
}
