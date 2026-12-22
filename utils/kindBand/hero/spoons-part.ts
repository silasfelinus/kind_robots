// The spoons part. A pair of spoons is never still: it bounces down on the
// knee and up into the palm, both ways sounding, and the tune only decides
// how fast. So this part is not a thinned-out triangle part. It fills every
// beat the band plays with steady bounces, quicker as the song heats up, and
// puts flicks and rakes across the fingers on top. Written for a hand that
// really moves: bounces alternate, and there is time to reach the fingers and
// come back. Pure and deterministic.
import { beatTime } from './tempo'
import type { HeroLevel } from './instruments'
import type { HeroSong } from './songs'
import type { SongStrike } from './notation'

const KNEE = 0
const FINGERS = 1
const PALM = 2

/** The quickest steady bounce asked for at each level, in seconds. */
export const SPOONS_PACE: Record<HeroLevel, number> = {
  easy: 0.36,
  medium: 0.165,
  hard: 0.11,
}
/** On hard, a burst of three may be this quick. */
export const SPOONS_BURST = 0.095
/** And a whole beat with nothing left out needs at least this between bounces. */
const SPOONS_RUN = 0.12
/** Time to swing from a bounce to the fingers, and back again. */
export const SPOONS_REACH = 0.18
/** After this long the next bounce starts on the knee again. */
const FRESH = 0.4

const near = (a: number, b: number) => Math.abs(a - b) < 0.02

export function songEnergy(song: HeroSong, beat: number): number {
  let energy = 0.5
  for (const scene of song.scenes) {
    if (scene.beat > beat + 0.01) break
    energy = scene.energy
  }
  return energy
}

/** What the band does in each beat: whether it plays, and whether it swings in thirds. */
function bandBeats(song: HeroSong) {
  const beats = Array.from({ length: Math.ceil(song.beats) }, () => ({
    plays: false,
    thirds: false,
    quarters: false,
  }))
  for (const event of song.events) {
    if (event.voice === 'crash' || event.voice === 'choir') continue
    const first = Math.floor(event.beat + 0.02)
    // A note held for ages is not a pulse to bounce along to.
    const last = Math.min(first + 2, event.beat + event.length - 0.05)
    for (let i = first; i <= last; i++) if (beats[i]) beats[i]!.plays = true
    const cell = beats[first]
    const part = event.beat - first
    if (!cell) continue
    if (near(part, 1 / 3) || near(part, 2 / 3)) cell.thirds = true
    if (near(part, 0.25) || near(part, 0.5) || near(part, 0.75))
      cell.quarters = true
  }
  return beats
}

/** Where the bounces fall in one beat, as parts of it. */
function cellFor(
  level: HeroLevel,
  seconds: number,
  energy: number,
  thirds: boolean,
  beat: number,
): readonly number[] {
  const pace = SPOONS_PACE[level]
  if (level === 'easy') return seconds >= pace || beat % 2 === 0 ? [0] : []
  if (thirds) {
    if (seconds / 3 < pace) return [0, 0.5]
    return level === 'medium' && energy < 0.3 ? [0, 2 / 3] : [0, 1 / 3, 2 / 3]
  }
  const inBar = beat % 4
  if (level === 'medium') {
    if (seconds / 2 < pace) return [0]
    return energy < 0.4 && inBar % 2 === 0 ? [0] : [0, 0.5]
  }
  const sixteenth = seconds / 4
  const bar = Math.floor(beat / 4)
  if (sixteenth >= pace) {
    if (energy < 0.25) return inBar === 3 ? [0, 0.5, 0.75] : [0, 0.5]
    if (energy < 0.5) return inBar % 2 ? [0, 0.5, 0.75] : [0, 0.5]
    // The gallop, and now and then a beat with nothing left out.
    const full = energy >= 0.85 ? inBar % 2 === 1 : bar % 2 === 1 && inBar === 3
    return full && sixteenth >= SPOONS_RUN
      ? [0, 0.25, 0.5, 0.75]
      : [0, 0.5, 0.75]
  }
  if (sixteenth >= SPOONS_BURST && energy >= 0.5 && inBar % 2 === 1)
    return [0, 0.5, 0.75]
  return seconds / 2 >= pace ? [0, 0.5] : [0]
}

