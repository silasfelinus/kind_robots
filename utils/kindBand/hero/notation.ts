// A small shorthand for writing songs as text, so an arrangement can be read
// and changed without a sequencer. Pure.
//
// A tune is notes separated by spaces: `C4 D4:2 r F#4+A4:4`. A number after
// the colon is the length in units, `r` rests, `+` stacks a chord and `|` is
// only for reading. A strike line is one word a bar; its letters divide the
// bar evenly: `l`, `b`, `r` strike the left lane, the middle one and the
// right, `~` stretches the strike before it into a roll, `.` waits.

export type SongVoice =
  | 'strings'
  | 'pizz'
  | 'reed'
  | 'flute'
  | 'brass'
  | 'choir'
  | 'bass'
  | 'clav'
  | 'guitar'
  | 'lead'
  | 'banjo'
  | 'squeeze'
  | 'timpani'
  | 'bell'

export type DrumVoiceId =
  'kick' | 'snare' | 'hat' | 'crash' | 'tom' | 'clap' | 'gran' | 'cannon'

export type SongEvent = {
  beat: number
  voice: SongVoice | DrumVoiceId
  /** MIDI note; drums ignore it. */
  midi: number
  /** Length in beats. */
  length: number
  velocity: number
}

export type SongStrike = { beat: number; lane: number; length: number }

const STEPS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

/** `C4` is 60; `#` and `b` as written. */
export function midiOf(name: string): number {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name)
  if (!match) throw new Error(`Not a note: ${name}`)
  const shift = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0
  return 12 * (Number(match[3]) + 1) + STEPS[match[1]!]! + shift
}

export type TuneOptions = {
  velocity?: number
  /** Beats in one unit; an eighth note by default. */
  unit?: number
  /** Semitones up or down. */
  transpose?: number
  /** Part of each note that sounds: 1 is legato, 0.5 is short. */
  gate?: number
}

export function tune(
  voice: SongVoice,
  start: number,
  text: string,
  options: TuneOptions = {},
): SongEvent[] {
  const { velocity = 0.7, unit = 0.5, transpose = 0, gate = 0.92 } = options
  const events: SongEvent[] = []
  let beat = start
  for (const token of text.split(/\s+/)) {
    if (!token || token === '|') continue
    const [names, units] = token.split(':') as [string, string?]
    const length = (units ? Number(units) : 1) * unit
    if (names !== 'r')
      for (const name of names.split('+'))
        events.push({
          beat,
          voice,
          midi: midiOf(name) + transpose,
          length: length * gate,
          velocity,
        })
    beat += length
  }
  return events
}

/** How many beats a tune lasts, for checking that parts line up. */
export function tuneBeats(text: string, unit = 0.5): number {
  let units = 0
  for (const token of text.split(/\s+/)) {
    if (!token || token === '|') continue
    units += Number(token.split(':')[1] ?? 1)
  }
  return units * unit
}

/** A drum line: one word a bar, `x` loud, `o` soft, repeated for `bars` bars. */
export function beat(
  voice: DrumVoiceId | 'timpani',
  startBar: number,
  bars: number,
  text: string,
  velocity = 0.8,
  beatsPerBar = 4,
  midi = 45,
): SongEvent[] {
  const words = text.split(/\s+/).filter(Boolean)
  const events: SongEvent[] = []
  for (let bar = 0; bar < bars; bar++) {
    const word = words[bar % words.length]!
    for (let i = 0; i < word.length; i++) {
      if (word[i] === '.') continue
      events.push({
        beat: (startBar + bar) * beatsPerBar + (i * beatsPerBar) / word.length,
        voice,
        midi,
        length: beatsPerBar / word.length,
        velocity: word[i] === 'o' ? velocity * 0.55 : velocity,
      })
    }
  }
  return events
}

const LANE_LETTERS = 'lbr'

export function strikes(
  startBar: number,
  text: string,
  beatsPerBar = 4,
): SongStrike[] {
  const out: SongStrike[] = []
  text
    .split(/\s+/)
    .filter((word) => word && word !== '|')
    .forEach((word, bar) => {
      const slot = beatsPerBar / word.length
      for (let i = 0; i < word.length; i++) {
        const lane = LANE_LETTERS.indexOf(word[i]!)
        if (lane < 0) continue
        let end = i + 1
        while (word[end] === '~') end++
        out.push({
          beat: (startBar + bar) * beatsPerBar + i * slot,
          lane,
          length: end > i + 1 ? (end - i) * slot : 0,
        })
      }
    })
  return out
}
