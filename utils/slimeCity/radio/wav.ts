// /utils/slimeCity/radio/wav.ts
//
// Assembles a voiced segment: 16-bit mono PCM clips from the speech provider,
// short gaps between lines and procedural radio effects (dial static, news
// sting, censor bleep, chime, siren, cash register), wrapped in one WAV file.
// Pure and deterministic so tests can check lengths and headers.

import type { RadioSfx } from './doc'

export const RADIO_SAMPLE_RATE = 24_000
export const RADIO_LINE_GAP_SECONDS = 0.28

function seededNoise(seed: number): () => number {
  let state = seed >>> 0 || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return ((state >>> 0) / 0xffffffff) * 2 - 1
  }
}

function toPcm(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length * 2)
  const view = new DataView(out.buffer)
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0))
    view.setInt16(i * 2, Math.round(v * 32767), true)
  }
  return out
}

function envelope(
  i: number,
  total: number,
  attack = 0.01,
  release = 0.05,
): number {
  const t = i / RADIO_SAMPLE_RATE
  const end = total / RADIO_SAMPLE_RATE
  return Math.min(1, t / attack, Math.max(0, (end - t) / release))
}

function tones(
  notes: { freq: number; seconds: number }[],
  volume = 0.35,
): Float32Array {
  const total = notes.reduce(
    (sum, note) => sum + Math.round(note.seconds * RADIO_SAMPLE_RATE),
    0,
  )
  const out = new Float32Array(total)
  let offset = 0
  for (const note of notes) {
    const length = Math.round(note.seconds * RADIO_SAMPLE_RATE)
    for (let i = 0; i < length; i++) {
      const t = i / RADIO_SAMPLE_RATE
      const wave =
        Math.sin(2 * Math.PI * note.freq * t) * 0.7 +
        Math.sin(2 * Math.PI * note.freq * 2 * t) * 0.2 +
        Math.sin(2 * Math.PI * note.freq * 3 * t) * 0.1
      out[offset + i] = note.freq
        ? wave * volume * envelope(i, length, 0.005, 0.12)
        : 0
    }
    offset += length
  }
  return out
}

export function silence(seconds: number): Uint8Array {
  return new Uint8Array(Math.round(seconds * RADIO_SAMPLE_RATE) * 2)
}

