/**
 * Shared gesture-unlocked WebAudio engine for games with a looping mood score
 * and short cue stings. Each game keeps its own themes, cue notes and voicing;
 * this file owns only the plumbing: buses, mix, clock, visibility and voices.
 * SSR and Node tests stay silent because nothing touches WebAudio until unlock.
 */

export type AudioMix = {
  master: number
  music: number
  effects: number
  muted: boolean
}

export const REST = -1

export const midiHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const level = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : fallback

export function parseAudioMix(
  raw: unknown,
  defaults: Readonly<AudioMix>,
): AudioMix {
  let value = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw)
    } catch {
      value = null
    }
  }
  const record =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  return {
    master: level(record.master, defaults.master),
    music: level(record.music, defaults.music),
    effects: level(record.effects, defaults.effects),
    muted: typeof record.muted === 'boolean' ? record.muted : defaults.muted,
  }
}

type Voice = { gain: GainNode; bus: GainNode }

export abstract class MoodScoreSound<Mood extends string, Cue extends string> {
  protected context: AudioContext | null = null
  protected master: GainNode | null = null
  protected music: GainNode | null = null
  protected effects: GainNode | null = null
  protected mix: AudioMix
  protected mood: Mood
  protected enabled = true
  private hidden = false
  private step = 0
  private nextStep = 0
  private timer: ReturnType<typeof setInterval> | null = null
  private voices = new Map<AudioScheduledSourceNode, Voice>()

  constructor(
    private readonly defaults: Readonly<AudioMix>,
    initialMood: Mood,
    private readonly cueGap: number,
  ) {
    this.mix = { ...defaults }
    this.mood = initialMood
  }

  protected abstract bpm(): number
  protected abstract scheduleStep(
    at: number,
    step: number,
    stepSeconds: number,
    music: GainNode,
  ): void
  protected abstract playCue(cue: Cue, at: number, effects: GainNode): void
  protected onUnlock(_context: AudioContext): void {}
  protected onDispose(): void {}
  protected applyExtraMix(_at: number): void {}

  get unlocked(): boolean {
    return this.context !== null
  }

  unlock(): boolean {
    if (typeof window === 'undefined') return false
    if (!this.context) {
      const Context =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!Context) return false
      try {
        this.context = new Context()
      } catch {
        return false
      }
      const context = this.context
      this.master = context.createGain()
      this.music = context.createGain()
      this.effects = context.createGain()
      this.music.connect(this.master)
      this.effects.connect(this.master)
      this.master.connect(context.destination)
      this.onUnlock(context)
      this.applyMix()
      this.resetClock()
      this.timer = setInterval(() => this.pump(), 60)
    }
    if (!this.hidden && this.context.state !== 'running') {
      this.cancelVoices()
      this.resetClock()
      void this.context.resume().catch(() => {})
    }
    return true
  }

  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return
    this.enabled = enabled
    this.cancelVoices()
    this.resetClock()
    this.applyMix()
  }

  setMix(mix: AudioMix): void {
    const musicWasAudible = this.canPlayMusic()
    this.mix = parseAudioMix(mix, this.defaults)
    if (this.mix.muted || this.mix.master === 0) this.cancelVoices()
    else {
      if (this.music && this.mix.music === 0) this.cancelVoices(this.music)
      if (this.effects && this.mix.effects === 0)
        this.cancelVoices(this.effects)
    }
    if (musicWasAudible !== this.canPlayMusic()) this.resetClock()
    this.applyMix()
  }

  setMood(mood: Mood): void {
    if (this.mood === mood) return
    this.mood = mood
    this.step = 0
    if (this.music) this.cancelVoices(this.music)
    this.resetClock()
    this.applyMix()
  }

  play(cues: readonly Cue[]): void {
    const context = this.context
    const effects = this.effects
    if (
      !context ||
      !effects ||
      this.hidden ||
      !this.enabled ||
      this.mix.muted ||
      this.mix.master === 0 ||
      this.mix.effects === 0 ||
      context.state !== 'running'
    )
      return
    for (const [index, cue] of cues.slice(0, 3).entries())
      this.playCue(
        cue,
        context.currentTime + 0.02 + index * this.cueGap,
        effects,
      )
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden
    if (!this.context) return
    this.cancelVoices()
    this.resetClock()
    if (hidden) void this.context.suspend().catch(() => {})
    else void this.context.resume().catch(() => {})
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.cancelVoices()
    this.onDispose()
    if (this.context) void this.context.close().catch(() => {})
    this.context = null
    this.master = null
    this.music = null
    this.effects = null
    this.step = 0
    this.nextStep = 0
  }

  protected note(
    midi: number,
    at: number,
    length: number,
    loudness: number,
    bus: GainNode,
    type: OscillatorType,
    vibrato = 0,
  ): void {
    const context = this.context
    if (!context) return
    const tone = context.createOscillator()
    const gain = context.createGain()
    tone.type = type
    tone.frequency.setValueAtTime(midiHz(midi), at)
    if (vibrato)
      tone.frequency.linearRampToValueAtTime(
        midiHz(midi) * (1 + vibrato / 1000),
        at + length,
      )
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(
      Math.max(loudness, 0.001),
      at + 0.018,
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    tone.connect(gain)
    gain.connect(bus)
    this.track(tone, gain, bus)
    tone.start(at)
    tone.stop(at + length + 0.03)
  }

  /** A note with a linear attack and release, for the gentler scores. */
  protected softNote(
    midi: number,
    at: number,
    length: number,
    peak: number,
    bus: GainNode,
    type: OscillatorType,
  ): void {
    const context = this.context
    if (!context) return
    const tone = context.createOscillator()
    const gain = context.createGain()
    tone.type = type
    tone.frequency.value = midiHz(midi)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(peak, at + 0.02)
    gain.gain.linearRampToValueAtTime(0, at + length)
    tone.connect(gain)
    gain.connect(bus)
    this.track(tone, gain, bus)
    tone.start(at)
    tone.stop(at + length + 0.01)
  }

  protected track(
    source: AudioScheduledSourceNode,
    gain: GainNode,
    bus: GainNode,
  ): void {
    this.voices.set(source, { gain, bus })
    source.onended = () => {
      if (!this.voices.delete(source)) return
      source.disconnect()
      gain.disconnect()
    }
  }

  private canPlayMusic(): boolean {
    return (
      this.enabled &&
      !this.mix.muted &&
      this.mix.master > 0 &&
      this.mix.music > 0
    )
  }

  private resetClock(): void {
    if (this.context) this.nextStep = this.context.currentTime + 0.05
  }

  private cancelVoices(bus?: GainNode): void {
    for (const [source, voice] of this.voices) {
      if (bus && voice.bus !== bus) continue
      this.voices.delete(source)
      source.onended = null
      try {
        source.stop()
      } catch {
        // Already stopped.
      }
      source.disconnect()
      voice.gain.disconnect()
    }
  }

  private applyMix(): void {
    if (!this.context || !this.master || !this.music || !this.effects) return
    const at = this.context.currentTime
    this.master.gain.setTargetAtTime(
      this.mix.muted || !this.enabled ? 0 : this.mix.master,
      at,
      0.04,
    )
    this.music.gain.setTargetAtTime(this.mix.music, at, 0.04)
    this.effects.gain.setTargetAtTime(this.mix.effects, at, 0.04)
    this.applyExtraMix(at)
  }

  private pump(): void {
    const context = this.context
    const music = this.music
    if (
      !context ||
      !music ||
      this.hidden ||
      !this.canPlayMusic() ||
      context.state !== 'running'
    ) {
      if (context && context.state !== 'running') {
        this.cancelVoices()
        this.resetClock()
      }
      return
    }
    const stepSeconds = 60 / this.bpm() / 4
    if (this.nextStep < context.currentTime - 0.3) this.resetClock()
    while (this.nextStep < context.currentTime + 0.25) {
      this.scheduleStep(this.nextStep, this.step, stepSeconds, music)
      this.step++
      this.nextStep += stepSeconds
    }
  }
}

