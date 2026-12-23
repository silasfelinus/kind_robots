/**
 * Browsers sometimes report one huge false movement while the mouse is
 * captured, which would spin the camera. A real flick builds up over several
 * reports, so a lone jump is dropped.
 */
const ALWAYS_FINE = 120
const NEVER_REAL = 400
const GROWTH = 5
/** Capturing the mouse can report the distance to the old pointer. */
const SETTLE_MS = 120

export class MouseFilter {
  private recent = 0
  private quietUntil = 0

  captured(now: number) {
    this.recent = 0
    this.quietUntil = now + SETTLE_MS
  }

  accepts(dx: number, dy: number, now: number): boolean {
    if (now < this.quietUntil) return false
    const size = Math.hypot(dx, dy)
    const limit = Math.min(
      NEVER_REAL,
      Math.max(ALWAYS_FINE, this.recent * GROWTH),
    )
    // NaN and undefined movements fail this test too.
    if (!(size <= limit)) return false
    this.recent = size
    return true
  }
}
