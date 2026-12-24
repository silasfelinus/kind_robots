import type { RunEvent } from './run'

type Cue = RunEvent | 'pick'

type Tone = {
  from: number
  to?: number
  seconds: number
  level: number
  attack?: number
  delay?: number
  /** Share sent to the room echo. */
  echo?: number
}

type Air = Tone & { filter: BiquadFilterType; sharp?: number }

/** Notes that sound good together in any order. */
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880]
const CHORDS = [
  [110, 164.8, 261.6, 329.6],
  [87.3, 174.6, 220, 329.6],
  [130.8, 196, 246.9, 329.6],
  [98, 146.8, 246.9, 293.7],
] as const
const CHORD_SECONDS = 7
const CHAIN_SECONDS = 2.5

/**
 * Soft, layered sound made on the spot: filtered air, low thumps, mallet notes
 * and a room echo, over a slow bed of chords.
 */
export class RingSound {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private echo: AudioNode | null = null
  private music: GainNode | null = null
  private wind: GainNode | null = null
  private windTone: BiquadFilterNode | null = null
  private noise: AudioBuffer | null = null
  private volume = 0.6
  private musicVolume = 0.4
  private nextChord = 0
  private chord = 0
  private chain = 0
  private chainAt = 0

  /** Browsers only allow this from a tap, click or key. */
  unlock() {
    if (this.context) {
      void this.context.resume()
      return
    }
    try {
      this.build(new AudioContext())
    } catch {
      this.context = null
    }
  }

  private build(context: AudioContext) {
    const master = context.createGain()
    master.gain.value = this.volume
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.ratio.value = 6
    master.connect(limiter).connect(context.destination)

    const noise = context.createBuffer(
      1,
      context.sampleRate * 2,
      context.sampleRate,
    )
    const samples = noise.getChannelData(0)
    for (let n = 0; n < samples.length; n++) samples[n] = Math.random() * 2 - 1

    const length = Math.floor(context.sampleRate * 1.8)
    const room = context.createBuffer(2, length, context.sampleRate)
    for (const side of [0, 1]) {
      const tail = room.getChannelData(side)
      let soft = 0
      for (let n = 0; n < length; n++) {
        soft += (Math.random() * 2 - 1 - soft) * 0.35
        tail[n] = soft * (1 - n / length) ** 3
      }
    }
    const echo = context.createConvolver()
    echo.buffer = room
    echo.connect(master)

    const music = context.createGain()
    music.gain.value = 0
    music.connect(master)
    music.connect(echo)

    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    const windTone = context.createBiquadFilter()
    windTone.type = 'lowpass'
    windTone.frequency.value = 200
    const wind = context.createGain()
    wind.gain.value = 0
    source.connect(windTone).connect(wind).connect(master)
    source.start()

    this.context = context
    this.master = master
    this.echo = echo
    this.music = music
    this.noise = noise
    this.wind = wind
    this.windTone = windTone
  }

  setVolume(volume: number, music: number) {
    this.volume = volume
    this.musicVolume = music
    if (this.master) this.master.gain.value = volume
  }

  /** Call every frame: wind follows the speed, music plays during a round. */
  update(speed: number, playing: boolean) {
    const { context, wind, windTone, music } = this
    if (!context || !wind || !windTone || !music) return
    const now = context.currentTime
    const rush = Math.max(0, Math.min(1, (speed - 10) / 55))
    wind.gain.setTargetAtTime(rush * 0.2, now, 0.2)
    windTone.frequency.setTargetAtTime(180 + rush * 900, now, 0.2)
    const loud = playing ? this.musicVolume : this.musicVolume * 0.35
    music.gain.setTargetAtTime(loud, now, 0.6)
    if (this.musicVolume > 0 && now >= this.nextChord) this.playChord(now)
  }

