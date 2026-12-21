// Beats to seconds for a song whose tempo can change or glide, as Grieg's
// mountain king insists. Tempo marks sit on beats; between two marks the
// tempo moves in a straight line. Pure arithmetic.

export type TempoMark = { beat: number; bpm: number }
export type TempoMap = readonly TempoMark[]

/** Seconds from `a` to `beat` when the tempo starts at a.bpm and gains `slope` bpm each beat. */
function glide(a: TempoMark, slope: number, beat: number) {
  const beats = beat - a.beat
  if (Math.abs(slope) < 1e-9) return (beats * 60) / a.bpm
  return (60 / slope) * Math.log((a.bpm + slope * beats) / a.bpm)
}

/** When `beat` falls, in seconds from beat 0. The first mark holds before it, the last after it. */
export function beatTime(map: TempoMap, beat: number): number {
  const first = map[0]!
  if (beat <= first.beat) return (beat * 60) / first.bpm
  let time = (first.beat * 60) / first.bpm
  for (let i = 0; i < map.length; i++) {
    const a = map[i]!
    const b = map[i + 1]
    if (!b) return time + glide(a, 0, beat)
    const slope = (b.bpm - a.bpm) / (b.beat - a.beat)
    if (beat <= b.beat) return time + glide(a, slope, beat)
    time += glide(a, slope, b.beat)
  }
  return time
}

/** The beat sounding at `time`, the inverse of beatTime. */
export function timeBeat(map: TempoMap, time: number): number {
  let low = -64
  let high = 64
  while (beatTime(map, high) < time) high *= 2
  for (let i = 0; i < 48; i++) {
    const middle = (low + high) / 2
    if (beatTime(map, middle) < time) low = middle
    else high = middle
  }
  return (low + high) / 2
}
