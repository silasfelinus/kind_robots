// Paints every menu and the play display on one canvas over the stage, in the
// house style: black lacquer, gold leaf, cream lettering. Takes the layout as
// given and never decides where a button is.
import { HERO_INSTRUMENTS } from '../hero/instruments'
import type { HeroInstrumentId } from '../hero/instruments'
import { HERO_SONGS } from '../hero/songs'
import { titleFor } from '../hero/run'
import type { HeroResult } from '../hero/run'
import { songCover, titlePoster } from './covers'
import { bestKey } from './layout'
import type { Rect, UiButton, UiLayout, UiState } from './layout'
import { reviewFor } from './words'

export type Ctx = CanvasRenderingContext2D

export const DISPLAY = 'Limelight, "Limelight Fallback", Georgia, serif'
export const TEXT =
  '"Josefin Sans", "Avenir Next", Futura, "Century Gothic", sans-serif'
export const CREAM = '#fff3dc'
export const SOFT = 'rgba(255, 236, 205, 0.74)'
export const GOLD = '#f2c063'

export type HudPop = {
  text: string
  x: number
  y: number
  age: number
  tone: 'perfect' | 'good' | 'miss' | 'gold'
  color: string
}

export type HudView = {
  score: number
  combo: number
  multiplier: number
  grandeur: number
  unleashed: boolean
  ready: boolean
  mood: number
  progress: number
  elapsed: number
  title: string
  credit: string
  pops: readonly HudPop[]
  banner: { text: string; detail: string; age: number } | null
  rest: { seconds: number; words: readonly [string, string] } | null
  hints: readonly { x: number; y: number; key: string; name: string }[]
  hintFade: number
  /** Where to say that a roll is held, while one is near. */
  hold: { x: number; y: number; held: boolean } | null
  count: number
}

export type ResultView = {
  result: HeroResult
  songTitle: string
  detail: string
  review: readonly string[]
  record: boolean
  age: number
}

export type PaintInput = {
  state: UiState
  layout: UiLayout
  time: number
  hover: string
  progress: number
  loadingLine: string
  hud: HudView | null
  results: ResultView | null
  timing: { taps: number; pulse: number; suggestion: number | null }
  failure: string
  /** How much of the title poster covers the stage, 0 to 1. */
  poster?: number
}

export function starPath(c: Ctx, x: number, y: number, r: number, points = 5) {
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2
    const d = i % 2 ? r * 0.42 : r
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  c.closePath()
}

export function gold(c: Ctx, y: number, h: number, bright = 1): CanvasGradient {
  const g = c.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, '#fff6d8')
  g.addColorStop(0.42, bright > 0.5 ? '#f6c866' : '#d9a548')
  g.addColorStop(0.52, '#a8691f')
  g.addColorStop(0.62, '#e2a744')
  g.addColorStop(1, '#ffe9ab')
  return g
}

/** Sets the largest size up to `size` that fits `width`; returns it. */
export function fit(
  c: Ctx,
  text: string,
  family: string,
  size: number,
  width: number,
  weight = '400',
) {
  c.font = `${weight} ${size}px ${family}`
  const wide = c.measureText(text).width
  if (wide <= width) return size
  const next = Math.max(8, (size * width) / wide)
  c.font = `${weight} ${next}px ${family}`
  return next
}

export function say(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  options: {
    family?: string
    weight?: string
    color?: string | CanvasGradient
    align?: CanvasTextAlign
    width?: number
    base?: CanvasTextBaseline
  } = {},
) {
  const {
    family = TEXT,
    weight = '400',
    color = CREAM,
    align = 'left',
    width = Infinity,
    base = 'middle',
  } = options
  const used = fit(c, text, family, size, width, weight)
  c.textAlign = align
  c.textBaseline = base
  c.fillStyle = color
  // Josefin sits high in its box; this puts its capitals on the middle line.
  c.fillText(
    text,
    x,
    y + (base === 'middle' && family === TEXT ? used * 0.1 : 0),
  )
  return used
}