  private playChord(now: number) {
    const { context, music } = this
    if (!context || !music) return
    const notes = CHORDS[this.chord++ % CHORDS.length]!
    this.nextChord = now + CHORD_SECONDS
    const end = now + CHORD_SECONDS + 3
    const soften = context.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.setValueAtTime(260, now)
    soften.frequency.linearRampToValueAtTime(750, now + CHORD_SECONDS / 2)
    soften.frequency.linearRampToValueAtTime(260, end)
    const swell = context.createGain()
    swell.gain.setValueAtTime(0, now)
    swell.gain.linearRampToValueAtTime(0.07, now + 2.5)
    swell.gain.setValueAtTime(0.07, now + CHORD_SECONDS - 0.5)
    swell.gain.linearRampToValueAtTime(0, end)
    soften.connect(swell).connect(music)
    for (const note of notes)
      for (const detune of [-6, 6]) {
        const voice = context.createOscillator()
        voice.type = 'sawtooth'
        voice.frequency.value = note
        voice.detune.value = detune
        voice.connect(soften)
        voice.start(now)
        voice.stop(end)
      }
    for (const beat of [0, 1.75, 3.5, 4.4, 5.25]) {
      if (Math.random() < 0.35) continue
      const note = SCALE[Math.floor(Math.random() * 6)]!
      this.mallet(note, 0.1, beat, music)
    }
  }

  /** Fades a sound in and out and sends part of it to the echo. */
  private shape(sound: Tone, out?: AudioNode) {
    const context = this.context!
    const start = context.currentTime + (sound.delay ?? 0)
    const end = start + sound.seconds
    const level = context.createGain()
    level.gain.setValueAtTime(0.0001, start)
    level.gain.linearRampToValueAtTime(
      sound.level,
      start + (sound.attack ?? 0.004),
    )
    level.gain.exponentialRampToValueAtTime(0.0001, end)
    level.connect(out ?? this.master!)
    if (sound.echo) {
      const send = context.createGain()
      send.gain.value = sound.echo
      level.connect(send).connect(this.echo!)
    }
    return { context, start, end, level }
  }

  private tone(sound: Tone, out?: AudioNode) {
    const { context, start, end, level } = this.shape(sound, out)
    const voice = context.createOscillator()
    voice.frequency.setValueAtTime(sound.from, start)
    voice.frequency.exponentialRampToValueAtTime(sound.to ?? sound.from, end)
    voice.connect(level)
    voice.start(start)
    voice.stop(end)
  }

  private air(sound: Air) {
    const { context, start, end, level } = this.shape(sound)
    const source = context.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = sound.filter
    filter.Q.value = sound.sharp ?? 0.7
    filter.frequency.setValueAtTime(sound.from, start)
    filter.frequency.exponentialRampToValueAtTime(sound.to ?? sound.from, end)
    source.connect(filter).connect(level)
    source.start(start, Math.random())
    source.stop(end)
  }

  /** A wooden bar: a round note with a short bright tap on top. */
  private mallet(note: number, level: number, delay = 0, out?: AudioNode) {
    this.tone({ from: note, seconds: 0.9, level, delay, echo: 0.5 }, out)
    const tap = { seconds: 0.12, level: level * 0.35, delay }
    this.tone({ from: note * 3.93, ...tap }, out)
  }