export type ChordLoopTheme = {
  bpm: number
  chords: readonly (readonly number[])[]
  lead: readonly number[]
  energy: number
}

type Part = { wave: OscillatorType; steps: number; level: number }

export type ChordLoopVoicing = {
  pad: Part
  bass: Part
  lead: Part
  kick: {
    notes: readonly [number, number]
    wave: OscillatorType
    level: number
  }
  cue: {
    wave: OscillatorType
    gap: number
    spacing: number
    length: number
    level: number
  }
}

export type ChordLoopScore<Mood extends string, Cue extends string> = {
  themes: Record<Mood, ChordLoopTheme>
  cueNotes: Record<Cue, readonly number[]>
  voicing: ChordLoopVoicing
  defaults: Readonly<AudioMix>
  initialMood: Mood
}

export class ChordLoopSound<
  Mood extends string,
  Cue extends string,
> extends MoodScoreSound<Mood, Cue> {
  constructor(private readonly score: ChordLoopScore<Mood, Cue>) {
    super(score.defaults, score.initialMood, score.voicing.cue.gap)
  }

  protected bpm(): number {
    return this.score.themes[this.mood].bpm
  }

  protected scheduleStep(
    at: number,
    step: number,
    stepSeconds: number,
    music: GainNode,
  ): void {
    const theme = this.score.themes[this.mood]
    const { pad, bass, lead, kick } = this.score.voicing
    const beat = step % 16
    const chord = theme.chords[Math.floor((step % 64) / 16)]!
    if (beat === 0)
      chord.forEach((pitch) =>
        this.note(
          pitch,
          at,
          stepSeconds * pad.steps,
          pad.level * theme.energy,
          music,
          pad.wave,
        ),
      )
    if (beat % 4 === 0)
      this.note(
        chord[0]! - 12,
        at,
        stepSeconds * bass.steps,
        bass.level * theme.energy,
        music,
        bass.wave,
      )
    const melody = theme.lead[beat]
    if (melody !== undefined && melody !== REST)
      this.note(
        melody,
        at,
        stepSeconds * lead.steps,
        lead.level * theme.energy,
        music,
        lead.wave,
      )
    if (beat === 0 || beat === 8)
      this.note(
        kick.notes[beat === 0 ? 0 : 1],
        at,
        0.08,
        kick.level * theme.energy,
        music,
        kick.wave,
      )
  }

  protected playCue(cue: Cue, at: number, effects: GainNode): void {
    const { wave, spacing, length, level } = this.score.voicing.cue
    this.score.cueNotes[cue]?.forEach((note, part) =>
      this.note(note, at + part * spacing, length, level, effects, wave),
    )
  }
}
