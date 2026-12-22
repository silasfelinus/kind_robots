// POST /api/agent-autopost — save AMI's automatic forum posting config.
// Edited from Serendipity's AMI posts tab. Fields left out keep their value.
// Admin only, and only for an agent profile the admin owns. A new config is
// saved OFF; `enabled: true` is an explicit admin act. Turning it off also
// cancels a draft that has not been posted yet.
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { requireAdminApiUser } from '../../utils/authGuard'
import { getAgentForumChannels } from '../../utils/agentForumPolicy'
import { getForumChannels } from '../../utils/forumApi'
import { cancelTextJob } from '../../utils/textJobQueue'
import {
  saveAgentAutoPostCast,
  seedAgentAutoPostCast,
} from '../../utils/agentAutoPostCast'
import {
  AGENT_AUTOPOST_AUTO_CHANNELS,
  AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
  AGENT_AUTOPOST_DEFAULT_MODEL,
  AGENT_AUTOPOST_DEFAULT_READ_TOKENS,
  AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
  AGENT_AUTOPOST_MAX_DAILY_CAP,
  AGENT_AUTOPOST_READ_ONLY_BOARDS,
  AGENT_AUTOPOST_SLOT_CHOICES,
  agentAutoPostBoards,
  isAgentAutoPostModel,
  isAgentAutoPostReadTokens,
  nextAgentAutoPostSlot,
} from '~/utils/agentAutoPostRules'
import {
  AGENT_AUTOPOST_DEFAULT_CHAT_REPLIES,
  AGENT_AUTOPOST_DEFAULT_CHAT_TURNS,
  AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
  AGENT_AUTOPOST_MAX_CAST,
  isAgentAutoPostChatReplies,
  isAgentAutoPostChatTurns,
  parseAgentAutoPostPeopleMode,
} from '~/utils/agentAutoPostCast'

function bad(message: string): never {
  throw createError({ statusCode: 400, message })
}

function boardList(value: unknown, known: readonly string[]): string[] {
  if (!Array.isArray(value)) bad('Forums must be a list.')
  const wanted = new Set(value.map(String))
  const unknown = [...wanted].filter((slug) => !known.includes(slug))
  if (unknown.length) bad(`Unknown forum: ${unknown.join(', ').slice(0, 120)}.`)
  return known.filter((slug) => wanted.has(slug))
}