  play(cue: Cue) {
    if (!this.context || !this.master || this.volume === 0) return
    const vary = 0.92 + Math.random() * 0.16
    const thump = (from: number, to: number, seconds: number, level: number) =>
      this.tone({ from: from * vary, to: to * vary, seconds, level, echo: 0.2 })
    const rush = (
      from: number,
      to: number,
      seconds: number,
      level: number,
      attack = 0.01,
    ) =>
      this.air({
        filter: 'bandpass',
        from,
        to,
        seconds,
        level,
        attack,
        echo: 0.3,
      })
    const rumble = (from: number, to: number, seconds: number, level: number) =>
      this.air({ filter: 'lowpass', from, to, seconds, level, echo: 0.3 })

    switch (cue) {
      case 'hop':
        rumble(700 * vary, 220, 0.09, 0.22)
        thump(120, 65, 0.1, 0.2)
        break
      case 'throw':
        rush(500, 1500, 0.28, 0.25, 0.08)
        break
      case 'charge':
        rush(250, 1300, 0.5, 0.4, 0.15)
        thump(60, 95, 0.4, 0.3)
        break
      case 'slam':
        thump(75, 32, 0.7, 0.7)
        rumble(500, 80, 0.5, 0.5)
        break
      case 'zap':
        this.air({
          filter: 'highpass',
          from: 2500,
          to: 900,
          seconds: 0.22,
          level: 0.22,
          echo: 0.6,
        })
        thump(90, 30, 0.9, 0.6)
        rumble(700, 90, 0.9, 0.45)
        break
      case 'build':
        rumble(160, 600, 0.5, 0.5)
        thump(48, 70, 0.45, 0.4)
        break
      case 'burst':
        rumble(1600, 180, 0.45, 0.5)
        thump(95, 42, 0.35, 0.5)
        break
      case 'splat':
        rumble(900, 140, 0.22, 0.45)
        thump(170, 60, 0.16, 0.3)
        break
      case 'bump':
        thump(120, 45, 0.2, 0.6)
        rumble(450, 120, 0.12, 0.35)
        break
      case 'bounce':
        thump(130, 330, 0.3, 0.4)
        rush(350, 2200, 0.5, 0.3, 0.06)
        break
      case 'orb':
        this.nextInChain()
        rush(700, 1800, 0.25, 0.12, 0.05)
        break
      case 'boost':
        rush(250, 2600, 0.7, 0.45, 0.12)
        thump(70, 140, 0.5, 0.35)
        break
      case 'freeze':
        for (const [n, note] of [1318, 1568, 1976, 2637].entries())
          this.tone({
            from: note,
            seconds: 1.4,
            level: 0.07,
            delay: n * 0.05,
            echo: 1,
          })
        rush(4500, 1200, 0.8, 0.12, 0.05)
        break
      case 'warp':
        rush(2400, 250, 0.6, 0.4, 0.1)
        this.tone({ from: 440, to: 220, seconds: 0.8, level: 0.14, echo: 0.9 })
        break
      case 'shield':
        this.mallet(SCALE[1]!, 0.18)
        this.mallet(SCALE[5]!, 0.18, 0.08)
        rush(400, 1400, 0.4, 0.15, 0.1)
        break
      case 'pop':
        thump(420, 90, 0.18, 0.45)
        rush(3200, 700, 0.35, 0.35)
        break
      case 'glide':
        rush(300, 900, 1.2, 0.3, 0.4)
        this.mallet(SCALE[4]!, 0.14, 0.05)
        break
      case 'decoy':
        this.mallet(SCALE[3]!, 0.2)
        this.mallet(SCALE[1]!, 0.2, 0.12)
        break
      case 'blast':
        thump(110, 35, 0.8, 0.6)
        rumble(1200, 100, 0.7, 0.45)
        this.tone({ from: 523, seconds: 2, level: 0.16, echo: 0.9 })
        this.tone({ from: 1445, seconds: 1.2, level: 0.05, echo: 0.9 })
        break
      case 'key':
        this.mallet(SCALE[4]!, 0.26)
        this.mallet(SCALE[7]!, 0.26, 0.09)
        rush(900, 2600, 0.4, 0.12, 0.05)
        break
      case 'open':
        for (const [n, step] of [2, 4, 7, 9].entries())
          this.mallet(SCALE[step]!, 0.26, n * 0.08)
        rush(300, 2400, 1.1, 0.3, 0.3)
        break
      case 'clear':
        for (const [n, step] of [0, 2, 3, 5, 7].entries())
          this.mallet(SCALE[step]!, 0.24, n * 0.09)
        rush(500, 2000, 0.9, 0.15, 0.3)
        break
      case 'over':
        thump(150, 38, 1.1, 0.7)
        rumble(600, 70, 0.9, 0.4)
        for (const note of [220, 261.6, 329.6])
          this.tone({
            from: note,
            to: note * 0.97,
            seconds: 2.2,
            level: 0.1,
            attack: 0.25,
            delay: 0.25,
            echo: 0.9,
          })
        break
      case 'pick':
        this.mallet(SCALE[2]!, 0.2)
        this.mallet(SCALE[4]!, 0.2, 0.1)
        break
    }
  }

  /** Orbs caught in a row climb the scale. */
  private nextInChain() {
    const now = this.context!.currentTime
    this.chain = now - this.chainAt < CHAIN_SECONDS ? this.chain + 1 : 0
    this.chainAt = now
    this.mallet(SCALE[Math.min(this.chain, SCALE.length - 1)]!, 0.26)
  }

  close() {
    void this.context?.close()
    this.context = null
  }
}
