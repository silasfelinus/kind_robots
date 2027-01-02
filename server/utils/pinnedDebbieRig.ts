import { createHash } from 'node:crypto'

const RELEASE =
  'https://github.com/silasfelinus/holodeck/releases/download/debbie-game-asset-v1/Debbie-Animated.glb'
const EXPECTED = {
  size: 7_220_084,
  sha256: '78411ad363e9d8078f3b9f705947834d6e06748891ffc9134965c854b3f111c8',
}

/** A fixed known output size avoids buffering a broken or oversized upstream. */
export async function readPinnedModel(
  response: Response,
  expected: { size: number; sha256: string },
) {
  if (!response.ok || !response.body) throw new Error('Model unavailable')
  const result = Buffer.alloc(expected.size)
  const reader = response.body.getReader()
  let offset = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (offset + value.length > expected.size)
        throw new Error('Model exceeds its pinned size')
      result.set(value, offset)
      offset += value.length
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  if (
    offset !== expected.size ||
    createHash('sha256').update(result).digest('hex') !== expected.sha256
  )
    throw new Error('Model did not match the approved release')
  return result
}

let approvedDebbie: Promise<Buffer> | undefined

/** No user URL, remote metadata, owner file, optimization, or credential is accepted. */
export function debbieGameRig() {
  approvedDebbie ??= fetch(RELEASE, { signal: AbortSignal.timeout(20_000) })
    .then((response) => readPinnedModel(response, EXPECTED))
    .catch((error) => {
      approvedDebbie = undefined
      throw error
    })
  return approvedDebbie
}
