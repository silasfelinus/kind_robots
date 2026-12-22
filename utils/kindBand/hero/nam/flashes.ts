// Never more than three flashes in any one second. Every cut, shell, flare,
// flinch and muzzle light asks here first, and one that would be the fourth is
// shown as a glow instead. Pure.

export const MOST_FLASHES = 3
/** A second, and what a slow frame can take off it. */
const WINDOW = 1.1

export class Flashes {
  /** When each one is due, in order, past and coming. */
  private times: number[] = []

  fits(at: readonly number[]): boolean {
    const all = [...this.times, ...at].sort((a, b) => a - b)
    for (let i = MOST_FLASHES; i < all.length; i++)
      if (all[i]! - all[i - MOST_FLASHES]! < WINDOW) return false
    return true
  }
  /** Books all of them, or none. */
  take(...at: number[]): boolean {
    if (!this.fits(at)) return false
    this.times = [...this.times, ...at].sort((a, b) => a - b)
    return true
  }
  /** A new clock: what was `from` is now `to`, and nothing is booked ahead. */
  rebase(from: number, to: number) {
    this.times = this.times
      .filter((time) => time <= from && time > from - WINDOW)
      .map((time) => time - from + to)
  }
}
