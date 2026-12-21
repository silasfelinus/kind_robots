// The colours each show is lit in, by song.
export type ShowPalette = {
  /** Beams and the light on the crowd. */
  a: number
  b: number
  /** The warm light the brass catches. */
  key: number
  /** The sky of the backdrop, inner and outer. */
  inner: number
  outer: number
  haze: number
  /** Hang a moon in the backdrop. */
  moon?: boolean
}

const OPERA: ShowPalette = {
  a: 0xffb347,
  b: 0xff3d6e,
  key: 0xffe2b0,
  inner: 0xffa42e,
  outer: 0x5a0f1e,
  haze: 0x1a0a12,
}

const PALETTES: Record<string, ShowPalette> = {
  'mountain-king': {
    a: 0x7cf5c4,
    b: 0xffb03b,
    key: 0xffe6bd,
    inner: 0x3fd6a0,
    outer: 0x0c2a3a,
    haze: 0x07131a,
  },
  galop: {
    a: 0xff4f7b,
    b: 0x4fc3ff,
    key: 0xfff0d6,
    inner: 0xff6a4d,
    outer: 0x4a0d3f,
    haze: 0x170816,
  },
  'bovine-intervention': {
    a: 0xff7a1a,
    b: 0xff2f2f,
    key: 0xffd9a0,
    inner: 0xff8a1f,
    outer: 0x3a0d08,
    haze: 0x140805,
  },
  'saturday-night-heifer': {
    a: 0xff4fd8,
    b: 0x35e0ff,
    key: 0xffe9f7,
    inner: 0xb14dff,
    outer: 0x14104a,
    haze: 0x0c0820,
  },
  'spoonlight-sonata': {
    a: 0x8fb6ff,
    b: 0xffc98a,
    key: 0xffeed6,
    inner: 0x6f9bff,
    outer: 0x0a1236,
    haze: 0x070b1c,
    moon: true,
  },
  'rakes-of-marshmallow': {
    a: 0xffa94d,
    b: 0x4fe0b4,
    key: 0xffe4bd,
    inner: 0xffa63d,
    outer: 0x0f3a34,
    haze: 0x0a120f,
  },
  'the-long-rest': {
    a: 0x9fc4ff,
    b: 0xffd27a,
    key: 0xfff3da,
    inner: 0x5d86d9,
    outer: 0x0b1230,
    haze: 0x060916,
  },
  recording: {
    a: 0xff5a36,
    b: 0x7a5cff,
    key: 0xffe0bd,
    inner: 0xe2483d,
    outer: 0x1c0a33,
    haze: 0x0d0714,
  },
}

export const paletteFor = (songId: string): ShowPalette =>
  PALETTES[songId] ?? OPERA
