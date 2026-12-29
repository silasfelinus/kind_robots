// GET /api/chat-threads/:id — one thread with its texts, the partner's
// expression art and current activity. Opening it marks the replies read,
// lands a waiting first text or encounter opener, lets someone walk in when
// a drifting chat changed subject, and keeps the partner's memory up to date.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { chatDrawingsOf, landChatDrawings } from '@/server/utils/chatDrawings'
import {
  chatFriendEnabled,
  encounterCard,
  ensureReplyJob,
  expressionArt,
  findOwnThread,
  landOpener,
  loadChatPartner,
  publicChatMessage,
  requireChatFriendUser,
  syncThreadReplies,
  threadActivity,
  threadPartnerRef,
} from '@/server/utils/chatFriendService'
import {
  landFirstText,
  syncPartnerMemory,
} from '@/server/utils/chatFriendMemoryService'
import {
  liveCall,
  partnerVoiceSubject,
  protectArtState,
  threadCallVoice,
} from '@/server/utils/chatFriendCallService'
import { walkIn } from '@/server/utils/chatFriendEncounterService'
import { originLabel, parseScene } from '@/utils/chatFriendEncounter'
import { chatReplyTokens } from '@/utils/chatReplyControls'
import { isUnnamedThread } from '@/utils/chatThreadTitle'
import { syncThreadTitle } from '@/server/utils/chatThreadTitles'
import { readChatThreadProject } from '@/server/utils/chatThreadProject'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireChatFriendUser(event)
    const thread = await findOwnThread(
      auth,
      Number(getRouterParam(event, 'id')),
    )
    const ref = thread ? threadPartnerRef(thread) : null
    const partner = ref ? await loadChatPartner(auth, ref.kind, ref.id) : null
    if (!thread || !ref || !partner)
      throw createError({ statusCode: 404, message: 'Chat not found.' })
    await syncThreadReplies(thread.id)
    await landChatDrawings(auth.user.id, thread.id)
    await landFirstText(thread)
    const opening = await landOpener(thread)
    const enabled = await chatFriendEnabled()
    if (enabled) await ensureReplyJob(auth, thread, partner.system)
    if (enabled) await syncThreadTitle(auth, thread)
    if (enabled) await syncPartnerMemory(auth, thread, partner.card.name)
    const shape = await prisma.chatThread.findUniqueOrThrow({
      where: { id: thread.id },
      select: {
        title: true,
        origin: true,
        scene: true,
        drift: true,
        driftPending: true,
        passedAt: true,
      },
    })
    const walkedIn =
      enabled && shape.driftPending
        ? await walkIn(
            auth,
            { id: thread.id, ...shape },
            partner.card,
            shape.driftPending,
          )
        : null
    const scene = parseScene(shape.scene)
    const crossover = shape.origin === 'CROSSOVER' && !!scene?.guest
    const now = new Date()
    await prisma.chatMessage.updateMany({
      where: { threadId: thread.id, sender: 'PARTNER', readByUserAt: null },
      data: { readByUserAt: now },
    })
    await prisma.chatThread.updateMany({
      where: { id: thread.id, unreadCount: { gt: 0 } },
      data: { unreadCount: 0 },
    })
    const messages = await prisma.chatMessage.findMany({
      where: { threadId: thread.id },
      orderBy: { id: 'desc' },
      take: 120,
      include: { picture: { select: { isMature: true } } },
    })
    const drawings = await chatDrawingsOf(auth.user.id, messages)
    const [live, protect] = await Promise.all([liveCall(), protectArtState()])
    const { activity, awayLine, problem, previewText } = await threadActivity(
      thread.id,
      partner.card.name,
      partner.awayLines,
      { userId: auth.user.id, origin: shape.origin, scene: shape.scene },
    )
    return {
      success: true,
      data: {
        enabled,
        thread: {
          id: thread.id,
          title: isUnnamedThread({ id: thread.id, title: shape.title })
            ? null
            : shape.title,
          createdAt: thread.createdAt,
          project: await readChatThreadProject(auth, thread.projectId),
          projectLinked: auth.isAdmin && thread.projectId !== null,
          isFavorite: thread.isFavorite,
          favoriteOrder: thread.favoriteOrder,
          muteFirstTexts: thread.muteFirstTexts,
          origin: shape.origin,
          originLabel: originLabel(shape.origin),
          scene,
          drift: shape.drift,
          canDrift: shape.origin !== 'CROSSOVER',
          passed: !!shape.passedAt,
          opening,
          responder: auth.isAdmin ? thread.responder : null,
          replyTokens: auth.isAdmin ? thread.replyTokens : null,
          replyTokensDefault: auth.isAdmin
            ? chatReplyTokens(null, shape.origin)
            : undefined,
        },
        partner: encounterCard(partner.card, { ...thread, ...shape }),
        host: crossover ? partner.card : null,
        guest: crossover ? scene!.guest : null,
        walkedIn,
        voiceSubject: crossover ? null : await partnerVoiceSubject(thread),
        expressionArt: await expressionArt(ref.kind, ref.id),
        messages: messages.reverse().map((row) => ({
          ...publicChatMessage(row),
          ...drawings.get(row.id),
          ...(row.sender === 'USER' &&
          /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(
            row.clientId ?? '',
          )
            ? { sendReceipt: row.clientId }
            : {}),
        })),
        activity,
        awayLine,
        problem,
        previewText,
        canEditAwayLines: auth.isAdmin && ref.kind !== 'FORUM_BOT',
        canDrawAvatar: !!partner.fresh?.canDraw,
        avatarLook: partner.fresh?.canDraw ? partner.fresh.look : '',
        awayLines: auth.isAdmin ? partner.awayLines : [],
        calls: {
          available: !crossover,
          voice: await threadCallVoice(thread),
          protectArt: protect.protected,
          liveCallId:
            live && live.userId === auth.user.id && live.threadId === thread.id
              ? live.id
              : null,
          lineBusy: !!live && live.userId !== auth.user.id,
        },
      },
      statusCode: 200,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Could not load the chat.',
      statusCode: event.node.res.statusCode,
    }
  }
})
