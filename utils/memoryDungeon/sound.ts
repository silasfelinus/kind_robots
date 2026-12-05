import {
  MEMORY_DISPLAY_DEFAULTS,
  sanitizeMemoryDisplay,
  type MemoryDisplaySettings,
} from './displaySettings'

type Scene = 'title' | 'briar' | 'shadow' | 'tide' | 'combat' | 'finale'
type Cue = 'match' | 'miss' | 'turn' | 'victory'

type Theme = {
  beat: number
  melody: readonly number[]
  bass: readonly number[]
}

export const MEMORY_THEMES: Record<Scene, Theme> = {
  title: {
    beat: 0.56,
    melody: [69, 76, 72, -1, 71, 67, 64, -1, 69, 74, 77, 76, 72, -1, 71, -1],
    bass: [45, 48, 41, 40],
  },
  briar: {
    beat: 0.48,
    melody: [62, 69, 65, 67, -1, 70, 69, -1, 65, 72, 70, 67, 64, -1, 62, -1],
    bass: [38, 43, 46, 45],
  },
  shadow: {
    beat: 0.72,
    melody: [60, -1, 66, -1, 63, 61, -1, -1, 59, -1, 65, 62, 60, -1, 54, -1],
    bass: [36, 42, 35, 41],
  },
  tide: {
    beat: 0.64,
    melody: [71, 74, 78, -1, 76, 73, 69, -1, 67, 71, 74, -1, 73, 69, 66, -1],
    bass: [47, 45, 43, 42],
  },
  combat: {
    beat: 0.25,
    melody: [57, 57, 64, 60, 57, 67, 65, -1, 55, 55, 62, 58, 55, 64, 61, -1],
    bass: [33, 41, 31, 40],
  },
  finale: {
    beat: 0.7,
    melody: [69, 72, 76, 81, 79, -1, 76, 74, 72, 77, 81, 84, 83, 79, 76, -1],
    bass: [45, 48, 41, 43],
  },
}

export const MEMORY_CUES: Record<Cue, readonly number[]> = {
  match: [72, 79, 84],
  miss: [57, 54],
  turn: [62],
  victory: [69, 72, 76, 81],
}

export class MemoryDungeonSound {
  private context: AudioContext | null = null
  private music: GainNode | null = null
  private effects: GainNode | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private prefs = { ...MEMORY_DISPLAY_DEFAULTS }
  private scene: Scene = 'title'
  private hidden = false
  private step = 0
  private nextAt = 0
  private voices = new Set<OscillatorNode>()

  async unlock(): Promise<boolean> {
    if (this.hidden || this.prefs.muted) return false
    try {
      if (!this.context) {
        if (typeof window === 'undefined') return false
        const Context =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        if (!Context) return false
        const context = new Context()
        this.context = context
        this.music = context.createGain()
        this.effects = context.createGain()
        this.music.connect(context.destination)
        this.effects.connect(context.destination)
        this.applyLevels()
      }
      const context = this.context
      if (context.state !== 'running') await context.resume()
      if (context !== this.context || context.state !== 'running') return false
      if (this.timer === null) {
        this.nextAt = context.currentTime
        this.timer = setInterval(() => this.tick(), 80)
      }
      return true
    } catch {
      this.dispose()
      return false
    }
  }

  setPrefs(prefs: MemoryDisplaySettings): void {
    this.prefs = sanitizeMemoryDisplay(prefs)
    this.applyLevels()
  }

  setScene(scene: Scene): void {
    if (scene === this.scene) return
    this.scene = scene
    this.step = 0
    this.nextAt = this.context?.currentTime ?? 0
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden
    this.applyLevels()
    if (hidden && this.context) void this.context.suspend().catch(() => {})
  }

  private applyLevels(): void {
    const silent = this.hidden || this.prefs.muted
    if (this.music) this.music.gain.value = silent ? 0 : this.prefs.musicVolume
    if (this.effects)
      this.effects.gain.value = silent ? 0 : this.prefs.effectsVolume
  }

  private note(
    bus: GainNode,
    midi: number,
    at: number,
    duration: number,
    peak: number,
    wave: OscillatorType,
  ): void {
    const context = this.context
    if (!context) return
    const voice = context.createOscillator()
    const envelope = context.createGain()
    voice.type = wave
    voice.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(peak, at + 0.02)
    envelope.gain.linearRampToValueAtTime(0, at + duration)
    voice.connect(envelope)
    envelope.connect(bus)
    this.voices.add(voice)
    voice.onended = () => {
      this.voices.delete(voice)
      voice.disconnect()
      envelope.disconnect()
    }
    voice.start(at)
    voice.stop(at + duration + 0.01)
  }

  private tick(): void {
    const context = this.context
    if (!context || !this.music || context.state !== 'running') return
    if (this.hidden || this.prefs.muted || !this.prefs.musicVolume) {
      this.nextAt = context.currentTime
      return
    }
    this.nextAt = Math.max(this.nextAt, context.currentTime)
    if (this.nextAt > context.currentTime + 0.12) return
    const theme = MEMORY_THEMES[this.scene]
    const midi = theme.melody[this.step]!
    if (midi >= 0)
      this.note(
        this.music,
        midi,
        this.nextAt,
        theme.beat * 0.9,
        0.1,
        'triangle',
      )
    if (this.step % 4 === 0)
      this.note(
        this.music,
        theme.bass[this.step / 4]!,
        this.nextAt,
        theme.beat * 3.6,
        0.08,
        'sine',
      )
    this.step = (this.step + 1) % theme.melody.length
    this.nextAt += theme.beat
  }

  play(cue: Cue): void {
    const context = this.context
    if (
      !context ||
      !this.effects ||
      context.state !== 'running' ||
      this.hidden ||
      this.prefs.muted ||
      !this.prefs.effectsVolume
    )
      return
    MEMORY_CUES[cue].forEach((midi, index) =>
      this.note(
        this.effects!,
        midi,
        context.currentTime + index * 0.08,
        0.2,
        0.12,
        'sine',
      ),
    )
  }

  dispose(): void {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    for (const voice of this.voices) {
      voice.onended = null
      voice.disconnect()
      try {
        voice.stop()
      } catch {
        // A scheduled voice may have ended before the context was closed.
      }
    }
    this.voices.clear()
    const context = this.context
    this.context = null
    this.music = null
    this.effects = null
    this.step = 0
    this.nextAt = 0
    if (context && context.state !== 'closed')
      void context.close().catch(() => {})
  }
}
