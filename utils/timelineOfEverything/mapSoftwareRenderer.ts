import { RELIEF_FILE, TODAY_FILE, type AtlasMap } from './maps'
import type { AtlasRenderer } from './mapRenderer'
import {
  equalEarthInverse,
  mapCenterY,
  mapScale,
  type AtlasView,
} from './projection'

type Sheet = {
  width: number
  height: number
  data: Uint8Array
  half?: Sheet
}

const RAD = Math.PI / 180
const MOVING_PIXELS = 60_000

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const rgb = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

function sample(sheet: Sheet, u: number, v: number): number {
  const { width, height, data } = sheet
  const x = (((u % 1) + 1) % 1) * width - 0.5
  const y = Math.min(height - 1, Math.max(0, v * height - 0.5))
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const left = (x0 + width) % width
  const right = (x0 + 1) % width
  const top = y0 * width
  const bottom = Math.min(height - 1, y0 + 1) * width
  return mix(
    mix(data[top + left]!, data[top + right]!, fx),
    mix(data[bottom + left]!, data[bottom + right]!, fx),
    fy,
  )
}

function shore(sheet: Sheet, u: number, v: number, layer: 0 | 1 | null) {
  const row =
    layer === null ? v : (Math.min(0.9994, Math.max(0.0006, v)) + layer) / 2
  const s = (sample(sheet, u, row) / 255) * 2 - 1
  return Math.sign(s) * s * s * 9
}

function halve({ width, height, data }: Sheet): Sheet {
  const w = width >> 1
  const h = height >> 1
  const small = new Uint8Array(w * h)
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const at = y * 2 * width + x * 2
      small[y * w + x] =
        (data[at]! +
          data[at + 1]! +
          data[at + width]! +
          data[at + width + 1]!) >>
        2
    }
  return { width: w, height: h, data: small }
}

function fitted(sheet: Sheet, degPerPx: number): Sheet {
  let fit = sheet
  while (360 / fit.width < degPerPx * 0.75 && fit.width > 256)
    fit = fit.half ??= halve(fit)
  return fit
}

const ruled = (degrees: number, every: number, width: number) =>
  1 -
  smooth(
    width * 0.35,
    width * 1.1,
    Math.abs(degrees - Math.round(degrees / every) * every),
  )

