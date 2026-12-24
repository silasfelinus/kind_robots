// Luck that can be had again: the same seed always deals the same hand.
export class Dice {
  private s: number
  constructor(seed: number) {
    this.s = (seed ^ 0x9e3779b9) >>> 0 || 1
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  between(a: number, b: number) {
    return a + (b - a) * this.next()
  }
  below(n: number) {
    return Math.floor(this.next() * n)
  }
  pick<T>(list: readonly T[]): T {
    return list[this.below(list.length)]!
  }
  chance(p: number) {
    return this.next() < p
  }
}
/** A seed out of a name. */
export const seedOf = (text: string) => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
/** Deals every one of n before any of them twice, and never the same twice running. */
export class Bag {
  private left: number[] = []
  private last = -1
  private readonly dice: Dice
  constructor(dice: Dice) {
    this.dice = dice
  }
  draw(n: number, ok: (i: number) => boolean = () => true): number {
    for (let round = 0; round < 2; round++) {
      const can = this.left.filter(
        (i) => i < n && ok(i) && (i !== this.last || n === 1),
      )
      if (can.length) {
        const i = this.dice.pick(can)
        this.left.splice(this.left.indexOf(i), 1)
        this.last = i
        return i
      }
      this.left = Array.from({ length: n }, (_, i) => i)
    }
    for (let i = 0; i < n; i++)
      if (ok(i)) {
        this.last = i
        return i
      }
    return -1
  }
}
