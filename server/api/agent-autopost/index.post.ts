// POST /api/agent-autopost — save AMI's automatic forum posting config.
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
import { cancelTextJob } from '../../utils/textJobQueue'
import {
  AGENT_AUTOPOST_AUTO_CHANNELS,
  AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
  AGENT_AUTOPOST_DEFAULT_MODEL,
  AGENT_AUTOPOST_DEFAULT_SLOT_MINUTES,
  AGENT_AUTOPOST_MAX_DAILY_CAP,
  AGENT_AUTOPOST_SLOT_CHOICES,
  isAgentAutoPostModel,
  nextAgentAutoPostSlot,
} from '~/utils/agentAutoPostRules'

function bad(message: string): never {
  throw createError({ statusCode: 400, message })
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
    const dailyCap = Number(
      body.dailyCap ?? existing?.dailyCap ?? AGENT_AUTOPOST_DEFAULT_DAILY_CAP,
    )
    if (
      !Number.isSafeInteger(dailyCap) ||
      dailyCap < 1 ||
      dailyCap > AGENT_AUTOPOST_MAX_DAILY_CAP
    ) {
      bad(`Daily cap must be between 1 and ${AGENT_AUTOPOST_MAX_DAILY_CAP}.`)
    }

    const channelMode =
      typeof body.channelMode === 'string' && body.channelMode.trim()
        ? body.channelMode.trim()
        : (existing?.channelMode ?? 'auto')
    const allowed = await getAgentForumChannels(profile.id)
    const needed =
      channelMode === 'auto' ? AGENT_AUTOPOST_AUTO_CHANNELS : [channelMode]
    const missing = needed.filter((slug) => !allowed.includes(slug))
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
    const turningOn = enabled && !existing?.enabled
    const data = {
      agentProfileId: profile.id,
      model,
      slotMinutes,
      dailyCap,
      channelMode,
      enabled,
      nextRunAt: enabled
        ? turningOn || existing?.slotMinutes !== slotMinutes
          ? nextAgentAutoPostSlot(now, slotMinutes)
          : existing?.nextRunAt
        : null,
    }
    const saved = existing
      ? await prisma.agentAutoPost.update({ where: { id: existing.id }, data })
      : await prisma.agentAutoPost.create({
          data: { ...data, userId: auth.user.id },
        })

    if (!enabled && existing?.lastJobId) {
      // Best effort: a draft still running is cancelled; if it finishes
      // anyway the reconcile step sees the config is off and never posts it.
      await cancelTextJob(existing.lastJobId).catch(() => null)
    }
    return { success: true, data: { config: saved }, statusCode: 200 }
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
