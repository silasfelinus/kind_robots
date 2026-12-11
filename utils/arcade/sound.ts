// /utils/arcade/sound.ts
//
// Chiptune bleeps from WebAudio oscillators: no audio files to download. The
// AudioContext is only created after the first user gesture (browsers refuse
// to start one earlier). The arcade store persists the mute choice.
//
// Besides the shared presets a game can play its own notes (playNotes) and
// run one music loop (startMusic): a step sequencer written as note tokens,
// scheduled a little ahead of the clock and routed through a music gain so
// muting silences it at once.

export type ArcadeSoundName =
  | 'shoot'
  | 'pop'
  | 'boom'
  | 'pickup'
  | 'die'
  | 'start'
  | 'level'
  | 'extra'
  | 'blip'
  | 'warn'
  | 'zuzuSuccess'
  | 'zuzuDeath'
  | 'rainbowNova'
  | 'rainbowShield'
  | 'rainbowHurt'
  | 'rainbowPhase'
  | 'rainbowFork'
  | 'rainbowStinger'

export type Note = {
  freq: number
  to?: number
  dur: number
  type?: OscillatorType
  vol?: number
  at?: number
  noise?: boolean
  /** Seconds to swell in from silence (a gust, a wave), instead of starting at full level. */
  attack?: number
  /** A low-pass cutoff in hertz, softening the note (wind, water and rain under the music). */
  lowpass?: number
}

const PRESETS: Record<ArcadeSoundName, Note[]> = {
  shoot: [{ freq: 1200, to: 600, dur: 0.07, type: 'square', vol: 0.05 }],
  pop: [{ freq: 500, to: 120, dur: 0.12, type: 'triangle', vol: 0.12 }],
  boom: [{ freq: 200, dur: 0.35, noise: true, vol: 0.18 }],
  pickup: [
    { freq: 660, dur: 0.06, type: 'square', vol: 0.06 },
    { freq: 990, dur: 0.09, type: 'square', vol: 0.06, at: 0.06 },
  ],
  die: [{ freq: 600, to: 60, dur: 0.7, type: 'sawtooth', vol: 0.08 }],
  start: [
    { freq: 523, dur: 0.1, type: 'square', vol: 0.06 },
    { freq: 659, dur: 0.1, type: 'square', vol: 0.06, at: 0.1 },
    { freq: 784, dur: 0.1, type: 'square', vol: 0.06, at: 0.2 },
    { freq: 1047, dur: 0.2, type: 'square', vol: 0.06, at: 0.3 },
  ],
  level: [
    { freq: 784, dur: 0.08, type: 'triangle', vol: 0.1 },
    { freq: 988, dur: 0.08, type: 'triangle', vol: 0.1, at: 0.09 },
    { freq: 1319, dur: 0.18, type: 'triangle', vol: 0.1, at: 0.18 },
  ],
  extra: [
    { freq: 1047, dur: 0.08, type: 'square', vol: 0.06 },
    { freq: 1319, dur: 0.08, type: 'square', vol: 0.06, at: 0.08 },
    { freq: 1568, dur: 0.08, type: 'square', vol: 0.06, at: 0.16 },
    { freq: 2093, dur: 0.16, type: 'square', vol: 0.06, at: 0.24 },
  ],
  blip: [{ freq: 880, dur: 0.04, type: 'square', vol: 0.04 }],
  warn: [{ freq: 220, to: 330, dur: 0.15, type: 'square', vol: 0.05 }],
  // zuzu-lair/t-008: weird-west stingers for the quick-time player.
  // Success: a bright spur jingle rising to a held twang.
  zuzuSuccess: [
    { freq: 1760, dur: 0.05, type: 'triangle', vol: 0.07 },
    { freq: 2349, dur: 0.05, type: 'triangle', vol: 0.07, at: 0.05 },
    { freq: 392, dur: 0.1, type: 'sawtooth', vol: 0.06, at: 0.1 },
    { freq: 494, dur: 0.1, type: 'sawtooth', vol: 0.06, at: 0.2 },
    { freq: 587, dur: 0.3, type: 'sawtooth', vol: 0.07, at: 0.3 },
  ],
  // Death: a gunshot crack, then a sour trombone slide down.
  // Rainbow Bullet Hell Space Princess (t-012): its own cues for a super, a shield taking a hit, a lost life,
  // a boss changing phase, a route fork being taken, and an ending's route stinger.
  rainbowNova: [
    { freq: 392, to: 1568, dur: 0.35, type: 'sawtooth', vol: 0.05 },
    { freq: 1047, dur: 0.12, type: 'triangle', vol: 0.07, at: 0.12 },
    { freq: 1319, dur: 0.12, type: 'triangle', vol: 0.07, at: 0.2 },
    { freq: 1568, dur: 0.3, type: 'triangle', vol: 0.08, at: 0.28 },
  ],
  rainbowShield: [
    { freq: 1760, to: 1320, dur: 0.12, type: 'triangle', vol: 0.07 },
    { freq: 2637, dur: 0.08, type: 'sine', vol: 0.05, at: 0.04 },
  ],
  rainbowHurt: [
    { freq: 300, dur: 0.1, noise: true, vol: 0.12 },
    { freq: 523, to: 196, dur: 0.4, type: 'sawtooth', vol: 0.07, at: 0.05 },
  ],
  rainbowPhase: [
    { freq: 147, to: 110, dur: 0.45, type: 'square', vol: 0.06 },
    { freq: 294, dur: 0.12, type: 'square', vol: 0.05, at: 0.3 },
    { freq: 311, dur: 0.25, type: 'square', vol: 0.05, at: 0.42 },
  ],
  rainbowFork: [
    { freq: 659, dur: 0.1, type: 'triangle', vol: 0.07 },
    { freq: 831, dur: 0.1, type: 'triangle', vol: 0.07, at: 0.1 },
    { freq: 988, dur: 0.1, type: 'triangle', vol: 0.07, at: 0.2 },
    { freq: 1319, dur: 0.35, type: 'triangle', vol: 0.08, at: 0.3 },
  ],
  rainbowStinger: [
    { freq: 523, dur: 0.18, type: 'square', vol: 0.06 },
    { freq: 784, dur: 0.18, type: 'square', vol: 0.06, at: 0.18 },
    { freq: 1047, dur: 0.18, type: 'square', vol: 0.06, at: 0.36 },
    { freq: 1568, dur: 0.6, type: 'triangle', vol: 0.08, at: 0.54 },
  ],
  zuzuDeath: [
    { freq: 400, dur: 0.12, noise: true, vol: 0.2 },
    { freq: 392, to: 262, dur: 0.25, type: 'sawtooth', vol: 0.07, at: 0.2 },
    { freq: 370, to: 247, dur: 0.25, type: 'sawtooth', vol: 0.07, at: 0.45 },
    { freq: 349, to: 110, dur: 0.6, type: 'sawtooth', vol: 0.08, at: 0.7 },
  ],
}

