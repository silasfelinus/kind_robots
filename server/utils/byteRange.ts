// /server/utils/byteRange.ts
//
// Kept DB-free so utils/scripts/verifyByteRange.test.ts can run in the
// contract-tests workflow.

/*
 * One `bytes=start-end` range, or null for a whole-file response. Safari and
 * iOS will not play an <audio> or <video> source that cannot answer a range
 * request, and every browser needs one to seek. Multi-range requests are rare
 * for media and are answered with the whole file, which the spec allows.
 * Returns 'unsatisfiable' for a range that starts past the end of the file.
 */
export function parseByteRange(
  header: string | undefined,
  size: number,
): { start: number; end: number } | 'unsatisfiable' | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim())
  if (!match) return null
  const first = match[1] ?? ''
  const last = match[2] ?? ''
  if ((!first && !last) || size <= 0) return null
  if (!first) {
    const suffix = Number(last)
    if (!suffix) return 'unsatisfiable'
    return { start: Math.max(0, size - suffix), end: size - 1 }
  }
  const start = Number(first)
  const end = last ? Math.min(Number(last), size - 1) : size - 1
  if (start >= size || end < start) return 'unsatisfiable'
  return { start, end }
}