/** The whole part, in beats, with its lanes. Easy has one lane, so any bounce counts. */
export function spoonsPart(song: HeroSong, level: HeroLevel): SongStrike[] {
  const time = (beat: number) => beatTime(song.tempo, beat)
  const written = song.strikes.slice().sort((a, b) => a.beat - b.beat)
  const asWritten = (beat: number) =>
    !!song.spoonsRest?.some(
      ([from, to]) => beat >= from - 0.01 && beat < to - 0.01,
    )
  const band = bandBeats(song)

  // Rakes stay where the song has its rolls. On hard, songs written for spoons
  // also flick the fingers where they are written.
  const reaches: SongStrike[] = []
  for (const strike of written) {
    const flick =
      level === 'hard' &&
      song.bestOn === 'spoons' &&
      strike.lane === FINGERS &&
      strike.length === 0
    if (!strike.length && !flick) continue
    const before = reaches[reaches.length - 1]
    const free = before
      ? time(strike.beat) - time(before.beat + before.length)
      : 1
    if (free < SPOONS_REACH * 2) continue
    reaches.push({ ...strike, lane: level === 'medium' ? KNEE : FINGERS })
  }
  // Elsewhere, a flick at the end of every other bar once things are lively.
  if (level === 'hard')
    for (let bar = 1; bar < song.beats / 4; bar += 2) {
      const beat = bar * 4 + 3
      if (asWritten(beat) || !band[beat]?.plays || songEnergy(song, beat) < 0.6)
        continue
      const clear = reaches.every(
        (r) =>
          time(r.beat) - time(beat) > 0.5 ||
          time(beat) - time(r.beat + r.length) > 0.5,
      )
      if (clear) reaches.push({ beat, lane: FINGERS, length: 0 })
    }
  reaches.sort((a, b) => a.beat - b.beat)

  const bounces: number[] = []
  for (let beat = 0; beat < song.beats; beat++) {
    if (asWritten(beat) || !band[beat]?.plays) continue
    const seconds = time(beat + 1) - time(beat)
    const { thirds, quarters } = band[beat]!
    for (const part of cellFor(
      level,
      seconds,
      songEnergy(song, beat),
      thirds && !quarters,
      beat,
    ))
      bounces.push(beat + part)
  }
  // The written strikes the bounces have not already covered: the silences.
  for (const strike of written)
    if (
      !strike.length &&
      !reaches.some((r) => near(r.beat, strike.beat)) &&
      (asWritten(strike.beat) || !band[Math.floor(strike.beat + 0.02)]?.plays)
    )
      bounces.push(strike.beat)
  bounces.sort((a, b) => a - b)

  const reach = level === 'easy' ? SPOONS_PACE.easy : SPOONS_REACH
  const quickest = level === 'hard' ? SPOONS_BURST : SPOONS_PACE[level]
  let kept = Number.NEGATIVE_INFINITY
  const free = bounces.filter((beat) => {
    const at = time(beat)
    if (at - kept < quickest - 0.005) return false
    const clear = reaches.every(
      (r) =>
        at < time(r.beat) - reach + 0.001 ||
        at > time(r.beat + r.length) + reach - 0.001,
    )
    if (clear) kept = at
    return clear
  })
  const part: SongStrike[] = [
    ...reaches,
    ...free.map((beat) => ({ beat, lane: KNEE, length: 0 })),
  ].sort((a, b) => a.beat - b.beat)

  if (level === 'easy') return part.map((strike) => ({ ...strike, lane: 1 }))
  let palm = false
  let last = Number.NEGATIVE_INFINITY
  return part.map((strike) => {
    if (time(strike.beat) - last > FRESH) palm = false
    last = time(strike.beat + strike.length)
    if (strike.lane === FINGERS) {
      palm = false
      return strike
    }
    const lane = palm ? PALM : KNEE
    palm = !palm
    return { ...strike, lane }
  })
}
