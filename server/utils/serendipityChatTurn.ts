import prisma from './prisma'
import { getQueueControl, getTextLaneControl } from './queueControl'
import { parseStoredTextJobRequest } from './textJobContract'
import { listTextWorkers } from './textWorkerRegistry'
import { chatWorkerWait } from '@/utils/serendipityWorkerWait'
import type { ChatWait } from '@/utils/serendipityChatReceipt'
import {
  SERENDIPITY_CHAT_PREFIX,
  SERENDIPITY_MATURE_CHAT_PREFIX,
  type SerendipityChatMode,
} from '@/utils/serendipityChatPreset'

/** What the home computer's own reports say keeps it from answering chat. A
 * picture explains a quiet job loop, but not a computer that is away. */
export function chatWorkerProblem(drawing: number, model: string | null) {
  const problem = chatWorkerWait(
    listTextWorkers(),
    model,
    process.uptime() * 1000,
  )
  return drawing > 0 && problem !== 'away' ? null : problem
}

/** What an unclaimed chat turn is waiting for. The home scheduler runs text
 * only between pictures, and not at all while the art queue is paused. */
export async function chatWaitReason(
  status: string,
  model: string,
): Promise<ChatWait | null> {
  if (status !== 'PENDING') return null
  try {
    const [art, text, drawing] = await Promise.all([
      getQueueControl(),
      getTextLaneControl(),
      prisma.artJob.count({ where: { status: 'RUNNING' } }),
    ])
    if (text.paused) return 'text-paused'
    if (art.paused) return 'art-paused'
    return chatWorkerProblem(drawing, model) ?? (drawing > 0 ? 'picture' : null)
  } catch {
    return null
  }
}

/** The caller's own turn that is still waiting or being answered, so a page
 * reload picks it up again instead of being told to wait for it. */
export async function activeChatTurn(userId: number, eligible: boolean) {
  const job = await prisma.textJob.findFirst({
    where: {
      userId,
      idempotencyKey: { startsWith: SERENDIPITY_CHAT_PREFIX },
      status: { in: ['PENDING', 'CLAIMED'] },
      deadlineAt: { gt: new Date() },
      cancelRequestedAt: null,
    },
    orderBy: { id: 'desc' },
  })
  if (!job) return null
  const mode: SerendipityChatMode = job.idempotencyKey?.startsWith(
    SERENDIPITY_MATURE_CHAT_PREFIX,
  )
    ? 'mature'
    : 'standard'
  if (mode === 'mature' && !eligible) return null
  try {
    const message = parseStoredTextJobRequest(job.request).messages.findLast(
      (entry) => entry.role === 'user',
    )?.content
    return message ? { jobId: job.id, model: job.model, mode, message } : null
  } catch {
    return null
  }
}
