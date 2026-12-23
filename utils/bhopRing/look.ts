/**
 * Keeps the camera steady. Browsers sometimes report a huge false movement
 * while the mouse is captured, some touch screens swap two fingers, and a
 * stutter piles many movements into one frame. Each would flip the view.
 */

/** Movements are judged as pixels per 60th of a second. */
const FRAME_MS = 1000 / 60
const SETTLE_MS = 120
const EASY_PIXELS = 80
const EASY_REVERSE_PIXELS = 40
const MOST_PIXELS = 200

export class MouseFilter {
  /** How many false movements were dropped. */
  blocked = 0
  private recentX = 0
  private recentY = 0
  private doubtX = 0
  private doubtY = 0
  private doubts = 0
  private last = 0
  private quietUntil = 0

  captured(now: number) {
    this.recentX = this.recentY = 0
    this.last = now
    this.quietUntil = now + SETTLE_MS
  }

  /** A real flick builds up over several reports; a lone jump is false. */
  accepts(dx: number, dy: number, now: number): boolean {
    if (now < this.quietUntil) return false
    const frames = Math.min(2, Math.max(1, (now - this.last) / FRAME_MS))
    const size = Math.hypot(dx, dy) / frames
    const recent = Math.hypot(this.recentX, this.recentY)
    const reversed = dx * this.recentX + dy * this.recentY < 0
    const limit = reversed
      ? Math.max(EASY_REVERSE_PIXELS, recent * 1.5)
      : Math.max(EASY_PIXELS, recent * 3)
    // NaN fails this test too.
    if (!(size <= Math.min(MOST_PIXELS, limit)) && !this.insists(dx, dy)) {
      this.blocked++
      return false
    }
    this.doubts = 0
    this.last = now
    this.recentX = dx / frames
    this.recentY = dy / frames
    return true
  }

  /** The same big movement again and again is a hand, not a glitch. */
  private insists(dx: number, dy: number) {
    if (Number.isNaN(dx + dy)) return false
    const same = dx * this.doubtX + dy * this.doubtY > 0
    this.doubts = same ? this.doubts + 1 : 1
    this.doubtX = dx
    this.doubtY = dy
    return this.doubts > 3
  }
}

/** One touch report further than this is a different finger, not a swipe. */
export const FINGER_JUMP = 110

/** Radians per second. Faster than a hand turns, slower than a flip. */
export const MAX_TURN_RATE = 14
const MAX_WAITING_TURN = 0.3

/** Splits the turn asked for into what happens now and what can wait. */
export function limitTurn(asked: number, seconds: number) {
  const most = MAX_TURN_RATE * Math.min(seconds, 1 / 30)
  const now = Math.min(most, Math.max(-most, asked))
  const waiting = Math.min(
    MAX_WAITING_TURN,
    Math.max(-MAX_WAITING_TURN, asked - now),
  )
  return { now, waiting }
}
