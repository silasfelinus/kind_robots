// Charts: what the player is asked to strike, in seconds, for one song, one
// level and one practice speed. Songs carry full-instrument strikes; easier
// levels keep the strong beats and fold the lanes together. A recording the
// player brings gets a chart from its own beats. Pure and deterministic.
import { lanesInPlay } from './instruments'
import type { HeroInstrumentId, HeroLevel } from './instruments'
import type { HeroSong } from './songs'
import type { SongStrike } from './notation'
import { spoonsPart, SPOONS_PACE } from './spoons-part'
import { beatTime } from './tempo'

export type HeroNote = {
  /** Seconds from the start of the song. */
  time: number
  lane: number
  /** Seconds of roll; 0 is a single strike. */
  roll: number
  /** The golden passage this note belongs to, or -1. */
  golden: number
}

export type HeroChart = {
  notes: HeroNote[]
  duration: number
  lanes: readonly number[]
  goldenCount: number
  longRest: boolean
  /** An extra clack this near a note, in seconds, is a ghost note: heard, and nothing lost. */
  ghosts?: number
}

/** How near a note an extra clack of the spoons still belongs to the run. */
const GHOSTS: Record<HeroLevel, number> = { easy: 1, medium: 0.6, hard: 0.2 }

/** Shortest wait between two strikes at each level, in beats. */
const SPACING: Record<HeroLevel, number> = { easy: 2, medium: 1, hard: 0 }
/** The same in a song that is meant to feel like too many. */
const RUSH: Record<HeroLevel, number> = { easy: 1, medium: 0.5, hard: 0 }

/** How strong a beat position is: the bar line first, then beats, then offbeats. */
function weight(beat: number, beatsPerBar: number): number {
  const inBar = beat - Math.floor(beat / beatsPerBar) * beatsPerBar
  if (inBar < 0.01) return 4
  if (Math.abs(inBar - Math.round(inBar)) > 0.01) return 0
  return Math.round(inBar) % 2 === 0 ? 3 : 2
}

/** Keeps the stronger of any two strikes that sit closer than the level allows. */
function thin(
  strikes: readonly SongStrike[],
  level: HeroLevel,
  beatsPerBar: number,
  rush = false,
): SongStrike[] {
  const gap = (rush ? RUSH : SPACING)[level]
  const kept: SongStrike[] = []
  for (const strike of strikes) {
    const offbeats = level === 'hard' || (rush && level === 'medium')
    if (!offbeats && weight(strike.beat, beatsPerBar) === 0) continue
    const last = kept[kept.length - 1]
    if (last && strike.beat - (last.beat + last.length) < gap - 0.01) {
      const stronger =
        weight(strike.beat, beatsPerBar) > weight(last.beat, beatsPerBar)
      if (stronger && last.length === 0) kept[kept.length - 1] = strike
      continue
    }
    kept.push(strike)
  }
  return kept
}

function foldLane(lane: number, level: HeroLevel, index: number): number {
  if (level === 'easy') return 1
  if (level === 'medium') return lane === 1 ? (index % 2 === 0 ? 0 : 2) : lane
  return lane
}

export function chartForSong(
  song: HeroSong,
  level: HeroLevel,
  speed = 1,
  instrument: HeroInstrumentId = 'triangle',
): HeroChart {
  const seconds = (beat: number) => beatTime(song.tempo, beat) / speed
  const byBeat = (a: SongStrike, b: SongStrike) => a.beat - b.beat
  const ordered = song.strikes.slice().sort(byBeat)
  const written = level === 'hard' ? undefined : song.charts?.[level]
  const spoons = instrument === 'spoons' && !song.longRest
  const played = spoons
    ? spoonsPart(song, level)
    : written
      ? written.slice().sort(byBeat)
      : thin(ordered, level, song.beatsPerBar, song.rush)
  const lanes = spoons
    ? played.map((strike) => strike.lane)
    : played.map((strike, i) => foldLane(strike.lane, level, i))
  const notes = played.map((strike, i) => ({
    time: seconds(strike.beat),
    lane: lanes[i]!,
    roll: strike.length
      ? seconds(strike.beat + strike.length) - seconds(strike.beat)
      : 0,
    golden: song.golden.findIndex(
      ([from, to]) => strike.beat >= from - 0.01 && strike.beat < to - 0.01,
    ),
  }))
  return {
    notes,
    duration: seconds(song.beats),
    lanes: lanesInPlay(level),
    goldenCount: song.golden.length,
    longRest: !!song.longRest,
    ghosts: spoons ? GHOSTS[level] : 0,
  }
}

