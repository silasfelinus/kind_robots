export type AbodeSfx =
  'place' | 'pick' | 'rotate' | 'dye' | 'remove' | 'deny' | 'chime' | 'ui'

export interface AbodeMix {
  master: number
  music: number
  effects: number
  muted: boolean
}

let context: AudioContext | null = null
let masterGain: GainNode | null = null
let musicGain: GainNode | null = null
let effectsGain: GainNode | null = null
let musicTimer: ReturnType<typeof setInterval> | null = null
let musicNotes: number[] = []
let step = 0

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (context) return context
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!Ctor) return null
  context = new Ctor()
  masterGain = context.createGain()
  musicGain = context.createGain()
  effectsGain = context.createGain()
  musicGain.connect(masterGain)
  effectsGain.connect(masterGain)
  masterGain.connect(context.destination)
  return context
}

export function unlockAbodeAudio(): void {
  const ctx = ensure()
  if (ctx && ctx.state === 'suspended') void ctx.resume()
}

export function applyAbodeMix(mix: AbodeMix): void {
  const ctx = ensure()
  if (!ctx || !masterGain || !musicGain || !effectsGain) return
  const now = ctx.currentTime
  masterGain.gain.setTargetAtTime(mix.muted ? 0 : mix.master, now, 0.05)
  musicGain.gain.setTargetAtTime(mix.music * 0.35, now, 0.05)
  effectsGain.gain.setTargetAtTime(mix.effects * 0.6, now, 0.02)
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gain: number,
  target: GainNode | null,
  delay = 0,
  slideTo?: number,
) {
  const ctx = context
  if (!ctx || !target || ctx.state !== 'running') return
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, start)
  if (slideTo)
    osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration)
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(gain, start + 0.012)
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(env)
  env.connect(target)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

export function playAbodeSfx(kind: AbodeSfx): void {
  const fx = effectsGain
  switch (kind) {
    case 'place':
      tone(520, 0.12, 'triangle', 0.5, fx, 0, 300)
      tone(180, 0.18, 'sine', 0.45, fx)
      break
    case 'pick':
      tone(420, 0.09, 'triangle', 0.35, fx, 0, 640)
      break
    case 'rotate':
      tone(300, 0.16, 'sawtooth', 0.12, fx, 0, 520)
      break
    case 'dye':
      tone(660, 0.2, 'sine', 0.3, fx, 0, 990)
      tone(880, 0.25, 'sine', 0.2, fx, 0.06, 1320)
      break
    case 'remove':
      tone(380, 0.18, 'triangle', 0.35, fx, 0, 140)
      break
    case 'deny':
      tone(140, 0.16, 'square', 0.12, fx)
      break
    case 'chime':
      ;[0, 4, 7, 12].forEach((offset, index) =>
        tone(hz(72 + offset), 0.5, 'sine', 0.25, fx, index * 0.08),
      )
      break
    case 'ui':
      tone(760, 0.05, 'sine', 0.18, fx)
      break
  }
}

export function playAbodeMusic(notes: number[]): void {
  musicNotes = notes
  if (musicTimer || typeof window === 'undefined') return
  musicTimer = setInterval(() => {
    if (!musicNotes.length) return
    const note = musicNotes[step % musicNotes.length]!
    const bass =
      musicNotes[0]! - 12 - (Math.floor(step / musicNotes.length) % 2) * 5
    tone(hz(note), 1.6, 'sine', 0.22, musicGain)
    tone(hz(note + 12), 0.9, 'triangle', 0.05, musicGain, 0.02)
    if (step % 3 === 0) tone(hz(bass), 2.4, 'sine', 0.2, musicGain)
    step++
  }, 620)
}

export function stopAbodeMusic(): void {
  if (musicTimer) clearInterval(musicTimer)
  musicTimer = null
}
