import prisma from './prisma'
import {
  CHAT_ART_HOLD_CONTROL_ID,
  chatArtHoldState,
  type ChatArtHold,
} from '@/utils/chatArtHold'

/** A missing row or any read error never holds art. */
export async function chatArtHold(now = new Date()): Promise<ChatArtHold> {
  try {
    const row = await prisma.queueControl.findUnique({
      where: { id: CHAT_ART_HOLD_CONTROL_ID },
    })
    return chatArtHoldState(row, now)
  } catch {
    return chatArtHoldState(null, now)
  }
}

export async function setChatArtHold(on: boolean, by: string) {
  const now = new Date()
  const data = {
    paused: on,
    pausedBy: on ? by : null,
    pausedAt: on ? now : null,
    note: on ? 'Art held for chat' : null,
  }
  const row = await prisma.queueControl.upsert({
    where: { id: CHAT_ART_HOLD_CONTROL_ID },
    create: { id: CHAT_ART_HOLD_CONTROL_ID, ...data },
    update: data,
  })
  return chatArtHoldState(row, now)
}
