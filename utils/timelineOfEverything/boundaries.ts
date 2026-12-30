import { projectPoint, shortestTurn, type AtlasView } from './projection'

export const BOUNDARY_FIRST = -3400
export const BOUNDARY_LAST = 2024
export const BOUNDARY_MAX_BYTES = 900_000
const begins = [
  -3400, -3000, -2600, -2200, -1800, -1400, -1000, -750, -500, -250, 0, 250,
  500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1550, 1600, 1650,
  1700, 1750, 1800, 1810, 1820, 1830, 1840, 1850, 1860, 1870, 1880, 1890, 1900,
  1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020,
]
export type BoundaryRow = [from: number, to: number, rings: number[][]]
export const BOUNDARY_CREDIT = 'Cliopatria (Bennett et al.) · CC BY 4.0'
export const BOUNDARY_SOURCE =
  'https://github.com/Seshat-Global-History-Databank/cliopatria/tree/04b4e06bb4cce4f4834a057efbd23d4453619256'

// Timeline astronomical year 0 = 1 BCE; source uses a negative BCE label.
export function boundaryYear(moment: number) {
  const year = Math.floor(moment)
  return year <= 0 ? year - 1 : year
}

export function boundaryShard(year: number) {
  if (!Number.isInteger(year) || year < BOUNDARY_FIRST || year > BOUNDARY_LAST)
    return null
  return begins.findLast((start) => start <= year) ?? null
}

export function activeBoundaries(rows: BoundaryRow[], year: number) {
  return rows.filter(([from, to]) => from <= year && year <= to)
}

export async function loadBoundaryShard(
  shard: number,
  signal: AbortSignal,
): Promise<BoundaryRow[]> {
  const response = await fetch(
    `/timeline-of-everything/boundaries/v022/${shard}.bin`,
    { signal },
  )
  if (!response.ok) throw new Error('Historical borders unavailable')
  if (!response.body) throw new Error('Historical border body unavailable')
  // Static gzip shards are intentionally served as files, not negotiated encoding.
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let data = '',
    length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > BOUNDARY_MAX_BYTES) {
      await reader.cancel()
      throw new Error('Historical border file too large')
    }
    data += decoder.decode(value, { stream: true })
  }
  data += decoder.decode()
  return JSON.parse(data) as BoundaryRow[]
}

export function drawBoundaries(
  canvas: HTMLCanvasElement,
  rows: BoundaryRow[],
  view: AtlasView,
  width: number,
  height: number,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx || !width || !height) return
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  ctx.clearRect(0, 0, width, height)
  if (!rows.length) return
  ctx.beginPath()
  for (const [, , lines] of rows)
    for (const line of lines) {
      let drawn = false
      let last = 0
      for (let i = 0; i < line.length; i += 2) {
        const lon = line[i]! / 100
        const lat = line[i + 1]! / 100
        const relative = shortestTurn(view.lon, lon)
        const point = projectPoint(view, width, height, lon, lat, false)
        if (point.visible) {
          const seam =
            view.projection !== 'globe' && Math.abs(relative - last) > 180
          if (drawn && !seam) ctx.lineTo(point.x, point.y)
          else ctx.moveTo(point.x, point.y)
        }
        drawn = point.visible
        last = relative
      }
    }
  ctx.lineWidth = 1.3
  ctx.strokeStyle = 'rgba(24, 28, 26, .67)'
  ctx.stroke()
  ctx.lineWidth = 0.6
  ctx.strokeStyle = 'rgba(254, 244, 213, .42)'
  ctx.stroke()
}