export function sfxSamples(sfx: RadioSfx): Float32Array {
  switch (sfx) {
    case 'static': {
      const length = Math.round(0.9 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      const noise = seededNoise(7)
      let low = 0
      for (let i = 0; i < length; i++) {
        low = low * 0.6 + noise() * 0.4
        const sweep = Math.sin(
          2 * Math.PI * (300 + 1800 * (i / length)) * (i / RADIO_SAMPLE_RATE),
        )
        out[i] =
          (low * 0.5 + sweep * 0.08 * (i / length)) *
          envelope(i, length, 0.02, 0.2)
      }
      return out
    }
    case 'sting':
      return tones([
        { freq: 523.25, seconds: 0.14 },
        { freq: 659.25, seconds: 0.14 },
        { freq: 783.99, seconds: 0.14 },
        { freq: 1046.5, seconds: 0.45 },
      ])
    case 'bleep': {
      const length = Math.round(0.55 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      for (let i = 0; i < length; i++) {
        out[i] =
          Math.sin(2 * Math.PI * 1000 * (i / RADIO_SAMPLE_RATE)) *
          0.3 *
          envelope(i, length, 0.003, 0.01)
      }
      return out
    }
    case 'chime':
      return tones(
        [
          { freq: 880, seconds: 0.25 },
          { freq: 698.46, seconds: 0.25 },
          { freq: 587.33, seconds: 0.5 },
        ],
        0.3,
      )
    case 'siren': {
      const length = Math.round(1.6 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      let phase = 0
      for (let i = 0; i < length; i++) {
        const t = i / RADIO_SAMPLE_RATE
        const freq = 650 + 350 * Math.sin(2 * Math.PI * 1.25 * t)
        phase += (2 * Math.PI * freq) / RADIO_SAMPLE_RATE
        out[i] =
          Math.sign(Math.sin(phase)) * 0.12 * envelope(i, length, 0.05, 0.3)
      }
      return out
    }
    case 'register': {
      const ding = tones([{ freq: 2093, seconds: 0.5 }], 0.3)
      const clunkLength = Math.round(0.12 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(clunkLength + ding.length)
      const noise = seededNoise(11)
      for (let i = 0; i < clunkLength; i++) {
        out[i] = noise() * 0.4 * envelope(i, clunkLength, 0.002, 0.08)
      }
      out.set(ding, clunkLength)
      return out
    }
    case 'long-wind':
    case 'wind':
    case 'crowd':
    case 'gavel': {
      const isWind = sfx === 'wind' || sfx === 'long-wind'
      const seconds =
        sfx === 'long-wind'
          ? 30
          : sfx === 'wind'
            ? 2.4
            : sfx === 'crowd'
              ? 1.8
              : 0.3
      const length = Math.round(seconds * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      const noise = seededNoise(isWind ? 23 : sfx === 'crowd' ? 31 : 43)
      let low = 0
      for (let i = 0; i < length; i++) {
        const t = i / RADIO_SAMPLE_RATE
        low = low * 0.92 + noise() * 0.08
        const wave = isWind
          ? low * (0.6 + 0.3 * Math.sin(2 * Math.PI * 0.7 * t))
          : sfx === 'crowd'
            ? low * 0.45 + noise() * 0.12
            : (noise() * 0.55 + Math.sin(2 * Math.PI * 180 * t) * 0.25) *
              Math.exp(-18 * t)
        out[i] = wave * envelope(i, length, 0.003, 0.12)
      }
      return out
    }
    case 'coin-drop':
      return tones(
        [
          { freq: 1760, seconds: 0.09 },
          { freq: 1320, seconds: 0.1 },
          { freq: 2217, seconds: 0.28 },
        ],
        0.24,
      )
    case 'laser': {
      const length = Math.round(0.45 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      let phase = 0
      for (let i = 0; i < length; i++) {
        const freq = 2200 * Math.exp(-4 * (i / length)) + 100
        phase += (2 * Math.PI * freq) / RADIO_SAMPLE_RATE
        out[i] = Math.sin(phase) * 0.25 * envelope(i, length, 0.005, 0.08)
      }
      return out
    }
    case 'organ-sting': {
      const length = Math.round(1.1 * RADIO_SAMPLE_RATE)
      const out = new Float32Array(length)
      for (let i = 0; i < length; i++) {
        const t = i / RADIO_SAMPLE_RATE
        const chord = [130.81, 155.56, 185].reduce(
          (sum, freq) =>
            sum +
            Math.sin(2 * Math.PI * freq * t) +
            0.35 * Math.sin(4 * Math.PI * freq * t),
          0,
        )
        out[i] = chord * 0.12 * envelope(i, length, 0.02, 0.3)
      }
      return out
    }
    case 'pause':
      return new Float32Array(Math.round(0.8 * RADIO_SAMPLE_RATE))
  }
}

export function sfxPcm(sfx: RadioSfx): Uint8Array {
  return toPcm(sfxSamples(sfx))
}

export function wavHeader(
  dataLength: number,
  sampleRate = RADIO_SAMPLE_RATE,
): Uint8Array {
  const header = new Uint8Array(44)
  const view = new DataView(header.buffer)
  const ascii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++)
      header[offset + i] = value.charCodeAt(i)
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + dataLength, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, dataLength, true)
  return header
}

export function assembleWav(clips: Uint8Array[]): Uint8Array {
  const evenClips = clips.map((clip) =>
    clip.length % 2 ? clip.subarray(0, clip.length - 1) : clip,
  )
  const dataLength = evenClips.reduce((sum, clip) => sum + clip.length, 0)
  const out = new Uint8Array(44 + dataLength)
  out.set(wavHeader(dataLength), 0)
  let offset = 44
  for (const clip of evenClips) {
    out.set(clip, offset)
    offset += clip.length
  }
  return out
}

export function wavDurationSeconds(byteLength: number): number {
  return Math.max(0, byteLength - 44) / 2 / RADIO_SAMPLE_RATE
}