export type BeatGrid = {
  /** Beat times in seconds, as heard in the recording. */
  beats: readonly number[]
  /** How strong the sound is halfway to the next beat, 0 to 1. */
  offbeats: readonly number[]
  duration: number
}

/** Beats in one golden passage, and how far apart they come. */
const GOLDEN_BEATS = 16
const GOLDEN_EVERY = 64

/**
 * A steady part for a recording: every other beat on easy, every beat on
 * medium, and on hard the offbeats the recording itself leans on. It is
 * worked out from the beat alone and knows nothing about the tune.
 */
export function chartForBeats(
  grid: BeatGrid,
  level: HeroLevel,
  options: {
    nudge?: number
    from?: number
    instrument?: HeroInstrumentId
  } = {},
): HeroChart {
  const { nudge = 0, from = 0, instrument = 'cowbell' } = options
  const spoons = instrument === 'spoons'
  const notes: HeroNote[] = []
  let golden = -1
  let palm = false
  let last = Number.NEGATIVE_INFINITY
  /** Spoons go down, up, down, up, and start again on the knee after a pause. */
  const bounce = (time: number, tag: number) => {
    if (time - last > 0.4) palm = false
    last = time
    const lane = level === 'easy' ? 1 : palm ? 2 : 0
    palm = !palm
    notes.push({ time, lane, roll: 0, golden: tag })
  }
  grid.beats.forEach((time, i) => {
    const start = time + nudge
    if (start < from || start < 0 || start > grid.duration - 0.3) return
    const inBar = i % 4
    const passage = i % GOLDEN_EVERY
    const isGolden = passage >= GOLDEN_EVERY - GOLDEN_BEATS
    if (isGolden && passage === GOLDEN_EVERY - GOLDEN_BEATS) golden++
    const tag = isGolden && golden >= 0 ? golden : -1
    if (spoons) {
      const gap = (grid.beats[i + 1] ?? time + 0.5) - time
      const pace = SPOONS_PACE[level]
      if (level === 'easy') {
        if (gap >= pace || inBar % 2 === 0) bounce(start, tag)
        return
      }
      bounce(start, tag)
      if (gap / 2 < pace || gap > 1.6) return
      if (level === 'hard' && inBar === 3 && i % 8 === 7) {
        // The end of every other bar goes to the fingers.
        notes.push({ time: start + gap / 2, lane: 1, roll: 0, golden: tag })
        palm = false
        return
      }
      const quick = level === 'hard' && gap / 4 >= pace
      if (quick && inBar === 1) bounce(start + gap / 4, tag)
      bounce(start + gap / 2, tag)
      if (quick && inBar !== 0) bounce(start + (gap * 3) / 4, tag)
      return
    }
    if (level === 'easy') {
      if (inBar % 2 === 0)
        notes.push({ time: start, lane: 1, roll: 0, golden: tag })
      return
    }
    const lane =
      level === 'medium'
        ? inBar < 2
          ? 0
          : 2
        : inBar === 0 && i % 16 === 0
          ? 2
          : inBar === 3 && i % 8 === 7
            ? 0
            : 1
    notes.push({ time: start, lane, roll: 0, golden: tag })
    const next = grid.beats[i + 1]
    if (
      level === 'hard' &&
      next !== undefined &&
      (grid.offbeats[i] ?? 0) > 0.72 &&
      i % 2 === 1
    )
      notes.push({
        time: (time + next) / 2 + nudge,
        lane: 0,
        roll: 0,
        golden: tag,
      })
  })
  return {
    notes,
    duration: grid.duration,
    lanes: lanesInPlay(level),
    goldenCount: golden + 1,
    longRest: false,
    ghosts: spoons ? GHOSTS[level] : 0,
  }
}
