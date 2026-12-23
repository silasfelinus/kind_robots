import type { RunEvent } from './run'

type Tone = {
  from: number
  to: number
  seconds: number
  level: number
  shape: OscillatorType
  delay?: number
}

const TONES: Record<RunEvent | 'pick', readonly Tone[]> = {
  hop: [{ from: 210, to: 330, seconds: 0.07, level: 0.12, shape: 'triangle' }],
  throw: [{ from: 520, to: 260, seconds: 0.14, level: 0.07, shape: 'sine' }],
  build: [{ from: 80, to: 190, seconds: 0.35, level: 0.2, shape: 'square' }],
  burst: [{ from: 60, to: 240, seconds: 0.25, level: 0.3, shape: 'sawtooth' }],
  splat: [{ from: 240, to: 70, seconds: 0.18, level: 0.25, shape: 'sine' }],
  bump: [{ from: 140, to: 60, seconds: 0.12, level: 0.3, shape: 'square' }],
  bounce: [{ from: 220, to: 880, seconds: 0.3, level: 0.2, shape: 'triangle' }],
  orb: [{ from: 520, to: 1040, seconds: 0.16, level: 0.18, shape: 'triangle' }],
  boost: [{ from: 160, to: 620, seconds: 0.4, level: 0.14, shape: 'sawtooth' }],
  freeze: [{ from: 1400, to: 500, seconds: 0.5, level: 0.14, shape: 'sine' }],
  warp: [{ from: 300, to: 1200, seconds: 0.35, level: 0.16, shape: 'sine' }],
  slam: [{ from: 95, to: 32, seconds: 0.3, level: 0.3, shape: 'sine' }],
  clear: [523, 659, 784, 1047].map((note, n) => ({
    from: note,
    to: note,
    seconds: 0.2,
    level: 0.16,
    shape: 'triangle' as const,
    delay: n * 0.07,
  })),
  over: [392, 330, 262, 196].map((note, n) => ({
    from: note,
    to: note * 0.98,
    seconds: 0.3,
    level: 0.18,
    shape: 'triangle' as const,
    delay: n * 0.16,
  })),
  pick: [
    { from: 330, to: 330, seconds: 0.12, level: 0.15, shape: 'square' },
    {
      from: 247,
      to: 220,
      seconds: 0.25,
      level: 0.15,
      shape: 'square',
      delay: 0.1,
    },
  ],
}

/** Synthesised effects and a rush of wind that grows with speed. */
export class RingSound {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private wind: GainNode | null = null
  private tone: BiquadFilterNode | null = null
  private volume = 0.6

  /** Browsers only allow this from a tap, click or key. */
  unlock() {
    if (this.context) {
      void this.context.resume()
      return
    }
    try {
      const context = new AudioContext()
      const master = context.createGain()
      master.gain.value = this.volume
      master.connect(context.destination)
      const noise = context.createBuffer(
        1,
        context.sampleRate * 2,
        context.sampleRate,
      )
      const samples = noise.getChannelData(0)
      for (let n = 0; n < samples.length; n++)
        samples[n] = Math.random() * 2 - 1
      const source = context.createBufferSource()
      source.buffer = noise
      source.loop = true
      const tone = context.createBiquadFilter()
      tone.type = 'bandpass'
      const wind = context.createGain()
      wind.gain.value = 0
      source.connect(tone).connect(wind).connect(master)
      source.start()
      this.context = context
      this.master = master
      this.wind = wind
      this.tone = tone
    } catch {
      this.context = null
    }
  }

  setVolume(volume: number) {
    this.volume = volume
    if (this.master) this.master.gain.value = volume
  }

  setSpeed(speed: number) {
    if (!this.context || !this.wind || !this.tone) return
    const rush = Math.max(0, Math.min(1, (speed - 10) / 50))
    const now = this.context.currentTime
    this.wind.gain.setTargetAtTime(rush * 0.22, now, 0.1)
    this.tone.frequency.setTargetAtTime(300 + rush * 1400, now, 0.1)
  }

  play(name: RunEvent | 'pick') {
    const { context, master } = this
    if (!context || !master || this.volume === 0) return
    for (const tone of TONES[name]) {
      const start = context.currentTime + (tone.delay ?? 0)
      const end = start + tone.seconds
      const voice = context.createOscillator()
      const level = context.createGain()
      voice.type = tone.shape
      voice.frequency.setValueAtTime(tone.from, start)
      voice.frequency.exponentialRampToValueAtTime(tone.to, end)
      level.gain.setValueAtTime(tone.level, start)
      level.gain.exponentialRampToValueAtTime(0.001, end)
      voice.connect(level).connect(master)
      voice.start(start)
      voice.stop(end)
    }
  }

  close() {
    void this.context?.close()
    this.context = null
  }
}
