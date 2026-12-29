import prisma from './prisma'
import { chatDrawingIsNext } from './chatDrawings'
import { streamsCompanionText } from './companionTextProgress'
import { getTextLaneControl } from './queueControl'
import { TEXT_JOB_INTERACTIVE_PRIORITY } from './textJobContract'
import type { TextJobSummaryGroup } from './textJobSummary'
import {
  CHAT_ART_DELAY_CONTROL_ID,
  chatArtDelayHint,
  chatArtDelaySetting,
  chatArtDelayWindow,
  publicChatArtDelay,
  textsAfterEnd,
  type ChatArtDelay,
  type CompanionTextRow,
} from '@/utils/chatArtDelay'
import { PROTECT_ART_CONTROL_ID } from '@/utils/chatFriendCall'
import { CHAT_OPENER_JOB_PREFIX } from '@/utils/chatFriendEncounter'
import { CHAT_FIRST_TEXT_JOB_PREFIX } from '@/utils/chatFriendMemory'

/** Newest jobs looked at. Read by primary key, so the size of the table does
 * not matter to a poll that comes every second. */
const RECENT_JOBS = 200

function isCompanionText(job: {
  provider: string
  idempotencyKey: string | null
}) {
  return (
    streamsCompanionText(job) ||
    !!job.idempotencyKey?.startsWith(CHAT_FIRST_TEXT_JOB_PREFIX) ||
    !!job.idempotencyKey?.startsWith(CHAT_OPENER_JOB_PREFIX)
  )
}

async function companionTexts(now: Date): Promise<CompanionTextRow[]> {
  const jobs = await prisma.textJob.findMany({
    orderBy: { id: 'desc' },
    take: RECENT_JOBS,
    select: {
      provider: true,
      idempotencyKey: true,
      model: true,
      status: true,
      createdAt: true,
      finishedAt: true,
      deadlineAt: true,
      cancelRequestedAt: true,
    },
  })
  return jobs.filter(
    (job) =>
      isCompanionText(job) &&
      (job.status === 'DONE' ||
        ((job.status === 'PENDING' || job.status === 'CLAIMED') &&
          !job.cancelRequestedAt &&
          (!job.deadlineAt || job.deadlineAt > now))),
  )
}

async function readControls() {
  const rows = await prisma.queueControl.findMany({
    where: { id: { in: [CHAT_ART_DELAY_CONTROL_ID, PROTECT_ART_CONTROL_ID] } },
  })
  const row = (id: number) => rows.find((entry) => entry.id === id) ?? null
  return {
    setting: chatArtDelaySetting(row(CHAT_ART_DELAY_CONTROL_ID)),
    protectArt: row(PROTECT_ART_CONTROL_ID)?.paused === true,
  }
}

async function readDelay(now: Date) {
  const { setting, protectArt } = await readControls()
  if (!setting.minutes || protectArt || (await getTextLaneControl()).paused)
    return { setting, texts: [], window: null }
  const texts = textsAfterEnd(await companionTexts(now), setting)
  return { setting, texts, window: chatArtDelayWindow(texts, setting, now) }
}

/** Whether art waits for chat right now. A read error never holds art. */
export async function chatArtDelay(now = new Date()): Promise<ChatArtDelay> {
  try {
    const { setting, window } = await readDelay(now)
    return publicChatArtDelay(setting, window)
  } catch {
    return publicChatArtDelay(chatArtDelaySetting(null), null)
  }
}

/** The worker summary hint that keeps the text model loaded for the delay. A
 * picture someone asked for in the chat lets go of it, because the home
 * computer draws nothing while the hint lasts. */
export async function chatArtDelayConversationHint(
  groups: readonly TextJobSummaryGroup[],
  now = new Date(),
) {
  try {
    const { texts, window } = await readDelay(now)
    return chatArtDelayHint({
      window: window && (await chatDrawingIsNext()) ? null : window,
      texts,
      groups,
      interactivePriority: TEXT_JOB_INTERACTIVE_PRIORITY,
      now,
    })
  } catch {
    return null
  }
}

export async function setChatArtDelay(minutes: number, by: string) {
  const data = {
    paused: minutes > 0,
    pausedBy: by.slice(0, 255),
    note: String(minutes),
  }
  await prisma.queueControl.upsert({
    where: { id: CHAT_ART_DELAY_CONTROL_ID },
    create: { id: CHAT_ART_DELAY_CONTROL_ID, ...data },
    update: data,
  })
}

/** Gives the GPU back to art now. The next text starts a new wait. */
export async function endChatArtDelay(now = new Date()) {
  const { minutes } = (await readControls()).setting
  await prisma.queueControl.upsert({
    where: { id: CHAT_ART_DELAY_CONTROL_ID },
    create: {
      id: CHAT_ART_DELAY_CONTROL_ID,
      paused: minutes > 0,
      pausedAt: now,
      note: String(minutes),
    },
    update: { pausedAt: now },
  })
}
