export const stereoLimits = {
  files: 12,
  bytes: 100 * 1024 * 1024,
  seconds: 10 * 60,
  outputBytes: 192 * 1024 * 1024,
  edge: 720,
  fps: 24,
}

export function validStereoDuration(seconds: number) {
  return (
    Number.isFinite(seconds) &&
    seconds > 0 &&
    seconds <= stereoLimits.seconds + 0.01
  )
}

export function stereoVideoBitrate(
  seconds: number,
  width: number,
  height: number,
) {
  const shortTarget = Math.round(width * height * 4)
  const longTarget = Math.floor((96 * 1024 * 1024 * 8) / seconds)
  return Math.min(3_000_000, longTarget, Math.max(200_000, shortTarget))
}

export function stereoKind(name: string) {
  if (/\.(png|jpe?g|webp|bmp|avif)$/i.test(name)) return 'image'
  if (/\.(mp4|mov|m4v|webm|mkv)$/i.test(name)) return 'video'
  return null
}

export function stereoSize(width: number, height: number) {
  if (width < 1 || height < 1 || !Number.isFinite(width + height))
    throw new Error('Could not read the source dimensions.')
  const scale = Math.min(1, stereoLimits.edge / Math.max(width, height))
  const even = (n: number) => Math.max(2, Math.floor((n * scale) / 2) * 2)
  return { width: even(width), height: even(height) }
}

export function stereoVideoShape(width: number, height: number) {
  const source = stereoSize(width, height)
  if (source.width / source.height >= 1.3)
    return { ...source, eyeWidth: source.width }
  const eyeHeight = Math.min(404, source.height)
  const eyeWidth = Math.min(
    stereoLimits.edge,
    Math.ceil((eyeHeight * 16) / 18) * 2,
  )
  const contentWidth = Math.max(
    2,
    Math.floor((source.width * eyeHeight) / source.height / 2) * 2,
  )
  return { width: contentWidth, height: eyeHeight, eyeWidth }
}

export function stereoName(name: string, kind: 'image' | 'video') {
  const stem = name.replace(/\.[^.]+$/, '').slice(0, 140) || 'Stereo'
  return stem + '.Full-SBS.' + (kind === 'image' ? 'png' : 'mp4')
}

export function stereoPair(
  rgba: Uint8ClampedArray,
  depth: Uint8ClampedArray,
  width: number,
  height: number,
  strength: number,
): Uint8ClampedArray<ArrayBuffer> {
  if (rgba.length !== width * height * 4 || depth.length !== width * height)
    throw new Error('The depth map does not match the frame.')
  const result = new Uint8ClampedArray(rgba.length * 2)
  const row = new Int32Array(width)
  const range = width * Math.max(0, Math.min(0.028, strength))
  for (let y = 0; y < height; y++) {
    const base = y * width
    for (const eye of [0, 1]) {
      row.fill(-1)
      for (let x = 0; x < width; x++) {
        const source = base + x
        const z = depth[source]!
        const target = Math.round(x + (z / 255 - 0.5) * range * (eye ? -1 : 1))
        if (target < 0 || target >= width) continue
        const old = row[target]!
        if (old < 0 || depth[old]! < z) row[target] = source
      }
      let left = -1
      let right = 0
      for (let x = 0; x < width; x++) {
        let pick = row[x]!
        if (pick >= 0) left = pick
        else {
          right = Math.max(x + 1, right)
          while (right < width && row[right]! < 0) right++
          const next = right < width ? row[right]! : -1
          pick =
            left < 0
              ? next
              : next < 0 || depth[left]! <= depth[next]!
                ? left
                : next
        }
        const from = (pick < 0 ? base + x : pick) * 4
        const to = (base * 2 + eye * width + x) * 4
        result[to] = rgba[from]!
        result[to + 1] = rgba[from + 1]!
        result[to + 2] = rgba[from + 2]!
        result[to + 3] = rgba[from + 3]!
      }
    }
  }
  return result
}