export function wrap(c: Ctx, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && c.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

export function paragraph(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  options: {
    color?: string
    align?: CanvasTextAlign
    weight?: string
    leading?: number
    lines?: number
  } = {},
) {
  const {
    color = SOFT,
    align = 'left',
    weight = '400',
    leading = 1.36,
    lines = 8,
  } = options
  c.font = `${weight} ${size}px ${TEXT}`
  c.textAlign = align
  c.textBaseline = 'top'
  c.fillStyle = color
  const rows = wrap(c, text, width).slice(0, lines)
  rows.forEach((row, i) => c.fillText(row, x, y + i * size * leading))
  return rows.length * size * leading
}

/** A box with deco corners cut in. */
export function plate(c: Ctx, { x, y, w, h }: Rect, cut: number) {
  c.beginPath()
  c.moveTo(x + cut, y)
  c.lineTo(x + w - cut, y)
  c.lineTo(x + w, y + cut)
  c.lineTo(x + w, y + h - cut)
  c.lineTo(x + w - cut, y + h)
  c.lineTo(x + cut, y + h)
  c.lineTo(x, y + h - cut)
  c.lineTo(x, y + cut)
  c.closePath()
}

export function panel(c: Ctx, rect: Rect, unit: number) {
  c.save()
  c.shadowColor = 'rgba(0,0,0,0.75)'
  c.shadowBlur = unit * 2.4
  const lacquer = c.createLinearGradient(
    rect.x,
    rect.y,
    rect.x,
    rect.y + rect.h,
  )
  lacquer.addColorStop(0, 'rgba(38, 14, 20, 0.95)')
  lacquer.addColorStop(0.5, 'rgba(20, 9, 13, 0.95)')
  lacquer.addColorStop(1, 'rgba(13, 7, 10, 0.97)')
  plate(c, rect, unit * 1.1)
  c.fillStyle = lacquer
  c.fill()
  c.restore()
  c.lineWidth = Math.max(1.5, unit * 0.13)
  c.strokeStyle = gold(c, rect.y, rect.h)
  c.stroke()
  const by = unit * 0.42
  plate(
    c,
    { x: rect.x + by, y: rect.y + by, w: rect.w - by * 2, h: rect.h - by * 2 },
    unit * 0.95,
  )
  c.lineWidth = 1
  c.strokeStyle = 'rgba(242, 192, 99, 0.34)'
  c.stroke()
  // A sunburst over the lintel.
  c.save()
  c.translate(rect.x + rect.w / 2, rect.y)
  for (let i = -5; i <= 5; i++) {
    const a = -Math.PI / 2 + i * 0.235
    const long = unit * (1.5 - Math.abs(i) * 0.12)
    c.beginPath()
    c.moveTo(Math.cos(a) * unit * 0.5, Math.sin(a) * unit * 0.5)
    c.lineTo(Math.cos(a) * long, Math.sin(a) * long)
    c.lineWidth = unit * 0.13
    c.strokeStyle = GOLD
    c.stroke()
  }
  c.beginPath()
  c.arc(0, 0, unit * 0.42, Math.PI, 0)
  c.fillStyle = GOLD
  c.fill()
  c.restore()
}

export function instrumentMark(
  c: Ctx,
  id: HeroInstrumentId,
  x: number,
  y: number,
  r: number,
  stroke: string | CanvasGradient,
) {
  c.save()
  c.translate(x, y)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = stroke
  c.fillStyle = stroke
  c.lineWidth = r * 0.2
  c.beginPath()
  if (id === 'triangle') {
    c.moveTo(r * 0.5, r * 0.72)
    c.lineTo(-r * 0.92, r * 0.72)
    c.lineTo(0, -r * 0.82)
    c.lineTo(r * 0.92, r * 0.72)
    c.stroke()
  } else if (id === 'cowbell') {
    c.moveTo(-r * 0.42, -r * 0.55)
    c.lineTo(r * 0.42, -r * 0.55)
    c.lineTo(r * 0.8, r * 0.75)
    c.lineTo(-r * 0.8, r * 0.75)
    c.closePath()
    c.stroke()
    c.beginPath()
    c.arc(0, -r * 0.6, r * 0.24, Math.PI, 0)
    c.stroke()
  } else if (id === 'spoons') {
    for (const side of [-1, 1]) {
      c.save()
      c.translate(0, r * 0.3)
      c.rotate(side * 0.5)
      c.beginPath()
      c.ellipse(0, -r * 0.88, r * 0.25, r * 0.36, 0, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = r * 0.16
      c.beginPath()
      c.moveTo(0, -r * 0.5)
      c.lineTo(0, r * 0.7)
      c.stroke()
      c.restore()
    }
  } else {
    c.lineWidth = r * 0.14
    c.rect(-r, -r * 0.42, r * 2, r * 0.84)
    c.stroke()
    for (let i = 0; i < 5; i++)
      c.fillRect(-r * 0.74 + i * r * 0.32, -r * 0.13, r * 0.18, r * 0.26)
  }
  c.restore()
}

function iconFor(c: Ctx, button: UiButton, color: string) {
  const { x, y, w, h, id } = button
  const cx = x + w / 2
  const cy = y + h / 2
  const r = Math.min(w, h) * 0.22
  c.strokeStyle = color
  c.fillStyle = color
  c.lineWidth = Math.max(2, r * 0.3)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  if (id === 'pause') {
    c.fillRect(cx - r * 0.75, cy - r, r * 0.5, r * 2)
    c.fillRect(cx + r * 0.25, cy - r, r * 0.5, r * 2)
  } else if (id === 'to-settings') {
    for (let i = 0; i < 3; i++) {
      const line = cy + (i - 1) * r * 0.9
      c.moveTo(cx - r * 1.15, line)
      c.lineTo(cx + r * 1.15, line)
    }
    c.stroke()
    for (const [i, at] of [-0.45, 0.5, -0.1].entries()) {
      c.beginPath()
      c.arc(cx + at * r, cy + (i - 1) * r * 0.9, r * 0.32, 0, Math.PI * 2)
      c.fill()
    }
  } else {
    c.moveTo(cx + r * 0.45, cy - r)
    c.lineTo(cx - r * 0.55, cy)
    c.lineTo(cx + r * 0.45, cy + r)
    c.stroke()
  }
}

export type ButtonLight = {
  layout: Pick<UiLayout, 'unit'>
  time: number
  hover: string
  state?: Pick<UiState, 'instrument'>
  /** Where a list button's picture comes from, when it is not a song cover. */
  coverOf?: (id: string) => HTMLImageElement | null
}

/** Paints the middle of a picture over the whole of a rectangle. */
export function fillWith(c: Ctx, image: HTMLImageElement, rect: Rect) {
  const { naturalWidth, naturalHeight } = image
  const zoom = Math.max(rect.w / naturalWidth, rect.h / naturalHeight)
  const w = rect.w / zoom
  const h = rect.h / zoom
  c.imageSmoothingQuality = 'high'
  c.drawImage(
    image,
    (naturalWidth - w) / 2,
    (naturalHeight - h) / 2,
    w,
    h,
    rect.x,
    rect.y,
    rect.w,
    rect.h,
  )
}

/** A song's cover in a cut-cornered frame. */
export function drawCover(
  c: Ctx,
  image: HTMLImageElement,
  rect: Rect,
  cut: number,
  line: number,
  edge: string | CanvasGradient,
) {
  c.save()
  plate(c, rect, cut)
  c.clip()
  fillWith(c, image, rect)
  c.restore()
  plate(c, rect, cut)
  c.lineWidth = line
  c.strokeStyle = edge
  c.stroke()
}

export function drawButton(c: Ctx, button: UiButton, input: ButtonLight) {
  const { unit } = input.layout
  const hot = input.hover === button.id && !button.disabled
  const cut = unit * 0.42
  const { x, y, w, h } = button
  const cx = x + w / 2
  const cy = y + h / 2
  if (button.kind === 'gauge') return
  if (button.kind === 'icon') {
    plate(c, button, cut)
    c.fillStyle = hot ? 'rgba(242,192,99,0.24)' : 'rgba(18,10,12,0.62)'
    c.fill()
    c.lineWidth = 1.2
    c.strokeStyle = 'rgba(242,192,99,0.6)'
    c.stroke()
    iconFor(c, button, hot ? '#fff6d8' : GOLD)
    return
  }
  if (button.kind === 'primary') {
    c.save()
    c.globalAlpha = button.disabled ? 0.5 : 1
    c.shadowColor = `rgba(255,176,60,${0.32 + 0.16 * Math.sin(input.time * 2.4) + (hot ? 0.25 : 0)})`
    c.shadowBlur = unit * 1.6
    plate(c, button, cut * 1.3)
    c.fillStyle = gold(c, y, h, hot ? 1 : 0.4)
    c.fill()
    c.shadowBlur = 0
    const inner = unit * 0.24
    plate(
      c,
      { x: x + inner, y: y + inner, w: w - inner * 2, h: h - inner * 2 },
      cut,
    )
    c.lineWidth = 1
    c.strokeStyle = 'rgba(70,30,6,0.65)'
    c.stroke()
    say(c, button.label, cx, cy, Math.min(h * 0.44, unit * 1.75), {
      family: DISPLAY,
      color: '#2b0d08',
      align: 'center',
      width: w - unit * 1.6,
    })
    c.restore()
    return
  }
  const active = !!button.active
  c.save()
  c.globalAlpha = button.disabled ? 0.46 : 1
  plate(c, button, cut)
  if (active) {
    const fill = c.createLinearGradient(x, y, x, y + h)
    fill.addColorStop(0, 'rgba(156, 34, 48, 0.95)')
    fill.addColorStop(1, 'rgba(92, 14, 28, 0.95)')
    c.fillStyle = fill
  } else c.fillStyle = hot ? 'rgba(242,192,99,0.17)' : 'rgba(255,232,196,0.055)'
  c.fill()
  c.lineWidth = active ? Math.max(1.6, unit * 0.12) : 1
  c.strokeStyle = active
    ? gold(c, y, h)
    : `rgba(242,192,99,${hot ? 0.75 : 0.32})`
  c.stroke()
  const color = active ? '#fff6dc' : button.disabled ? SOFT : CREAM
  if (button.kind === 'instrument') {
    const id = button.id.split(':')[1] as HeroInstrumentId
    const stacked = w < unit * 9.5
    const size = Math.min(unit * 1.12, h * 0.3)
    const r = Math.min(h * 0.24, unit * 1.1)
    const tint = active ? gold(c, y, h) : GOLD
    if (stacked) {
      instrumentMark(c, id, cx, y + h * 0.33, r, tint)
      say(c, button.label, cx, y + h * (button.detail ? 0.68 : 0.76), size, {
        align: 'center',
        color,
        weight: '700',
        width: w - unit * 0.6,
      })
      if (button.detail)
        say(c, button.detail, cx, y + h * 0.88, Math.max(9, unit * 0.68), {
          align: 'center',
          color: GOLD,
          width: w - unit * 0.4,
        })
    } else {
      instrumentMark(c, id, x + unit * 2.1, cy, r, tint)
      const left = x + unit * 4
      say(c, button.label, left, button.detail ? cy - size * 0.5 : cy, size, {
        color,
        weight: '700',
        width: w - unit * 4.6,
      })
      if (button.detail)
        say(c, button.detail, left, cy + size * 0.62, unit * 0.8, {
          color: GOLD,
          width: w - unit * 4.6,
        })
    }
  } else if (button.kind === 'song') {
    const size = Math.min(unit * 1.22, h * 0.42)
    const stars = button.detail ?? ''
    const r = unit * 0.36
    const room = stars ? r * 2.5 * 5 + unit * 0.6 : 0
    if (active) {
      c.fillStyle = GOLD
      c.fillRect(x + unit * 0.5, y + h * 0.24, unit * 0.16, h * 0.52)
    }
    const id = button.id.slice('song:'.length)
    const side = h - Math.max(6, h * 0.16)
    const sleeve = { x: x + unit, y: cy - side / 2, w: side, h: side }
    const cover = input.coverOf ? input.coverOf(button.id) : songCover(id)
    const edge = `rgba(242,192,99,${active ? 0.95 : cover ? 0.55 : 0.28})`
    if (cover) drawCover(c, cover, sleeve, side * 0.1, 1, edge)
    else {
      plate(c, sleeve, side * 0.1)
      c.fillStyle = 'rgba(8,3,6,0.5)'
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = edge
      c.stroke()
      if (input.state)
        instrumentMark(
          c,
          input.state.instrument,
          sleeve.x + side / 2,
          cy,
          side * 0.24,
          active ? GOLD : SOFT,
        )
    }
    const text = sleeve.x + side + unit * 0.7
    say(c, button.label, text, cy, size, {
      color,
      weight: active ? '700' : '400',
      width: x + w - unit * 0.85 - room - text,
    })
    if (stars)
      for (let i = 0; i < 5; i++) {
        starPath(c, x + w - unit * 0.9 - (4 - i) * r * 2.4, cy, r)
        c.fillStyle = i < stars.length ? GOLD : 'rgba(255,236,205,0.16)'
        c.fill()
      }
  } else
    say(c, button.label, cx, cy, Math.min(unit * 1.08, h * 0.4), {
      align: 'center',
      color,
      weight: active ? '700' : '400',
      width: w - unit * 0.7,
    })
  c.restore()
}

/** Lettering in gold leaf with a dark edge, readable over any light. */
export function marquee(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  width: number,
  align: CanvasTextAlign = 'center',
) {
  const used = fit(c, text, DISPLAY, size, width)
  c.save()
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.shadowColor = 'rgba(0,0,0,0.85)'
  c.shadowBlur = used * 0.2
  c.shadowOffsetY = used * 0.05
  c.lineWidth = used * 0.13
  c.strokeStyle = '#2a0b0c'
  c.strokeText(text, x, y)
  c.shadowColor = 'transparent'
  c.lineWidth = used * 0.05
  c.strokeStyle = '#7a4312'
  c.strokeText(text, x, y)
  c.fillStyle = gold(c, y - used * 0.42, used * 0.84)
  c.fillText(text, x, y)
  c.restore()
  return used
}

export function rule(c: Ctx, x: number, y: number, w: number, unit: number) {
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
  g.addColorStop(0, 'rgba(242,192,99,0)')
  g.addColorStop(0.5, GOLD)
  g.addColorStop(1, 'rgba(242,192,99,0)')
  c.fillStyle = g
  c.fillRect(x - w / 2, y - 0.75, w, 1.5)
  c.beginPath()
  c.moveTo(x, y - unit * 0.32)
  c.lineTo(x + unit * 0.42, y)
  c.lineTo(x, y + unit * 0.32)
  c.lineTo(x - unit * 0.42, y)
  c.fillStyle = GOLD
  c.fill()
}

/** The instrument's poster, filling the stage. On a tall screen it stands below the name, soloist and spoons in view. */
function drawPoster(c: Ctx, input: PaintInput, alpha: number) {
  const { width, height, tall } = input.layout
  const image = titlePoster(input.state.instrument)
  if (!image) return
  const room = tall ? height * 0.64 : height * 1.03
  const zoom = Math.max(width / image.naturalWidth, room / image.naturalHeight)
  const w = image.naturalWidth * zoom
  const h = image.naturalHeight * zoom
  const x = tall ? Math.min(0, width / 2 - w * 0.41) : (width - w) / 2
  const y = tall ? height * 0.2 : (height - h) * 0.4
  c.save()
  c.globalAlpha = Math.min(1, alpha)
  c.fillStyle = '#0c0508'
  c.fillRect(0, 0, width, height)
  c.imageSmoothingQuality = 'high'
  c.drawImage(image, x, y, w, h)
  if (tall)
    for (const [from, to] of [
      [y, y + height * 0.12],
      [y + h, y + h - height * 0.2],
    ] as const) {
      const veil = c.createLinearGradient(0, from, 0, to)
      veil.addColorStop(0, '#0c0508')
      veil.addColorStop(1, 'rgba(12,5,8,0)')
      c.fillStyle = veil
      c.fillRect(0, Math.min(from, to) - 1, width, Math.abs(to - from) + 2)
    }
  c.restore()
}

function drawTitle(c: Ctx, input: PaintInput) {
  const { width, height, unit, tall } = input.layout
  const instrument = HERO_INSTRUMENTS[input.state.instrument]
  const cx = width / 2
  const [first, second] = instrument.game.split(' ') as [string, string]
  const shade = c.createLinearGradient(0, 0, 0, height)
  shade.addColorStop(0, 'rgba(8,3,6,0.72)')
  shade.addColorStop(0.42, 'rgba(8,3,6,0.12)')
  shade.addColorStop(0.7, 'rgba(8,3,6,0.1)')
  shade.addColorStop(1, 'rgba(8,3,6,0.78)')
  c.fillStyle = shade
  c.fillRect(0, 0, width, height)
  let y = unit * (tall ? 3.6 : 2.4)
  say(c, 'K I N D   B A N D   P R E S E N T S', cx, y, unit * 0.98, {
    align: 'center',
    color: SOFT,
    width: width * 0.86,
  })
  if (tall) {
    y += unit * 4
    const size = marquee(c, first, cx, y, unit * 6, width * 0.92)
    y += size * 0.94
    marquee(c, second, cx, y, size * 0.98, width * 0.92)
    y += size * 0.78
  } else {
    y += unit * 4.2
    const size = marquee(c, instrument.game, cx, y, unit * 6.4, width * 0.86)
    y += size * 0.74
  }
  rule(c, cx, y, Math.min(width * 0.7, unit * 26), unit)
  const cta = input.layout.buttons.find((button) => button.kind === 'primary')
  if (cta)
    outlined(
      c,
      instrument.tagline,
      cx,
      cta.y - unit * 1.7,
      unit * 1.45,
      CREAM,
      'center',
      TEXT,
      '700',
    )
}

function drawSetlist(c: Ctx, input: PaintInput) {
  const { layout, state } = input
  const { unit, tall } = layout
  const p = layout.panel!
  const back = layout.buttons[0]!
  marquee(
    c,
    "Tonight's programme",
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * (tall ? 1.9 : 2.3),
    p.w - back.w * 2 - unit * 4,
  )
  const d = layout.detail!
  const song = HERO_SONGS.find((s) => s.id === state.songId)
  const title = song?.title ?? 'Bring your own recording'
  const credit = song?.credit ?? 'From this device'
  const blurb =
    song?.blurb ??
    'Got the one with the famous cowbell? Open your copy and play along. It stays with you.'
  const best = state.best[bestKey(state.songId, state.instrument, state.level)]
  c.save()
  plate(c, d, unit * 0.5)
  c.fillStyle = 'rgba(0,0,0,0.32)'
  c.fill()
  const pad = unit * 0.9
  const cover = songCover(state.songId)
  const side = cover ? Math.min(d.h - pad * 1.4, d.w * 0.39) : 0
  if (cover)
    drawCover(
      c,
      cover,
      {
        x: d.x + d.w - side - pad * 0.7,
        y: d.y + (d.h - side) / 2,
        w: side,
        h: side,
      },
      unit * 0.4,
      Math.max(1.4, unit * 0.1),
      gold(c, d.y, d.h),
    )
  const room = d.w - pad * 2 - (cover ? side + unit * 0.45 : 0)
  if (tall) {
    say(c, credit, d.x + pad, d.y + pad + unit * 0.2, unit * 0.86, {
      color: GOLD,
      width: room,
    })
    paragraph(c, blurb, d.x + pad, d.y + pad + unit * 1.1, unit * 0.98, room, {
      color: CREAM,
      lines: 3,
    })
  } else {
    let y = d.y + pad
    const face = (size: number) => (c.font = `400 ${size}px ${DISPLAY}`)
    face(unit * 1.7)
    // A name that nearly fits goes on one line; two lines sit closer, so the best score keeps its place.
    const size = unit * 1.7 * Math.min(1, room / c.measureText(title).width)
    const single = size > unit * 1.34
    face(single ? size : unit * 1.55)
    const lines = single ? [title] : wrap(c, title, room)
    c.fillStyle = CREAM
    c.textBaseline = 'top'
    c.textAlign = 'left'
    lines.slice(0, 2).forEach((line) => {
      c.fillText(line, d.x + pad, y)
      y += unit * (single ? 1.95 : 1.7)
    })
    say(c, credit, d.x + pad, y + unit * 0.6, unit * 0.92, {
      color: GOLD,
      width: room,
    })
    y += unit * 1.5
    y += paragraph(c, blurb, d.x + pad, y, unit * 1.05, room, {
      color: SOFT,
      lines: 3,
    })
    const foot = d.y + d.h - pad - unit * 0.4
    if (foot > y + unit * 0.3) {
      const line = best
        ? `Best: ${best.score.toLocaleString('en-US')}`
        : song
          ? `Written to flatter the ${song.bestOn}`
          : 'Your file is never uploaded'
      say(c, line, d.x + pad, foot, unit * 0.92, {
        color: best ? '#ffe2a0' : SOFT,
        width: room,
      })
    }
  }
  c.restore()
}

function drawRecording(c: Ctx, input: PaintInput) {
  const { layout, state } = input
  const { unit } = layout
  const p = layout.panel!
  const back = layout.buttons[0]!
  const cx = p.x + p.w / 2
  marquee(
    c,
    'Your own copy',
    cx,
    back.y + back.h / 2,
    unit * 2,
    p.w - back.w * 2 - unit * 3,
  )
  const d = layout.detail!
  const { recording } = state
  if (recording.state === 'ready') {
    say(c, recording.name, cx, d.y + unit * 0.8, unit * 1.25, {
      align: 'center',
      weight: '700',
      width: d.w,
    })
    say(
      c,
      `${Math.round(recording.bpm)} beats a minute · ${state.instrument} ${recording.nudge === 0 ? 'on the beat' : `${Math.abs(recording.nudge)} ms ${recording.nudge > 0 ? 'later' : 'earlier'}`}`,
      cx,
      d.y + unit * 2.5,
      unit * 0.98,
      { align: 'center', color: GOLD, width: d.w },
    )
    paragraph(
      c,
      recording.message ||
        'Press Hear it. If your part sits off the beat, move it earlier or later until it feels right.',
      cx,
      d.y + unit * 3.8,
      unit * 0.98,
      d.w * 0.92,
      { align: 'center', lines: 4 },
    )
    return
  }
  let y = d.y + unit * 0.4
  const lines =
    recording.state === 'listening'
      ? ['Listening for the beat', recording.name]
      : recording.state === 'failed'
        ? ['That one would not open', recording.message]
        : [
            'Somebody asked for more cowbell',
            `Open a song you own and I will find its beat and write you a ${state.instrument} part. Yes, that song. You know the one.`,
            'The file stays on this device. Nothing is uploaded.',
          ]
  y += unit
  instrumentMark(
    c,
    state.instrument,
    cx,
    y + unit * 1.6,
    unit * 1.9,
    gold(c, y, unit * 3.4),
  )
  y += unit * 4.9
  say(c, lines[0]!, cx, y, unit * 1.6, {
    family: DISPLAY,
    align: 'center',
    width: d.w,
  })
  y += unit * 1.8
  for (const line of lines.slice(1))
    y +=
      paragraph(c, line, cx, y, unit * 1.05, d.w * 0.94, {
        align: 'center',
        lines: 4,
      }) +
      unit * 0.7
  if (recording.state === 'listening')
    bar(
      c,
      { x: cx - d.w * 0.35, y: y + unit * 0.4, w: d.w * 0.7, h: unit * 0.7 },
      recording.progress,
    )
}

export function bar(
  c: Ctx,
  rect: Rect,
  value: number,
  fill: string | CanvasGradient = GOLD,
) {
  c.fillStyle = 'rgba(0,0,0,0.5)'
  c.fillRect(rect.x, rect.y, rect.w, rect.h)
  c.fillStyle = fill
  c.fillRect(
    rect.x + 1.5,
    rect.y + 1.5,
    Math.max(0, (rect.w - 3) * Math.min(1, value)),
    rect.h - 3,
  )
  c.lineWidth = 1
  c.strokeStyle = 'rgba(242,192,99,0.65)'
  c.strokeRect(rect.x, rect.y, rect.w, rect.h)
}

function drawSettings(c: Ctx, input: PaintInput) {
  const { layout, state } = input
  const { unit } = layout
  const p = layout.panel!
  const back = layout.buttons[0]!
  marquee(
    c,
    'Settings',
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * 2.2,
    p.w - back.w * 2 - unit * 3,
  )
  const find = (id: string) =>
    layout.buttons.find((button) => button.id === id)!
  const label = (id: string, text: string) => {
    const at = find(id)
    say(c, text, back.x, at.y + at.h / 2, unit * 1.08, {
      width: at.x - back.x - unit * 0.6,
    })
  }
  for (const [id, text, value] of [
    ['music', 'Orchestra', state.settings.music],
    ['instrument-level', 'Your instrument', state.settings.instrument],
    ['crowd', 'The house', state.settings.crowd],
  ] as const) {
    label(`${id}:down`, text)
    const a = find(`${id}:down`)
    const b = find(`${id}:up`)
    bar(
      c,
      {
        x: a.x + a.w + unit * 0.7,
        y: a.y + a.h / 2 - unit * 0.42,
        w: b.x - a.x - a.w - unit * 1.4,
        h: unit * 0.84,
      },
      value / 1.2,
    )
  }
  label('still:off', 'Motion')
  label('picture:auto', 'Picture')
  label('to-timing', 'Timing')
}

function drawTiming(c: Ctx, input: PaintInput) {
  const { layout, state, timing } = input
  const { unit } = layout
  const p = layout.panel!
  const back = layout.buttons[0]!
  const cx = p.x + p.w / 2
  marquee(
    c,
    'Timing',
    cx,
    back.y + back.h / 2,
    unit * 2.2,
    p.w - back.w * 2 - unit * 3,
  )
  const d = layout.detail!
  say(
    c,
    `${state.settings.nudge > 0 ? '+' : ''}${state.settings.nudge} ms`,
    cx,
    d.y + unit * 1.6,
    unit * 2.5,
    {
      family: DISPLAY,
      align: 'center',
      color: timing.pulse > 0.4 ? '#ffffff' : GOLD,
    },
  )
  const line =
    timing.taps === 0
      ? 'Wireless headphones run late. Tap along with the click and I will learn by how much.'
      : timing.taps < 8
        ? `${8 - timing.taps} more`
        : `Set. Your ${{ triangle: 'ting', cowbell: 'clonk', spoons: 'clack', harmonica: 'wail' }[state.instrument]} now lands when you mean it to.`
  paragraph(c, line, cx, d.y + unit * 3.6, unit * 1.05, d.w * 0.92, {
    align: 'center',
    lines: 3,
  })
}

function drawPaused(c: Ctx, input: PaintInput) {
  const p = input.layout.panel!
  const { unit } = input.layout
  const cx = p.x + p.w / 2
  marquee(c, 'Intermission', cx, p.y + unit * 2.7, unit * 2.6, p.w - unit * 3)
  say(
    c,
    'The violins are pretending to tune.',
    cx,
    p.y + unit * 4.9,
    unit * 0.98,
    { align: 'center', color: SOFT, width: p.w - unit * 3 },
  )
}

function drawResults(c: Ctx, input: PaintInput) {
  const { layout, results, state } = input
  if (!results) return
  const { unit, tall } = layout
  const p = layout.panel!
  const d = layout.detail!
  const { result, age } = results
  const cx = p.x + p.w / 2
  let y = d.y + unit * 1.1
  say(c, results.songTitle, cx, y, unit * 1.15, {
    align: 'center',
    color: SOFT,
    width: d.w,
  })
  y += unit * 3
  const r = unit * (tall ? 1.75 : 1.9)
  for (let i = 0; i < 5; i++) {
    const lit = i < result.stars
    const born = Math.min(1, Math.max(0, (age - 0.35 - i * 0.28) / 0.3))
    const x = cx + (i - 2) * r * 2.35
    starPath(c, x, y, r)
    c.fillStyle = 'rgba(255,236,205,0.1)'
    c.fill()
    c.lineWidth = 1.2
    c.strokeStyle = 'rgba(242,192,99,0.4)'
    c.stroke()
    if (!lit || born <= 0) continue
    const over = 1 + Math.sin(born * Math.PI) * 0.45
    c.save()
    c.shadowColor = 'rgba(255,190,80,0.9)'
    c.shadowBlur = unit * 1.3 * born
    starPath(c, x, y, r * born * over)
    c.fillStyle = gold(c, y - r, r * 2)
    c.fill()
    c.restore()
  }
  y += r + unit * 2
  marquee(
    c,
    state.instrument === 'harmonica'
      ? ''
      : titleFor(state.instrument, result.stars),
    cx,
    y,
    unit * (tall ? 2.1 : 2.4),
    d.w,
  )
  y += unit * 2.6
  const shown = Math.round(
    result.score * Math.min(1, Math.max(0, (age - 0.4) / 1.3)),
  )
  say(c, shown.toLocaleString('en-US'), cx, y, unit * 2.6, {
    align: 'center',
    weight: '700',
  })
  if (results.record && age > 1.8)
    say(c, 'A personal best', cx, y + unit * 1.75, unit * 0.98, {
      align: 'center',
      color: GOLD,
    })
  y += unit * (results.record ? 3.2 : 2.3)
  const stats = [
    ['Accuracy', `${Math.round(result.accuracy * 100)}%`],
    ['Best run', String(result.bestCombo)],
    ['Perfect', `${result.counts.perfect} of ${result.total}`],
    ['Unwritten', String(result.strays)],
  ] as const
  const each = d.w / 4
  stats.forEach(([name, value], i) => {
    const x = d.x + each * (i + 0.5)
    say(c, value, x, y, unit * 1.4, {
      align: 'center',
      weight: '700',
      width: each * 0.94,
    })
    say(c, name, x, y + unit * 1.35, unit * 0.84, {
      align: 'center',
      color: SOFT,
      width: each * 0.94,
    })
  })
  y += unit * 2.9
  rule(c, cx, y, d.w * 0.8, unit * 0.8)
  y += unit * 0.95
  const [quote = '', paper = ''] = results.review.length
    ? results.review
    : reviewFor(state.instrument, result.stars)
  const size = unit * (tall ? 1.1 : 1.18)
  y += paragraph(c, quote, cx, y, size, d.w * 0.94, {
    align: 'center',
    color: CREAM,
    lines: 4,
  })
  if (y + unit < d.y + d.h + unit)
    say(c, paper, cx, y + unit * 0.7, unit * 0.88, {
      align: 'center',
      color: GOLD,
      width: d.w,
    })
}

// --------------------------------------------------------------- on stage

function drawGauge(c: Ctx, button: UiButton, hud: HudView, input: PaintInput) {
  const { x, y, w, h } = button
  const cx = x + w / 2
  const cy = y + h * 0.47
  const r = w * 0.36
  const { instrument } = input.state
  const shape = (scale: number) => {
    c.beginPath()
    if (instrument === 'spoons') {
      // The bowl of a spoon, tip down, filling like one.
      const wide = r * 0.98 * scale
      const foot = cy + r * 0.92 * scale
      const brim = cy - r * 0.92 * scale
      c.moveTo(cx, foot)
      c.bezierCurveTo(
        cx + wide * 0.85,
        foot,
        cx + wide * 1.32,
        brim + r * 0.25 * scale,
        cx + r * 0.13,
        brim,
      )
      c.lineTo(cx - r * 0.13, brim)
      c.bezierCurveTo(
        cx - wide * 1.32,
        brim + r * 0.25 * scale,
        cx - wide * 0.85,
        foot,
        cx,
        foot,
      )
    } else if (instrument === 'cowbell') {
      c.moveTo(cx - r * 0.52 * scale, cy - r * 0.8 * scale)
      c.lineTo(cx + r * 0.52 * scale, cy - r * 0.8 * scale)
      c.lineTo(cx + r * scale, cy + r * 0.82 * scale)
      c.lineTo(cx - r * scale, cy + r * 0.82 * scale)
    } else {
      c.moveTo(cx, cy - r * scale)
      c.lineTo(cx + r * 1.08 * scale, cy + r * 0.82 * scale)
      c.lineTo(cx - r * 1.08 * scale, cy + r * 0.82 * scale)
    }
    c.closePath()
  }
  c.save()
  c.lineJoin = 'round'
  shape(1.12)
  c.fillStyle = 'rgba(14,7,10,0.72)'
  c.fill()
  const beat = 0.5 + 0.5 * Math.sin(input.time * 7)
  if (hud.ready || hud.unleashed) {
    c.shadowColor = `rgba(120,220,255,${0.5 + 0.5 * beat})`
    c.shadowBlur = w * 0.2
  }
  c.lineWidth = w * 0.045
  c.strokeStyle = gold(c, y, h)
  c.stroke()
  c.shadowBlur = 0
  c.save()
  shape(0.94)
  c.clip()
  const top = cy - r
  const full = r * 1.86
  const level = full * Math.min(1, hud.grandeur)
  const fill = c.createLinearGradient(0, top, 0, top + full)
  fill.addColorStop(0, '#e8fbff')
  fill.addColorStop(0.5, '#5fd4ff')
  fill.addColorStop(1, '#2b6bff')
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(x, top + full)
  for (let i = 0; i <= 12; i++)
    c.lineTo(
      x + (w * i) / 12,
      top +
        full -
        level +
        Math.sin(i * 1.1 + input.time * 4) * w * 0.012 * (level > 1 ? 1 : 0),
    )
  c.lineTo(x + w, top + full)
  c.fill()
  // The line to reach before it can be let go.
  c.fillStyle = 'rgba(255,255,255,0.5)'
  c.fillRect(x, top + full * 0.5 - 0.75, w, 1.5)
  c.restore()
  say(
    c,
    hud.unleashed ? 'GRANDEUR!' : hud.ready ? 'UNLEASH' : 'Grandeur',
    cx,
    y + h * 0.93,
    w * (hud.ready || hud.unleashed ? 0.155 : 0.13),
    {
      align: 'center',
      weight: '700',
      color: hud.ready || hud.unleashed ? '#c8f3ff' : SOFT,
      width: w * 1.05,
    },
  )
  c.restore()
}

export function outlined(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string | CanvasGradient,
  align: CanvasTextAlign,
  family = DISPLAY,
  weight = '400',
) {
  c.font = `${weight} ${size}px ${family}`
  c.textAlign = align
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.lineWidth = size * 0.17
  c.strokeStyle = 'rgba(20,6,10,0.88)'
  c.strokeText(text, x, y)
  c.fillStyle = color
  c.fillText(text, x, y)
}

function drawHud(c: Ctx, input: PaintInput) {
  const { hud, layout } = input
  if (!hud) return
  const { width, height, unit, tall } = layout
  const edge = Math.max(10, unit)
  const pause = layout.buttons.find((button) => button.id === 'pause')!

  // Score, run and multiplier.
  const x = edge
  outlined(
    c,
    hud.score.toLocaleString('en-US'),
    x,
    edge + unit * 1.25,
    unit * 2.7,
    gold(c, edge, unit * 2.6),
    'left',
  )
  const chip = unit * 1.15
  const cy = edge + unit * 4
  c.beginPath()
  c.arc(x + chip, cy, chip, 0, Math.PI * 2)
  c.fillStyle = hud.unleashed
    ? '#2b8cff'
    : hud.multiplier > 1
      ? '#a8202f'
      : 'rgba(18,10,12,0.75)'
  c.fill()
  c.lineWidth = unit * 0.14
  c.strokeStyle = GOLD
  c.stroke()
  say(c, `${hud.multiplier}×`, x + chip, cy, unit * 1.12, {
    align: 'center',
    weight: '700',
  })
  if (hud.combo > 1) {
    outlined(
      c,
      String(hud.combo),
      x + chip * 2.5,
      cy - unit * 0.1,
      unit * 1.7,
      CREAM,
      'left',
      TEXT,
      '700',
    )
    const w = c.measureText(String(hud.combo)).width
    outlined(
      c,
      'in a row',
      x + chip * 2.5 + w + unit * 0.45,
      cy + unit * 0.12,
      unit * 0.95,
      SOFT,
      'left',
      TEXT,
    )
  }

  // The house: how they feel, and how far through the evening.
  const meterW = Math.min(
    unit * 15,
    tall ? pause.x - edge - unit * 12.5 : width * 0.26,
  )
  const right = pause.x - unit * 0.8
  const mx = right - meterW
  const my = pause.y + unit * 0.1
  if (meterW > unit * 5) {
    const mood =
      hud.mood < 0.25
        ? 'Crickets'
        : hud.mood < 0.5
          ? 'Polite'
          : hud.mood < 0.75
            ? 'Rapt'
            : hud.mood < 0.95
              ? 'On their feet'
              : 'Delirious'
    const g = c.createLinearGradient(mx, 0, mx + meterW, 0)
    g.addColorStop(0, '#7f3cff')
    g.addColorStop(0.5, '#ff4f6e')
    g.addColorStop(1, '#ffd25e')
    bar(c, { x: mx, y: my, w: meterW, h: unit * 0.82 }, hud.mood, g)
    outlined(
      c,
      mood,
      right,
      my + unit * 1.75,
      unit * 0.98,
      CREAM,
      'right',
      TEXT,
      '700',
    )
    c.fillStyle = 'rgba(255,240,215,0.22)'
    c.fillRect(mx, my + unit * 1.05, meterW, 2)
    c.fillStyle = CREAM
    c.fillRect(
      mx,
      my + unit * 1.05,
      meterW * Math.min(1, Math.max(0, hud.progress)),
      2,
    )
  }

  const gauge = layout.buttons.find((button) => button.id === 'unleash')
  if (gauge) drawGauge(c, gauge, hud, input)

  // Which key is which, until the player has the idea.
  if (hud.hintFade > 0.01) {
    c.save()
    c.globalAlpha = hud.hintFade
    for (const hint of hud.hints) {
      const size = unit * (tall ? 1.5 : 1.8)
      if (hint.key) {
        const box = {
          x: hint.x - size * 0.85,
          y: hint.y - size * 0.75,
          w: size * 1.7,
          h: size * 1.5,
        }
        plate(c, box, size * 0.24)
        c.fillStyle = 'rgba(16,8,11,0.86)'
        c.fill()
        c.lineWidth = 1.4
        c.strokeStyle = GOLD
        c.stroke()
        say(c, hint.key, hint.x, hint.y, size * 0.84, {
          align: 'center',
          weight: '700',
        })
      }
      outlined(
        c,
        hint.name,
        hint.x,
        hint.y + size * (hint.key ? 1.25 : 0.1),
        size * 0.62,
        CREAM,
        'center',
        TEXT,
        '700',
      )
    }
    c.restore()
  }

  if (hud.hold) {
    const { x: hx, y: hy, held } = hud.hold
    outlined(
      c,
      held ? 'Hold' : 'Hold on',
      hx,
      hy,
      unit * 1.15,
      held ? '#fff6d8' : GOLD,
      'center',
      TEXT,
      '700',
    )
  }

  for (const pop of hud.pops) {
    const life = pop.age / 0.7
    if (life >= 1) continue
    const size =
      unit *
      (pop.tone === 'perfect' ? 1.95 : pop.tone === 'gold' ? 1.7 : 1.45) *
      (1 + 0.5 * Math.exp(-pop.age * 18))
    c.save()
    c.globalAlpha = Math.min(1, (1 - life) * 2.2)
    const color =
      pop.tone === 'miss'
        ? '#c9b8c6'
        : pop.tone === 'gold'
          ? '#ffe08a'
          : pop.tone === 'perfect'
            ? '#fffaf0'
            : pop.color
    outlined(
      c,
      pop.text,
      pop.x,
      pop.y - life * unit * 2.4,
      size,
      color,
      'center',
    )
    c.restore()
  }

  // The song announces itself, then leaves.
  const middle = height * (tall ? 0.42 : 0.5)
  if (hud.elapsed < 3.4 && !hud.banner) {
    const seen =
      Math.min(1, hud.elapsed * 3) *
      Math.min(1, Math.max(0, (3.4 - hud.elapsed) * 2))
    c.save()
    c.globalAlpha = seen
    const size = marquee(
      c,
      hud.title,
      width / 2,
      middle,
      unit * (tall ? 2.6 : 3.4),
      width * 0.88,
    )
    outlined(
      c,
      hud.credit,
      width / 2,
      middle + size * 1.05,
      unit * 1.05,
      SOFT,
      'center',
      TEXT,
    )
    c.restore()
  }
  if (hud.banner) {
    const { age } = hud.banner
    c.save()
    c.globalAlpha =
      Math.min(1, age * 8) * Math.min(1, Math.max(0, (2.1 - age) * 2.4))
    const grow = 1 + 0.3 * Math.exp(-age * 12)
    const size = marquee(
      c,
      hud.banner.text,
      width / 2,
      middle,
      unit * (tall ? 2.6 : 3.5) * grow,
      width * 0.9,
    )
    if (hud.banner.detail)
      outlined(
        c,
        hud.banner.detail,
        width / 2,
        middle + size * 1.05,
        unit * 1.2,
        CREAM,
        'center',
        TEXT,
        '700',
      )
    c.restore()
  } else if (hud.count > 0) {
    marquee(c, String(hud.count), width / 2, middle, unit * 6, width * 0.8)
  } else if (hud.rest && hud.rest.words[0]) {
    const [head, line] = hud.rest.words
    c.save()
    c.globalAlpha = 0.94
    marquee(c, head, width / 2, middle, unit * (tall ? 2.8 : 3.4), width * 0.8)
    outlined(
      c,
      line,
      width / 2,
      middle + unit * 2.7,
      fit(c, line, TEXT, unit * 1.25, width * 0.86, '700'),
      CREAM,
      'center',
      TEXT,
      '700',
    )
    outlined(
      c,
      String(Math.ceil(hud.rest.seconds)),
      width / 2,
      middle + unit * 5,
      unit * 2.2,
      GOLD,
      'center',
    )
    c.restore()
  }
}

export function paintUi(c: Ctx, input: PaintInput) {
  const { layout, state } = input
  const { width, height, unit } = layout
  c.clearRect(0, 0, width, height)
  c.save()
  if (input.poster) drawPoster(c, input, input.poster)
  if (state.screen === 'play') drawHud(c, input)
  else {
    if (state.screen !== 'title') {
      c.fillStyle =
        state.screen === 'loading' ? 'rgba(8,3,6,0.35)' : 'rgba(8,3,6,0.46)'
      c.fillRect(0, 0, width, height)
    }
    if (layout.panel) panel(c, layout.panel, unit)
    if (state.screen === 'title') drawTitle(c, input)
    else if (state.screen === 'loading') {
      drawTitle(c, input)
      const w = Math.min(width * 0.7, unit * 22)
      bar(
        c,
        { x: (width - w) / 2, y: height - unit * 4.6, w, h: unit * 0.8 },
        input.progress,
      )
      say(
        c,
        input.failure || input.loadingLine,
        width / 2,
        height - unit * 2.6,
        unit * 1.05,
        { align: 'center', width: width * 0.88 },
      )
    } else if (state.screen === 'setlist') drawSetlist(c, input)
    else if (state.screen === 'recording') drawRecording(c, input)
    else if (state.screen === 'settings') drawSettings(c, input)
    else if (state.screen === 'timing') drawTiming(c, input)
    else if (state.screen === 'paused') drawPaused(c, input)
    else if (state.screen === 'results') drawResults(c, input)
  }
  for (const button of layout.buttons) drawButton(c, button, input)
  c.restore()
}
