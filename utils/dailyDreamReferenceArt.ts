export function isDreamReferenceFile(url: string): boolean {
  return /^\/api\/art\/images\/[1-9]\d*\/file$/.test(url)
}

const CONCURRENCY = 3

export async function loadDreamReferenceArt(
  urls: readonly string[],
  signal: AbortSignal,
  request: (url: string) => Promise<Response>,
  receive: (url: string, blob: Blob | null) => void,
): Promise<void> {
  const queue = [...new Set(urls.filter(isDreamReferenceFile))]
  let next = 0

  async function loadOne(url: string): Promise<Blob | null> {
    for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
      try {
        const response = await request(url)
        if (
          response.ok &&
          response.headers.get('content-type')?.startsWith('image/')
        ) {
          const blob = await response.blob()
          return blob.size ? blob : null
        }
        if (response.status !== 429 && response.status < 500) return null
      } catch {
        if (signal.aborted) return null
      }
      if (!attempt && !signal.aborted)
        await new Promise((resolve) => setTimeout(resolve, 350))
    }
    return null
  }

  async function worker() {
    while (!signal.aborted && next < queue.length) {
      const url = queue[next++]!
      const blob = await loadOne(url)
      if (!signal.aborted) receive(url, blob)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker),
  )
}