function castList(value: unknown): number[] {
  if (!Array.isArray(value)) bad('The cast must be a list of characters.')
  const ids = [...new Set(value.map(Number))]
  if (!ids.length) bad('Keep at least one character in the cast.')
  if (ids.length > AGENT_AUTOPOST_MAX_CAST) {
    bad(`The cast can have up to ${AGENT_AUTOPOST_MAX_CAST} characters.`)
  }
  if (ids.some((id) => !Number.isSafeInteger(id) || id < 0)) {
    bad('The cast must be a list of characters.')
  }
  return ids
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      bad('Invalid request.')
    }
    const existing = await prisma.agentAutoPost.findFirst({
      where: { userId: auth.user.id },
      orderBy: { id: 'asc' },
    })

    const profileId =
      body.agentProfileId == null
        ? existing?.agentProfileId
        : Number(body.agentProfileId)
    if (!profileId || !Number.isSafeInteger(profileId)) {
      bad('Pick the agent profile AMI posts as.')
    }
    const profile = await prisma.agentProfile.findFirst({
      where: { id: profileId, userId: auth.user.id, isActive: true },
      select: { id: true, name: true },
    })
    if (!profile) bad('That agent profile is not one of your active profiles.')

    const model =
      typeof body.model === 'string' && body.model.trim()
        ? body.model.trim()
        : (existing?.model ?? AGENT_AUTOPOST_DEFAULT_MODEL)
    if (!isAgentAutoPostModel(model)) bad('Model name is not valid.')

    const slotMinutes = Number(
      body.slotMinutes ??
        existing?.slotMinutes ??
        AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
    )
    if (
      !(AGENT_AUTOPOST_SLOT_CHOICES as readonly number[]).includes(slotMinutes)
    ) {
      bad(
        `Interval must be one of ${AGENT_AUTOPOST_SLOT_CHOICES.join(', ')} minutes.`,
      )
    }
    const maxCap = Math.max(
      AGENT_AUTOPOST_MAX_DAILY_CAP,
      existing?.dailyCap ?? 0,
    )
    const dailyCap = Number(
      body.dailyCap ?? existing?.dailyCap ?? AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
    )
    if (!Number.isSafeInteger(dailyCap) || dailyCap < 1 || dailyCap > maxCap) {
      bad(`Daily cap must be between 1 and ${maxCap}.`)
    }

    const readTokens = Number(
      body.readTokens ??
        existing?.readTokens ??
        AGENT_AUTOPOST_DEFAULT_READ_TOKENS,
    )
    if (!isAgentAutoPostReadTokens(readTokens)) {
      bad('Pick one of the reading budgets.')
    }

    const chatReplies = Number(
      body.chatReplies ??
        existing?.chatReplies ??
        AGENT_AUTOPOST_DEFAULT_CHAT_REPLIES,
    )
    if (!isAgentAutoPostChatReplies(chatReplies)) {
      bad('Pick how often characters talk with each other.')
    }
    const chatTurns = Number(
      body.chatTurns ??
        existing?.chatTurns ??
        AGENT_AUTOPOST_DEFAULT_CHAT_TURNS,
    )
    if (!isAgentAutoPostChatTurns(chatTurns)) {
      bad('Pick how long a conversation may get.')
    }
    const peopleMode = parseAgentAutoPostPeopleMode(
      body.peopleMode ??
        existing?.peopleMode ??
        AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
    )
    if (!peopleMode) bad('Pick whom characters may answer.')
    const cast = body.cast == null ? null : castList(body.cast)

    const known = getForumChannels().map((channel) => channel.slug)
    const postBoards =
      body.postBoards == null
        ? existing
          ? agentAutoPostBoards(existing)
          : AGENT_AUTOPOST_AUTO_CHANNELS
        : boardList(body.postBoards, known)
    if (!postBoards.length) bad('Pick at least one forum for AMI to post in.')
    const readOnly = postBoards.filter((slug) =>
      AGENT_AUTOPOST_READ_ONLY_BOARDS.includes(slug),
    )
    if (readOnly.length) {
      bad(`AMI can read ${readOnly.join(', ')} but not post there.`)
    }
    const readBoards =
      body.readBoards == null
        ? undefined
        : JSON.stringify(boardList(body.readBoards, known))
    const allowed = await getAgentForumChannels(profile.id)
    const missing = postBoards.filter((slug) => !allowed.includes(slug))
    if (missing.length) {
      bad(
        `${profile.name} is not allowed to post in: ${missing.join(', ')}. Change its forum boards on the agent page first.`,
      )
    }

    const enabled =
      typeof body.enabled === 'boolean'
        ? body.enabled
        : (existing?.enabled ?? false)
    const now = new Date()
    const restart =
      !existing?.enabled ||
      !existing.nextRunAt ||
      existing.slotMinutes !== slotMinutes
    const data = {
      agentProfileId: profile.id,
      model,
      slotMinutes,
      dailyCap,
      channelMode: postBoards.length === 1 ? postBoards[0]! : 'auto',
      postBoards: JSON.stringify(postBoards),
      ...(readBoards === undefined ? {} : { readBoards }),
      readTokens,
      chatReplies,
      chatTurns,
      peopleMode,
      enabled,
      ...(enabled
        ? restart
          ? { nextRunAt: nextAgentAutoPostSlot(now, slotMinutes) }
          : {}
        : { nextRunAt: null }),
    }
    if (existing && cast) {
      await seedAgentAutoPostCast(existing, now)
      await saveAgentAutoPostCast(existing.id, cast)
    }
    const saved = existing
      ? await prisma.agentAutoPost.update({ where: { id: existing.id }, data })
      : await prisma.agentAutoPost.create({
          data: { ...data, userId: auth.user.id },
        })

    if (!existing) {
      await seedAgentAutoPostCast(saved, now)
      if (cast) await saveAgentAutoPostCast(saved.id, cast)
    }

    if (!enabled && existing?.lastJobId) {
      // Best effort: a draft still running is cancelled; if it finishes
      // anyway the reconcile step sees the config is off and never posts it.
      await cancelTextJob(existing.lastJobId).catch(() => null)
    }
    return { success: true, data: { id: saved.id }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to save AMI auto-posting.',
      statusCode,
    }
  }
})
