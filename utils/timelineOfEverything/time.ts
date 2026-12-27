export const BIG_BANG = -13_787_000_000
export const PRESENT = 2026
export const PRESENT_EPOCH = 1950

export type Chapter = {
  id: string
  name: string
  from: number
  to: number
  color: string
}

export const yearsAgo = (ago: number) => PRESENT_EPOCH - ago
export const bce = (year: number) => 1 - year

export const CHAPTERS: Chapter[] = [
  {
    id: 'cosmos',
    name: 'Before Earth',
    from: BIG_BANG,
    to: yearsAgo(4.567e9),
    color: '#8f7bd8',
  },
  {
    id: 'first-earth',
    name: 'First Earth',
    from: yearsAgo(4.567e9),
    to: yearsAgo(4e9),
    color: '#d0417e',
  },
  {
    id: 'microbes',
    name: 'Microbes only',
    from: yearsAgo(4e9),
    to: yearsAgo(538.8e6),
    color: '#ef6a7b',
  },
  {
    id: 'paleozoic',
    name: 'Paleozoic',
    from: yearsAgo(538.8e6),
    to: yearsAgo(251.9e6),
    color: '#99c08d',
  },
  {
    id: 'mesozoic',
    name: 'Mesozoic',
    from: yearsAgo(251.9e6),
    to: yearsAgo(66e6),
    color: '#67c5ca',
  },
  {
    id: 'cenozoic',
    name: 'Cenozoic',
    from: yearsAgo(66e6),
    to: yearsAgo(330e3),
    color: '#f2d94e',
  },
  {
    id: 'people',
    name: 'People, walking',
    from: yearsAgo(330e3),
    to: bce(9700),
    color: '#eda35a',
  },
  {
    id: 'settled',
    name: 'Fields and cities',
    from: bce(9700),
    to: 500,
    color: '#e2794a',
  },
  {
    id: 'crossings',
    name: 'Crossings',
    from: 500,
    to: 1750,
    color: '#cf9b5e',
  },
  {
    id: 'lately',
    name: 'Lately',
    from: 1750,
    to: PRESENT,
    color: '#e9c98f',
  },
]

export const clampMoment = (moment: number) =>
  Math.min(PRESENT, Math.max(BIG_BANG, moment))

export function chapterAt(moment: number): Chapter {
  return (
    CHAPTERS.find((chapter) => moment <= chapter.to) ??
    CHAPTERS[CHAPTERS.length - 1]!
  )
}

export function overviewFraction(moment: number): number {
  const at = clampMoment(moment)
  const chapter = chapterAt(at)
  const within = (at - chapter.from) / (chapter.to - chapter.from)
  return (CHAPTERS.indexOf(chapter) + within) / CHAPTERS.length
}

export function momentAtOverview(fraction: number): number {
  const scaled = Math.min(1, Math.max(0, fraction)) * CHAPTERS.length
  const index = Math.min(CHAPTERS.length - 1, Math.floor(scaled))
  const chapter = CHAPTERS[index]!
  return chapter.from + (scaled - index) * (chapter.to - chapter.from)
}

const trim = (value: number, digits: number) =>
  Number(value.toPrecision(digits)).toLocaleString('en-US', {
    maximumFractionDigits: 3,
  })

export type MomentLabel = { value: string; unit: string }

export function formatMoment(moment: number, digits = 3): MomentLabel {
  const ago = PRESENT_EPOCH - moment
  if (ago >= 1e9)
    return { value: trim(ago / 1e9, digits), unit: 'billion years ago' }
  if (ago >= 1e6)
    return { value: trim(ago / 1e6, digits), unit: 'million years ago' }
  if (ago >= 12_000) return { value: trim(ago, digits), unit: 'years ago' }
  const year = Math.floor(moment)
  return year <= 0
    ? { value: String(1 - year), unit: 'BCE' }
    : { value: String(year), unit: 'CE' }
}

export function formatGap(years: number): string {
  const gap = Math.abs(years)
  if (gap >= 1e9) return `${trim(gap / 1e9, 2)} billion years`
  if (gap >= 1e6) return `${trim(gap / 1e6, 2)} million years`
  if (gap >= 1e4) return `${trim(gap, 2)} years`
  const whole = Math.round(gap)
  return whole === 1 ? '1 year' : `${whole.toLocaleString('en-US')} years`
}

export const MIN_SPAN = 20
export const MAX_SPAN = 2 * (PRESENT - BIG_BANG)

export const clampSpan = (span: number) =>
  Math.min(MAX_SPAN, Math.max(MIN_SPAN, span))

export function niceStep(span: number, wanted = 5): number {
  const rough = span / wanted
  const power = 10 ** Math.floor(Math.log10(rough))
  const lead = rough / power
  const nice = lead < 1.5 ? 1 : lead < 3.5 ? 2 : lead < 7.5 ? 5 : 10
  return Math.max(1, nice * power)
}

export type Tick = { moment: number; label: string; offset: number }

export function ticksFor(center: number, span: number, wanted = 5): Tick[] {
  const step = niceStep(span, wanted)
  const deep = PRESENT_EPOCH - center > 12_000
  const origin = deep ? PRESENT_EPOCH : 0
  const from = clampMoment(center - span / 2)
  const to = clampMoment(center + span / 2)
  const ticks: Tick[] = []
  const first = Math.ceil((from - origin) / step)
  const last = Math.floor((to - origin) / step)
  for (let index = first; index <= last; index += 1) {
    const moment =
      origin + index * step + (!deep && index <= 0 && step > 1 ? 1 : 0)
    if (deep && moment >= PRESENT_EPOCH) continue
    ticks.push({
      moment,
      label: tickLabel(moment, deep),
      offset: (moment - center) / span,
    })
  }
  return ticks
}

function tickLabel(moment: number, deep: boolean): string {
  const ago = PRESENT_EPOCH - moment
  if (deep && ago < 1e6) return `${trim(ago, 4)} ago`
  const label = formatMoment(moment, 4)
  return `${label.value} ${label.unit.replace(' years ago', '')}`
}

export function spanAround(moments: number[], index: number): number {
  const at = moments[index]
  if (at === undefined) return MAX_SPAN
  const gaps = [moments[index - 1], moments[index + 1]]
    .filter((other): other is number => other !== undefined)
    .map((other) => Math.abs(other - at))
  return clampSpan((gaps.length ? Math.min(...gaps) : MAX_SPAN) * 2.6)
}
