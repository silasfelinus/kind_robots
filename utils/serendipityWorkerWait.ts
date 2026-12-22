import type { ChatWait } from './serendipityChatReceipt'

/** What the home computer last told the server about its chat worker. */
export type ChatWorkerView = {
  live: boolean
  models: string[]
  gpu: { state: string; reason: string | null } | null
  /** Last time its job loop asked for text work, not just its heartbeat. */
  lastTurnAt: Date | null
}

/** Reports live in memory, so a fresh server waits before calling the home
 * computer away. A handoff to chat can also take a couple of minutes. */
export const CHAT_WORKER_GRACE_MS = 3 * 60_000

/** Why the home computer is not picking chat up, or null when nothing it
 * reported says so. */
export function chatWorkerWait(
  workers: readonly ChatWorkerView[],
  model: string | null,
  serverUptimeMs: number,
  now: Date = new Date(),
): ChatWait | null {
  const worker = workers.find((entry) => entry.live)
  if (!worker) return serverUptimeMs > CHAT_WORKER_GRACE_MS ? 'away' : null
  const { gpu, models, lastTurnAt } = worker
  if (gpu?.state === 'text') return null
  if (gpu?.state === 'quarantined') return 'gpu-stuck'
  if (gpu?.state === 'hold') {
    const reason = gpu.reason ?? ''
    if (/model inventory/i.test(reason)) return 'model-offline'
    if (/free VRAM/i.test(reason)) return 'gpu-full'
    if (/lease|ComfyUI busy/i.test(reason)) return 'gpu-busy'
  }
  if (model && models.length && !models.includes(model)) return 'model-missing'
  // The heartbeat is a thread of its own and keeps going when the job loop
  // has stopped asking for work.
  const quietSince = lastTurnAt?.getTime() ?? now.getTime() - serverUptimeMs
  return now.getTime() - quietSince > CHAT_WORKER_GRACE_MS ? 'stalled' : null
}
