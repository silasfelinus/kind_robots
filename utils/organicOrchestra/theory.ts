// Just enough music. Notes are halves above middle C (C4 is 0), so a fifth is 7 and an octave 12.
export const C4 = 261.6256
export const hz = (note: number) => C4 * 2 ** (note / 12)
export const noteOf = (f: number) => 12 * Math.log2(f / C4)
export type Chord = {
  root: number
  /** Halves above the root. */ tones: readonly number[]
}
const KINDS = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom: [0, 4, 7, 10],
  maj9: [0, 4, 7, 11, 14],
  min9: [0, 3, 7, 10, 14],
  six: [0, 4, 7, 9],
  sus: [0, 5, 7],
  sus2: [0, 2, 7],
  dim: [0, 3, 6, 9],
  aug: [0, 4, 8],
  five: [0, 7],
} as const
export type ChordKind = keyof typeof KINDS
export const chord = (root: number, kind: ChordKind = 'maj'): Chord => ({
  root,
  tones: KINDS[kind],
})
/** The nearest note of a chord, in any octave. */
export function snap(note: number, c: Chord): number {
  let best = note,
    far = Infinity
  for (const t of c.tones) {
    const d = ((((c.root + t - note) % 12) + 18) % 12) - 6
    if (Math.abs(d) < far) {
      far = Math.abs(d)
      best = note + d
    }
  }
  return best
}
/** The i-th note of a chord going up from at least `low`; i may be negative. */
export function rung(c: Chord, low: number, i: number): number {
  const notes = c.tones
      .map((t) => {
        let n = c.root + t
        while (n >= low + 12) n -= 12
        while (n < low) n += 12
        return n
      })
      .sort((a, b) => a - b),
    n = notes.length,
    o = Math.floor(i / n)
  return notes[i - o * n]! + 12 * o
}
/** The nearest note of a scale given as halves above its root. */
export function inScale(
  note: number,
  scale: readonly number[],
  root = 0,
): number {
  return snap(note, { root, tones: scale })
}
export const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const
export const MINOR = [0, 2, 3, 5, 7, 8, 10] as const
export const HARMONIC = [0, 2, 3, 5, 7, 8, 11] as const
