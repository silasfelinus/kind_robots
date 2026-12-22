// GET /api/agent-autopost — admin view of AMI's automatic forum posting:
// the config (if one was saved), the admin's own agent profiles and the
// boards each may post in, live local models, and the recent run log.
import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { getAgentForumChannels } from '../../utils/agentForumPolicy'
import { getForumChannels } from '../../utils/forumApi'
import { listTextWorkers } from '../../utils/textWorkerRegistry'
import { maybeMaterializeTextSchedules } from '../../utils/textScheduleRunner'
import { agentAutoPostKillSwitch } from '../../utils/agentAutoPostRunner'
import {
  agentAutoPostCastCards,
  agentAutoPostThreads,
  seedAgentAutoPostCast,
} from '../../utils/agentAutoPostCast'
import {
  AGENT_AUTOPOST_AUTO_CHANNELS,
  AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
  AGENT_AUTOPOST_DEFAULT_MODEL,
  AGENT_AUTOPOST_DEFAULT_READ_TOKENS,
  AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
  AGENT_AUTOPOST_READ_ONLY_BOARDS,
  AGENT_AUTOPOST_TOPICS,
  agentAutoPostBoards,
  parseAgentAutoPostBoards,
  rainbowForumThreadUrl,
  type AgentAutoPostReadThread,
} from '~/utils/agentAutoPostRules'
import {
  AGENT_AUTOPOST_DEFAULT_CHAT_REPLIES,
  AGENT_AUTOPOST_DEFAULT_CHAT_TURNS,
  AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
  agentAutoPostHumanReplies,
} from '~/utils/agentAutoPostCast'

function readThreads(raw: string | null) {
  if (!raw) return []
  try {
    return (JSON.parse(raw) as AgentAutoPostReadThread[]).map((thread) => ({
      ...thread,
      url: rainbowForumThreadUrl(thread.id),
    }))
  } catch {
    return []
  }
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    await maybeMaterializeTextSchedules()
    const now = new Date()
    const profiles = await prisma.agentProfile.findMany({
      where: { userId: auth.user.id, isActive: true },
      orderBy: { id: 'asc' },
      select: { id: true, name: true, avatarImage: true },
      take: 50,
    })
    const withChannels = await Promise.all(
      profiles.map(async (profile) => ({
        ...profile,
        channels: await getAgentForumChannels(profile.id),
      })),
    )
    const config = await prisma.agentAutoPost.findFirst({
      where: { userId: auth.user.id },
      orderBy: { id: 'asc' },
    })
    if (config) await seedAgentAutoPostCast(config, now)
    const runs = config
      ? await prisma.agentAutoPostRun.findMany({
          where: { autoPostId: config.id },
          orderBy: { id: 'desc' },
          take: 80,
        })
      : []
    const postedLast24h = config
      ? await prisma.agentAutoPostRun.count({
          where: {
            autoPostId: config.id,
            kind: 'SLOT',
            outcome: 'POSTED',
            createdAt: { gte: new Date(now.getTime() - 86_400_000) },
          },
        })
      : 0
    const boards = getForumChannels().map(({ slug, label, description }) => ({
      slug,
      label,
      description,
      readOnly: AGENT_AUTOPOST_READ_ONLY_BOARDS.includes(slug),
    }))
    const everyBoard = boards.map((board) => board.slug)
    const workers = listTextWorkers(now)
    const liveModels = [
      ...new Set(
        workers
          .filter(
            (worker) => worker.live && worker.providers.includes('ollama'),
          )
          .flatMap((worker) => worker.models),
      ),
    ].sort()
    return {
      success: true,
      data: {
        killSwitch: agentAutoPostKillSwitch(),
        defaults: {
          model: AGENT_AUTOPOST_DEFAULT_MODEL,
          slotMinutes: AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
          dailyCap: AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
          readTokens: AGENT_AUTOPOST_DEFAULT_READ_TOKENS,
          postBoards: AGENT_AUTOPOST_AUTO_CHANNELS,
          readBoards: everyBoard,
          chatReplies: AGENT_AUTOPOST_DEFAULT_CHAT_REPLIES,
          chatTurns: AGENT_AUTOPOST_DEFAULT_CHAT_TURNS,
          peopleMode: AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
        },
        topics: AGENT_AUTOPOST_TOPICS.map(({ key, label }) => ({ key, label })),
        boards,
        profiles: withChannels,
        config: config && {
          ...config,
          postBoards: agentAutoPostBoards(config),
          readBoards: parseAgentAutoPostBoards(config.readBoards) ?? everyBoard,
        },
        cast: config ? await agentAutoPostCastCards(config.id) : [],
        forYou: config
          ? agentAutoPostHumanReplies(
              await agentAutoPostThreads(
                config,
                agentAutoPostBoards(config),
                now,
              ),
              now,
            ).map((post) => ({
              id: post.id,
              content: post.content.slice(0, 280),
              url: rainbowForumThreadUrl(post.threadId),
            }))
          : [],
        postedLast24h,
        liveWorkers: workers.filter((worker) => worker.live).length,
        liveModels,
        runs: runs.map((run) => ({
          ...run,
          readThreads: readThreads(run.readThreads),
          url: run.chatId
            ? rainbowForumThreadUrl(run.threadId ?? run.chatId)
            : null,
        })),
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to load AMI auto-posting.',
      statusCode,
    }
  }
})
