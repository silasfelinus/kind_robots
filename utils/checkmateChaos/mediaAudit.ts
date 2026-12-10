import { CHAOS_REQUIRED_ART_PATHS } from './artPaths'
import { CHAOS_REUSED_ART_PATHS } from './skinArt'

export type ChaosMediaAudit = {
  decoded: number
  missing: string[]
  failed: string[]
}

export async function auditChaosMedia(
  sources: Readonly<Record<string, string>>,
  decode: (url: string) => Promise<boolean>,
  signal: AbortSignal,
): Promise<ChaosMediaAudit> {
  const missing = CHAOS_REQUIRED_ART_PATHS.filter((path) => !sources[path])
  const pending = [
    ...CHAOS_REQUIRED_ART_PATHS.filter((path) => sources[path]),
    ...CHAOS_REUSED_ART_PATHS,
  ]
  const failed: string[] = []
  let decoded = 0
  let cursor = 0
  // Limit simultaneous media requests; the thumbnail endpoint has a bounded
  // generation pool. Each path is checked, not just each distinct URL.
  await Promise.all(
    Array.from({ length: Math.min(4, pending.length) }, async () => {
      while (!signal.aborted && cursor < pending.length) {
        const path = pending[cursor++]!
        try {
          if (await decode(sources[path] ?? path)) decoded++
          else failed.push(path)
        } catch {
          failed.push(path)
        }
      }
    }),
  )
  return { decoded, missing, failed: failed.sort() }
}

export function decodeChaosImage(
  url: string,
  signal: AbortSignal,
  minimumWidth = 1,
  minimumHeight = 1,
) {
  return new Promise<boolean>((resolve) => {
    if (signal.aborted) return resolve(false)
    const image = new Image()
    let settled = false
    const finish = (ok: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      image.onload = null
      image.onerror = null
      if (!ok) image.removeAttribute('src')
      resolve(ok)
    }
    const cancel = () => finish(false)
    const timer = setTimeout(cancel, 15000)
    signal.addEventListener('abort', cancel, { once: true })
    image.onload = () => {
      void image
        .decode()
        .then(
          () =>
            finish(
              image.naturalWidth >= minimumWidth &&
                image.naturalHeight >= minimumHeight,
            ),
          cancel,
        )
    }
    image.onerror = cancel
    image.src = url
  })
}
