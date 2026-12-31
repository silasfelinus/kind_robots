// Every sound in the laboratory, made on the spot: glass, bubbles, and a slow
// music that gains a voice each time an alcove fills up.
export type LabSound =
  | 'lift'
  | 'set'
  | 'plop'
  | 'discovery'
  | 'recipe'
  | 'again'
  | 'nothing'
  | 'smash'
  | 'page'
  | 'hint'
  | 'badge'

const CHORDS = [
  [45, 52, 57, 60, 64],
  [41, 48, 57, 60, 65],
  [48, 52, 55, 60, 67],
  [43, 50, 55, 59, 62],
]
const CHORD_SECONDS = 9
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

interface Voice {
  from: number
  to?: number
  seconds: number
  loud: number
  wave?: OscillatorType
  after?: number
  attack?: number
}

export class LabSounds {
  private context: AudioContext | null = null
  private effects: GainNode | null = null
  private music: GainNode | null = null
  private hiss: AudioBuffer | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private bar = 0
  private levels = { music: 0, effects: 0 }
  /** 0 to 10 finished alcoves. */
  layers = 0

  /** Browsers only allow sound after a tap, so the first tap calls this. */
  wake() {
    if (typeof window === 'undefined' || !window.AudioContext) return
    if (!this.context) {
      const context = new AudioContext()
      this.context = context
      this.effects = context.createGain()
      this.music = context.createGain()
      const soften = context.createBiquadFilter()
      soften.type = 'lowpass'
      soften.frequency.value = 1500
      this.music.connect(soften).connect(context.destination)
      this.effects.connect(context.destination)
      this.hiss = context.createBuffer(
        1,
        context.sampleRate,
        context.sampleRate,
      )
      const data = this.hiss.getChannelData(0)
      for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1
      this.level(this.levels.music, this.levels.effects)
    }
    if (this.context.state === 'suspended') void this.context.resume()
    if (!this.timer && this.levels.music > 0) {
      this.phrase()
      this.timer = setInterval(() => this.phrase(), CHORD_SECONDS * 1000)
    }
  }

  level(music: number, effects: number) {
    this.levels = { music, effects }
    const { context } = this
    if (!context || !this.effects || !this.music) return
    this.effects.gain.setTargetAtTime(effects * 0.7, context.currentTime, 0.03)
    this.music.gain.setTargetAtTime(music * 0.32, context.currentTime, 0.2)
    if (music > 0 && !this.timer) this.wake()
  }

  /** Hidden tabs are silent. */
  hush() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    void this.context?.suspend()
  }

  close() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    void this.context?.close()
    this.context = null
  }

  private voice(voice: Voice, out = this.effects) {
    const { context } = this
    if (!context || !out) return
    const start = context.currentTime + (voice.after ?? 0)
    const end = start + voice.seconds
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = voice.wave ?? 'sine'
    oscillator.frequency.setValueAtTime(voice.from, start)
    if (voice.to)
      oscillator.frequency.exponentialRampToValueAtTime(voice.to, end)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(
      voice.loud,
      start + (voice.attack ?? 0.006),
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, end)
    oscillator.connect(gain).connect(out)
    oscillator.start(start)
    oscillator.stop(end + 0.05)
  }

  private rush(pitch: number, seconds: number, loud: number, after = 0) {
    const { context, hiss, effects } = this
    if (!context || !hiss || !effects) return
    const start = context.currentTime + after
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = hiss
    filter.type = 'bandpass'
    filter.frequency.value = pitch
    filter.Q.value = 0.8
    gain.gain.setValueAtTime(loud, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
    source.connect(filter).connect(gain).connect(effects)
    source.start(start, Math.random() * 0.4, seconds)
  }

  /** A struck glass: a few tones that do not quite agree. */
  private glass(pitch: number, loud: number, seconds: number, after = 0) {
    for (const [ratio, share] of [
      [1, 1],
      [2.76, 0.45],
      [5.4, 0.2],
    ] as const)
      this.voice({
        from: pitch * ratio,
        seconds: seconds / Math.sqrt(ratio),
        loud: loud * share,
        after,
      })
  }

  play(sound: LabSound) {
    const vary = 0.94 + Math.random() * 0.12
    switch (sound) {
      case 'lift':
        return this.glass(1250 * vary, 0.12, 0.35)
      case 'set':
        return this.glass(820 * vary, 0.12, 0.28)
      case 'plop':
        this.voice({ from: 210 * vary, to: 620, seconds: 0.16, loud: 0.3 })
        this.voice({
          from: 300,
          to: 880,
          seconds: 0.12,
          loud: 0.16,
          after: 0.13,
        })
        return this.rush(700, 0.3, 0.12)
      case 'discovery':
        for (const [index, note] of [69, 76, 81, 85, 88].entries())
          this.glass(hz(note), 0.16, 1.5, index * 0.085)
        return
      case 'recipe':
        this.glass(hz(76), 0.13, 0.9)
        return this.glass(hz(81), 0.13, 1.1, 0.11)
      case 'again':
        return this.glass(hz(72), 0.09, 0.6)
      case 'nothing':
        this.voice({
          from: 190 * vary,
          to: 88,
          seconds: 0.34,
          loud: 0.16,
          wave: 'triangle',
        })
        return this.rush(380, 0.4, 0.14)
      case 'smash':
        this.rush(3400, 0.32, 0.5)
        this.rush(6200, 0.55, 0.22, 0.03)
        for (let n = 0; n < 7; n++)
          this.glass(
            1500 + Math.random() * 3600,
            0.09,
            0.22,
            0.02 + Math.random() * 0.32,
          )
        return
      case 'page':
        return this.rush(2300, 0.16, 0.12)
      case 'hint':
        this.glass(hz(74), 0.08, 0.8)
        return this.glass(hz(79), 0.08, 0.8, 0.16)
      case 'badge':
        for (const [index, note] of [64, 69, 73, 76, 81].entries())
          this.glass(hz(note), 0.13, 1.7, 0.4 + index * 0.12)
    }
  }

  private phrase() {
    if (this.context?.state !== 'running') return
    const chord = CHORDS[this.bar++ % CHORDS.length]!
    const voices = 2 + Math.min(3, Math.floor(this.layers / 2))
    for (const [index, note] of chord.slice(0, voices).entries())
      this.voice(
        {
          from: hz(note),
          seconds: CHORD_SECONDS + 3,
          loud: 0.22 / (1 + index * 0.4),
          wave: index ? 'sine' : 'triangle',
          attack: 3.2,
        },
        this.music,
      )
    const plucks = 2 + Math.round((this.layers / 10) * 6)
    for (let n = 0; n < plucks; n++)
      this.voice(
        {
          from: hz(chord[Math.floor(Math.random() * chord.length)]! + 24),
          seconds: 2.4,
          loud: 0.11,
          after: Math.round(Math.random() * 11) * (CHORD_SECONDS / 12),
        },
        this.music,
      )
  }
}
