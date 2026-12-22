// /server/utils/textWorkerRegistry.ts
//
// In-memory, last-write-wins registry of local text workers' `summary` polls
// (text-generation/t-018), the text-lane twin of relayAgentRegistry.ts. The
// shared GPU scheduler (t-017) polls the summary every few seconds while it
// runs and attaches what it is doing with the GPU, so the admin console can
// show live GPU status without server access to the home box.
//
// Deliberately NOT persisted: operational telemetry that resets on server
// restart. A worker missing here only means it has not polled since.
import type { TextWorkerGpuReport } from './textJobConsole'

export type TextWorkerStatus = {
  workerId: string
  lastSeenAt: Date
  providers: string[]
  models: string[]
  gpu: TextWorkerGpuReport | null
  /** Last claim or summary poll. The telemetry heartbeat runs on its own
   * thread, so it alone does not prove the job loop is taking work. */
  lastTurnAt: Date | null
}

/** A worker counts as live if it polled this recently. */
export const TEXT_WORKER_MAX_AGE_MS = 2 * 60 * 1000

const registry = new Map<string, TextWorkerStatus>()
const MAX_WORKERS = 20

export function recordTextWorkerPoll(
  {
    heartbeatOnly,
    ...input
  }: Omit<TextWorkerStatus, 'lastSeenAt' | 'lastTurnAt'> & {
    heartbeatOnly?: boolean
  },
  now: Date = new Date(),
): void {
  registry.set(input.workerId, {
    ...input,
    lastTurnAt: heartbeatOnly
      ? (registry.get(input.workerId)?.lastTurnAt ?? null)
      : now,
    models: input.models.slice(0, 50),
    lastSeenAt: now,
  })
  if (registry.size > MAX_WORKERS) {
    const oldest = [...registry.values()].sort(
      (a, b) => a.lastSeenAt.getTime() - b.lastSeenAt.getTime(),
    )[0]
    if (oldest) registry.delete(oldest.workerId)
  }
}

/** Known text workers, most recently seen first, each marked live/stale. */
export function listTextWorkers(now: Date = new Date()) {
  return [...registry.values()]
    .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
    .map((worker) => ({
      ...worker,
      live:
        now.getTime() - worker.lastSeenAt.getTime() <= TEXT_WORKER_MAX_AGE_MS,
    }))
}

/** Test-only: reset registry state between assertions. */
export function __resetTextWorkerRegistry(): void {
  registry.clear()
}