// ---------------------------------------------------------------- music

/**
 * One voice of a loop: whitespace-separated step tokens, one per step. A note
 * (`A4`, `C#5`, `Bb2`) starts on its step, `-` holds the previous note one
 * more step, `.` rests; on a `noise` track `x` is a hit.
 */
export type LoopTrack = {
  steps: string
  type?: OscillatorType
  vol?: number
  noise?: boolean
}

export type MusicLoop = {
  bpm: number
  /** Steps per beat (2 = eighth notes). */
  stepsPerBeat?: number
  tracks: LoopTrack[]
  /**
   * A recorded rendition of this loop (a static file and the seconds it loops between). The soundtrack mixer
   * plays it once it has loaded, and falls back to these tracks if it cannot.
   */
  recorded?: RecordedLoop
  /**
   * A cue written for a moment the soundtrack scenes do not cover (a finale, the credits): the mixer
   * plays this loop itself rather than the scene's recording.
   */
  ownScore?: boolean
}

export type RecordedLoop = {
  src: string
  loopStart?: number
  loopEnd?: number
}

export type LoopNote = {
  /** Step the note starts on. */
  step: number
  /** Steps it lasts (the note and its holds). */
  steps: number
  freq: number
  type: OscillatorType
  vol: number
  noise: boolean
}

export type ParsedLoop = {
  /** Seconds per step. */
  stepDur: number
  /** Steps in the loop (the longest track). */
  length: number
  notes: LoopNote[]
}

const SEMITONES: Record<string, number> = {
  C: -9,
  D: -7,
  E: -5,
  F: -4,
  G: -2,
  A: 0,
  B: 2,
}

/** A note name as hertz (A4 = 440), or null if it isn't one. */
export function noteFreq(name: string): number | null {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name)
  if (!m) return null
  const semis =
    SEMITONES[m[1]!]! +
    (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) +
    (Number(m[3]) - 4) * 12
  return 440 * Math.pow(2, semis / 12)
}