export function createSoftwareAtlasRenderer(
  canvas: HTMLCanvasElement,
): AtlasRenderer | null {
  const context = canvas.getContext('2d')
  if (!context) return null
  const sheets = new Map<string, Promise<Sheet>>()
  const ready = new Map<string, Sheet>()
  const buffer = document.createElement('canvas')
  const bufferContext = buffer.getContext('2d')!

  function loadSheet(file: string): Promise<Sheet> {
    const known = sheets.get(file)
    if (known) return known
    const job = new Promise<Sheet>((resolve, reject) => {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.onload = () => {
        const { naturalWidth: width, naturalHeight: height } = image
        const page = document.createElement('canvas')
        page.width = width
        page.height = height
        const pen = page.getContext('2d', { willReadFrequently: true })!
        pen.drawImage(image, 0, 0)
        const pixels = pen.getImageData(0, 0, width, height).data
        const data = new Uint8Array(width * height)
        for (let at = 0; at < data.length; at += 1) data[at] = pixels[at * 4]!
        const sheet = { width, height, data }
        ready.set(file, sheet)
        resolve(sheet)
      }
      image.onerror = () => {
        sheets.delete(file)
        reject(new Error(`Map did not load: ${file}`))
      }
      image.src = file
    })
    sheets.set(file, job)
    return job
  }

  function painter(map: AtlasMap, degPerPx: number) {
    const land = ready.get(map.file)
    const fullRelief = ready.get(RELIEF_FILE)
    const today = ready.get(TODAY_FILE)
    if (!land || !fullRelief || !today) return null
    const relief = fitted(fullRelief, degPerPx)
    const deep = map.id.endsWith('ma')
    const { palette } = map
    const ink = rgb(palette.ink)
    const seaDeep = rgb(palette.seaDeep)
    const seaShallow = rgb(palette.seaShallow)
    const landLow = rgb(palette.landLow)
    const landHigh = rgb(palette.landHigh)
    const line = rgb(palette.line)
    const aa = degPerPx * 0.75
    return (lon: number, lat: number, hatch: number, out: number[]) => {
      const u = lon / 360 + 0.5
      const v = 0.5 - lat / 180
      const d = shore(land, u, v, deep ? 0 : null)
      let onLand = smooth(-aa, aa, d)
      const off = Math.max(-d, 0)
      let sea: number
      let ground: number
      let home = 0
      let drowned = 0
      let shade = 0
      if (deep) {
        sea = Math.exp(-off / 3) * 0.72
        ground = Math.min(1, Math.max(0, d / 2.4)) * 0.8
        home =
          (1 - smooth(aa * 0.4, aa * 1.5, Math.abs(shore(land, u, v, 1)))) *
          0.34
        onLand *= 0.4 + 0.6 * smooth(-0.1, 0.9, d)
      } else {
        const rise = sample(relief, u, v) / 255
        drowned = 1 - smooth(-aa, aa, shore(today, u, v, null))
        sea = rise
        shade = (rise - 0.5) * (1 - drowned)
        ground = Math.min(1, Math.max(0, 0.62 + shade * 1.5))
      }
      let rings = 0
      for (let index = 0; index < 4; index += 1) {
        const ring = 0.55 + index * (0.62 + index * 0.09)
        rings = Math.max(
          rings,
          (1 - smooth(aa * 0.5, aa * 1.6, Math.abs(off - ring))) *
            (0.42 - index * 0.1),
        )
      }
      rings *= deep ? 0.35 : 0.6
      const edge = deep
        ? 0
        : (1 - smooth(aa * 0.5, aa * 1.6, Math.abs(d))) * 0.7
      const lines =
        Math.max(
          ruled(lat, 30, aa * 1.4),
          Math.abs(lat) < 75
            ? ruled(lon, 30, (aa * 1.4) / Math.max(Math.cos(lat * RAD), 0.1))
            : 0,
        ) * 0.15
      const lift = 1 + Math.min(0.3, Math.max(-0.3, shade)) * 0.8
      for (let c = 0; c < 3; c += 1) {
        const water = mix(
          mix(seaDeep[c]!, seaShallow[c]!, sea),
          line[c]!,
          rings,
        )
        let earth = mix(landLow[c]!, landHigh[c]!, ground) * lift
        if (deep) earth = mix(earth, ink[c]!, home)
        else if (drowned)
          earth = mix(
            earth,
            mix(landLow[c]!, seaShallow[c]!, 0.35 + hatch * 0.3),
            drowned * 0.8,
          )
        out[c] = mix(
          mix(mix(water, earth, onLand), ink[c]!, edge),
          line[c]!,
          lines,
        )
      }
    }
  }

  return {
    async load(map) {
      await Promise.all([RELIEF_FILE, TODAY_FILE, map.file].map(loadSheet))
    },
    draw(view: AtlasView, from, to, blend, moving) {
      const cell = moving
        ? Math.max(1, Math.sqrt((canvas.width * canvas.height) / MOVING_PIXELS))
        : 1
      const width = Math.max(1, Math.ceil(canvas.width / cell))
      const height = Math.max(1, Math.ceil(canvas.height / cell))
      const scale = mapScale(view.projection, width, height) * (view.zoom ?? 1)
      const degPerPx = 1 / scale / RAD
      const paintFrom = blend < 1 ? painter(from, degPerPx) : null
      const paintTo = painter(to, degPerPx)
      if (!paintTo) return
      const image = bufferContext.createImageData(width, height)
      const pixels = image.data
      const flip = view.southUp ? -1 : 1
      const globe = view.projection === 'globe'
      const cosTilt = Math.cos(view.lat * RAD)
      const sinTilt = Math.sin(view.lat * RAD)
      const air = rgb(to.palette.seaShallow)
      const first = [0, 0, 0]
      const second = [0, 0, 0]
      for (let row = 0; row < height; row += 1) {
        const y = ((height / 2 - row - 0.5) / scale) * flip + mapCenterY(view)
        const middle = globe ? null : equalEarthInverse(0, y)
        if (!globe && !middle) continue
        const lat = middle?.[1] ?? 0
        const perX = globe ? 0 : equalEarthInverse(0.1, y)![0] / 0.1
        for (let column = 0; column < width; column += 1) {
          const x = ((column + 0.5 - width / 2) / scale) * flip
          const at = (row * width + column) * 4
          let lonHere: number
          let latHere = lat
          let light: number
          let cover: number
          if (globe) {
            const r = Math.hypot(x, y)
            if (r >= 1) {
              const glow = Math.exp(-(r - 1) * 16) * 0.36
              if (glow < 0.01) continue
              for (let c = 0; c < 3; c += 1) pixels[at + c] = air[c]!
              pixels[at + 3] = glow * 255
              continue
            }
            const z = Math.sqrt(1 - r * r)
            latHere =
              Math.asin(Math.max(-1, Math.min(1, y * cosTilt + z * sinTilt))) /
              RAD
            lonHere = Math.atan2(x, z * cosTilt - y * sinTilt) / RAD + view.lon
            light = 0.4 + 0.68 * z ** 0.55
            cover = smooth(0, 1.6, (1 - r) * scale)
          } else {
            const turn = x * perX
            cover = Math.min(1, ((180 - Math.abs(turn)) / perX) * scale + 0.5)
            if (cover <= 0) continue
            lonHere = turn + view.lon
            light =
              1 - 0.22 * smooth(0.55, 1.05, Math.hypot(x / 2.7066, y / 1.3174))
          }
          lonHere = ((((lonHere + 180) % 360) + 360) % 360) - 180
          const hatch = (column + row) % 7 < 2 ? 1 : 0
          paintTo(lonHere, latHere, hatch, second)
          if (paintFrom) {
            paintFrom(lonHere, latHere, hatch, first)
            for (let c = 0; c < 3; c += 1)
              second[c] = mix(first[c]!, second[c]!, blend)
          }
          for (let c = 0; c < 3; c += 1) pixels[at + c] = second[c]! * light
          pixels[at + 3] = cover * 255
        }
      }
      buffer.width = width
      buffer.height = height
      bufferContext.putImageData(image, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
      context.imageSmoothingEnabled = true
      context.drawImage(buffer, 0, 0, canvas.width, canvas.height)
    },
    dispose() {
      ready.clear()
      sheets.clear()
    },
  }
}
