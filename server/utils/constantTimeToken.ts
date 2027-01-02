import { createHash, timingSafeEqual } from 'node:crypto'

function sha256Digest(value: string) {
  return createHash('sha256').update(value, 'utf8').digest()
}

export function constantTimeTokenEqual(
  supplied: string | null | undefined,
  configured: string | null | undefined,
): boolean {
  if (
    typeof supplied !== 'string' ||
    typeof configured !== 'string' ||
    !supplied ||
    !configured
  ) {
    return false
  }

  return timingSafeEqual(sha256Digest(supplied), sha256Digest(configured))
}
