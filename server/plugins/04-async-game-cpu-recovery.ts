import { recoverOnlineMatchCpu } from '../utils/sharedOnlineMatches'

// A single bounded scan per process. Database CAS arbitrates across replicas.
// No startup dependency, no unbounded timer overlap, no browser polling.
export default defineNitroPlugin((nitroApp) => {
  if (process.env.NODE_ENV !== 'production') return
  let stopped = false
  let cursor: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  const schedule = () => {
    if (stopped) return
    timer = setTimeout(() => {
      void tick()
    }, 30_000)
    timer.unref()
  }
  async function tick() {
    try {
      cursor = await recoverOnlineMatchCpu(cursor)
    } catch {
      console.warn('[online-matches] CPU recovery deferred')
    } finally {
      schedule()
    }
  }
  schedule()
  nitroApp.hooks.hook('close', () => {
    stopped = true
    if (timer) clearTimeout(timer)
  })
})