/** A loop's tokens as timed notes; throws on a token that is not a note, `-`, `.` or `x`. */
/**
 * A game's `music`, if it really is a MusicLoop: anything else (a method of
 * the same name, a half-built object) is no music, never a crash. The Kind
 * Pinball runtime's private music() method once reached startMusic this way
 * and froze the cabinet on the first tick of play.
 */
export function asMusicLoop(value: unknown): MusicLoop | null {
  if (!value || typeof value !== 'object') return null
  const loop = value as Partial<MusicLoop>
  return typeof loop.bpm === 'number' && Array.isArray(loop.tracks)
    ? (loop as MusicLoop)
    : null
}

export function parseLoop(loop: MusicLoop): ParsedLoop {
  const stepDur = 60 / loop.bpm / (loop.stepsPerBeat ?? 2)
  const notes: LoopNote[] = []
  let length = 0
  for (const track of loop.tracks) {
    const tokens = track.steps.trim().split(/\s+/)
    length = Math.max(length, tokens.length)
    let current: LoopNote | null = null
    tokens.forEach((token, step) => {
      if (token === '-') {
        if (current) current.steps += 1
        return
      }
      current = null
      if (token === '.') return
      const freq = track.noise ? (token === 'x' ? 1 : null) : noteFreq(token)
      if (freq === null) throw new Error(`music: bad step token ${token}`)
      current = {
        step,
        steps: 1,
        freq,
        type: track.type ?? 'square',
        vol: track.vol ?? 0.04,
        noise: track.noise === true,
      }
      notes.push(current)
    })
  }
  return { stepDur, length, notes }
}

/**
 * The notes of a looping `parsed` that start in [from, to) seconds after the
 * loop began, with their start times: what to schedule for that window.
 */
export function loopNotesBetween(
  parsed: ParsedLoop,
  from: number,
  to: number,
): Array<{ note: LoopNote; time: number }> {
  const out: Array<{ note: LoopNote; time: number }> = []
  const period = parsed.length * parsed.stepDur
  if (period <= 0 || to <= from) return out
  const first = Math.floor(from / period)
  const last = Math.floor((to - 1e-9) / period)
  for (let lap = first; lap <= last; lap += 1) {
    for (const note of parsed.notes) {
      const time = lap * period + note.step * parsed.stepDur
      if (time >= from && time < to) out.push({ note, time })
    }
  }
  return out.sort((a, b) => a.time - b.time)
}

/** How far ahead the music is scheduled, and how often the scheduler wakes. */
const MUSIC_AHEAD = 0.3
const MUSIC_TICK_MS = 100

/** A preset's loudest note level (its gain at onset, before the decay). */
export function presetPeak(name: ArcadeSoundName): number {
  return PRESETS[name].reduce(
    (peak, note) => Math.max(peak, note.vol ?? 0.08),
    0,
  )
}

/** Seconds a preset sounds for, from its first note to the end of its last. */
export function presetSeconds(name: ArcadeSoundName): number {
  return PRESETS[name].reduce(
    (end, note) => Math.max(end, (note.at ?? 0) + note.dur),
    0,
  )
}

export function clampVolume(value: unknown, fallback = 1): number {
  const volume = Number(value)
  if (!Number.isFinite(volume)) return fallback
  return Math.max(0, Math.min(1, volume))
}

export type ArcadeSound = {
  play: (name: ArcadeSoundName) => void
  /** Play a game's own sound. */
  playNotes: (notes: Note[]) => void
  /** Start looping `loop` (replacing any loop playing); it waits for unlock. */
  startMusic: (loop: MusicLoop) => void
  stopMusic: () => void
  unlock: () => void
  readonly muted: boolean
  setMuted: (muted: boolean) => void
  /** Level of everything this object plays through its own output, 0..1. */
  setVolume: (volume: number) => void
  /** The context once a gesture has created it; never creates one. */
  context: () => AudioContext | null
  /** Send the oscillator music through `node` instead of the shared output. */
  routeMusic: (node: AudioNode | null) => void
  dispose: () => void
}

