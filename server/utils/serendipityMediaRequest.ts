// server/utils/serendipityMediaRequest.ts
//
// Requests one film, show or audiobook because the owner confirmed that exact
// one (serendipity/t-072). Two texts, never one:
//
//   1. a text asks for something. She looks it up and shows the exact items.
//   2. the very next text says yes, or a number. Only then is one sent, once.
//
// The offer is a row of its own, taken with a compare-and-set, so a second
// device, a retry or a restart can never send it twice. An offer lapses after
// half an hour, or as soon as anything else is said after it.
import {
  mediaAnswer,
  mediaAsk,
  mediaLabel,
  mediaLine,
  mediaOfferChoices,
  mediaOfferText,
  parseMediaChoices,
  type MediaAnswer,
  type MediaAsk,
} from '@/utils/serendipityMediaRequest'
import type { ChatChoices } from '@/utils/chatChoices'
import prisma from './prisma'
import { alexandriaReader } from './alexandriaServices'
import { GLOBAL_OVERRIDE_OWNER_ID } from './globalOverrides'
import {
  findAudiobook,
  findOnScreen,
  sendMediaRequest,
  type MediaFound,
} from './mediaRequestApps'
import { ServiceRefused } from './serviceRead'

const OFFER_MS = 30 * 60_000
const env = (name: string) => process.env[name]?.trim() ?? ''

export type MediaStep = { ask: MediaAsk } | { answer: MediaAnswer }
/** An offer comes with its answers to tap. */
export type MediaSaid =
  string | { content: string; choices: ChatChoices | null }

const shown = (
  choices: ReturnType<typeof parseMediaChoices>,
  here: readonly string[] = [],
): MediaSaid => ({
  content: [mediaOfferText(choices), ...here.map(mediaLine)].join('\n'),
  choices: mediaOfferChoices(choices, here),
})

/** Whether a text could be part of this at all. Costs nothing to ask. */
export function mediaStep(
  auth: { user: { id: number }; isAdmin: boolean },
  text: string,
): MediaStep | null {
  if (!auth.isAdmin || auth.user.id !== GLOBAL_OVERRIDE_OWNER_ID) return null
  const answer = mediaAnswer(text)
  if (answer) return { answer }
  const ask = mediaAsk(text)
  return ask ? { ask } : null
}

const appOf = (kind: MediaAsk['kind']) =>
  kind === 'audiobook'
    ? { service: 'audiobook_requests', label: 'AudioBookRequest' }
    : { service: 'media_requests', label: 'Overseerr' }

/** Looks the thing up and makes an offer. Null hands the text back to
 * ordinary chat, because it turned out not to be about a title at all. */
async function offer(
  userId: number,
  threadId: number,
  messageId: number,
  ask: MediaAsk,
  request?: typeof fetch,
): Promise<MediaSaid | null> {
  const { service, label } = appOf(ask.kind)
  const from = alexandriaReader(service, env, request)
  if (!from)
    return ask.kind
      ? `I can’t request that yet. ${label} isn’t connected, and Connections on the Serendipity page has the one step.`
      : null
  let found: MediaFound
  try {
    found =
      ask.kind === 'audiobook'
        ? await findAudiobook(from, ask)
        : await findOnScreen(from, ask)
  } catch (error) {
    return error instanceof ServiceRefused
      ? `${label} refused my key, so I requested nothing.`
      : `${label} didn’t answer, so I requested nothing. Ask me again in a minute.`
  }
  if (!found.choices.length)
    return found.here.length
      ? [
          'There is nothing left to request.',
          ...found.here.map(mediaLine),
        ].join('\n')
      : ask.kind
        ? `I couldn’t find that ${ask.kind}, so I requested nothing.`
        : null
  await prisma.serendipityRequest.create({
    data: {
      userId,
      threadId,
      askedById: messageId,
      service,
      choices: JSON.stringify(found.choices),
      expiresAt: new Date(Date.now() + OFFER_MS),
    },
  })
  return shown(found.choices, found.here)
}

/** The offer a text can answer: the last thing she said here. */
async function openOffer(userId: number, threadId: number, messageId: number) {
  const last = await prisma.chatMessage.findFirst({
    where: { threadId, id: { lt: messageId } },
    orderBy: { id: 'desc' },
    select: { sender: true, replyToId: true },
  })
  if (last?.sender !== 'PARTNER' || !last.replyToId) return null
  return prisma.serendipityRequest.findFirst({
    where: {
      userId,
      threadId,
      askedById: last.replyToId,
      status: 'PROPOSED',
    },
  })
}

const LAPSED =
  'That was a while ago, so I requested nothing. Ask me again and I’ll look it up fresh.'

const UNSURE =
  'I was interrupted while I requested that, so I’m not sure it went through. Look in the request app before you ask me again.'

/** One step of a request. Null hands the text back to ordinary chat. */
export async function mediaRequestStep(
  userId: number,
  threadId: number,
  messageId: number,
  step: MediaStep,
  allowed: () => Promise<boolean>,
  request?: typeof fetch,
): Promise<MediaSaid | null> {
  if ('ask' in step) {
    const known = await prisma.serendipityRequest.findUnique({
      where: { askedById: messageId },
    })
    if (known) return shown(parseMediaChoices(known.choices))
    return offer(userId, threadId, messageId, step.ask, request)
  }

  const taken = await prisma.serendipityRequest.findUnique({
    where: { confirmedById: messageId },
  })
  if (taken) return taken.detail ?? UNSURE
  const open = await openOffer(userId, threadId, messageId)
  if (!open) return null
  const own = { id: open.id, userId, status: 'PROPOSED' }
  if (step.answer === 'no') {
    await prisma.serendipityRequest.updateMany({
      where: own,
      data: { status: 'DROPPED' },
    })
    return 'Okay, I won’t request it.'
  }
  if (open.expiresAt <= new Date()) return LAPSED
  const choices = parseMediaChoices(open.choices)
  const pick =
    step.answer === 'yes' ? (choices.length === 1 ? 1 : null) : step.answer.pick
  const choice = pick ? choices[pick - 1] : undefined
  if (!choice) {
    if (choices.length === 1) return null
    // The list is shown again, and this text now stands for the offer.
    const moved = await prisma.serendipityRequest.updateMany({
      where: own,
      data: { askedById: messageId },
    })
    return moved.count === 1 ? shown(choices) : null
  }
  if (!(await allowed())) return null
  const from = alexandriaReader(open.service, env, request)
  if (!from) return 'That app isn’t connected any more, so I requested nothing.'
  const claimed = await prisma.serendipityRequest.updateMany({
    where: { ...own, expiresAt: { gt: new Date() } },
    data: { status: 'CONFIRMED', choice: pick, confirmedById: messageId },
  })
  if (claimed.count !== 1) return null
  const sent = await sendMediaRequest(from, choice)
  const detail = [sent.say, mediaLine(mediaLabel(choice))].join('\n')
  await prisma.serendipityRequest.update({
    where: { id: open.id },
    data: { status: sent.status, detail: detail.slice(0, 300) },
  })
  return detail
}