export function createArcadeSound(startMuted = false): ArcadeSound {
  let ctx: AudioContext | null = null
  let muted = startMuted
  let volume = 1
  let master: GainNode | null = null
  let musicRoute: AudioNode | null = null
  let musicGain: GainNode | null = null

  const output = (audio: AudioContext): AudioNode => {
    if (!master) {
      master = audio.createGain()
      master.gain.value = volume
      master.connect(audio.destination)
    }
    return master
  }
  let music: {
    parsed: ParsedLoop
    started: number | null
    until: number
  } | null = null
  let timer: ReturnType<typeof setInterval> | null = null

  const schedule = () => {
    if (!ctx || !music || ctx.state !== 'running') return
    if (!musicGain) {
      musicGain = ctx.createGain()
      musicGain.gain.value = muted ? 0 : 1
      musicGain.connect(musicRoute ?? output(ctx))
    }
    const now = ctx.currentTime
    if (music.started === null) {
      music.started = now + 0.05
      music.until = 0
    }
    const from = Math.max(music.until, now - music.started)
    const to = now - music.started + MUSIC_AHEAD
    for (const { note, time } of loopNotesBetween(music.parsed, from, to)) {
      voice(
        ctx,
        {
          freq: note.freq,
          dur: note.steps * music.parsed.stepDur * 0.95,
          type: note.type,
          vol: note.vol,
          noise: note.noise,
          at: music.started + time - now,
        },
        musicGain,
      )
    }
    music.until = Math.max(music.until, to)
  }

  const unlock = () => {
    if (ctx || typeof window === 'undefined') {
      if (ctx && ctx.state !== 'running' && ctx.state !== 'closed')
        void ctx.resume()
      return
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) return
    ctx = new Ctor()
  }

  function voice(
    audio: AudioContext,
    note: Note,
    out: AudioNode = output(audio),
  ) {
    const start = audio.currentTime + Math.max(0, note.at ?? 0)
    const gain = audio.createGain()
    const vol = note.vol ?? 0.08
    const attack = Math.min(note.attack ?? 0, note.dur * 0.9)
    if (attack > 0) {
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(vol, start + attack)
    } else gain.gain.setValueAtTime(vol, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur)
    gain.connect(out)
    let into: AudioNode = gain
    if (note.lowpass) {
      const filter = audio.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(note.lowpass, start)
      filter.connect(gain)
      into = filter
    }
    if (note.noise) {
      const length = Math.max(1, Math.floor(audio.sampleRate * note.dur))
      const buffer = audio.createBuffer(1, length, audio.sampleRate)
      const data = buffer.getChannelData(0)
      // A swelling note keeps its noise level; the envelope shapes it instead.
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (attack > 0 ? 1 : 1 - i / length)
      }
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(into)
      source.start(start)
      return
    }
    const osc = audio.createOscillator()
    osc.type = note.type ?? 'square'
    osc.frequency.setValueAtTime(note.freq, start)
    if (note.to) {
      osc.frequency.exponentialRampToValueAtTime(note.to, start + note.dur)
    }
    osc.connect(into)
    osc.start(start)
    osc.stop(start + note.dur + 0.02)
  }

  const stopMusic = () => {
    if (timer) clearInterval(timer)
    timer = null
    music = null
    // Notes already scheduled are cut by dropping the gain they play through.
    musicGain?.disconnect()
    musicGain = null
  }

  return {
    play(name) {
      if (muted || !ctx || ctx.state !== 'running') return
      for (const note of PRESETS[name]) voice(ctx, note)
    },
    playNotes(notes) {
      if (muted || !ctx || ctx.state !== 'running') return
      for (const note of notes) voice(ctx, note)
    },
    startMusic(loop) {
      stopMusic()
      music = { parsed: parseLoop(loop), started: null, until: 0 }
      if (typeof setInterval === 'undefined') return
      timer = setInterval(schedule, MUSIC_TICK_MS)
      schedule()
    },
    stopMusic,
    unlock,
    get muted() {
      return muted
    },
    setMuted(next) {
      muted = next
      if (musicGain) musicGain.gain.value = muted ? 0 : 1
    },
    setVolume(next) {
      volume = clampVolume(next, volume)
      if (master) master.gain.value = volume
    },
    context: () => ctx,
    routeMusic(node) {
      musicRoute = node
      if (musicGain && ctx) {
        musicGain.disconnect()
        musicGain.connect(musicRoute ?? output(ctx))
      }
    },
    dispose() {
      stopMusic()
      master?.disconnect()
      master = null
      musicRoute = null
      void ctx?.close()
      ctx = null
    },
  }
}
