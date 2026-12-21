// A soup spoon as plain numbers, so the browser's stage and the headset's draw
// the same cutlery. One unit long, handle up, the hollow of the bowl facing
// +z. Counter-clockwise from outside in a right-handed space. Pure.

export type SpoonPart = 'whole' | 'bowl' | 'handle'
export type SpoonShape = {
  positions: number[]
  uvs: number[]
  indices: number[]
}

/** Where the bowl's tip, its shoulder and the handle's end are. */
export const SPOON = { tip: -0.5, shoulder: -0.12, end: 0.5 } as const
const DEPTH = 0.085

const step = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const inBowl = (y: number) =>
  Math.min(1, Math.max(0, (y - SPOON.tip) / (SPOON.shoulder - SPOON.tip)))

function halfWidth(y: number): number {
  const t = inBowl(y)
  const bowl = 0.132 * Math.sin(Math.PI * t ** 1.08) ** 0.52
  const flare = 0.019 + 0.027 * step(0, 0.42, y)
  const tail = Math.max(0, (y - 0.43) / (SPOON.end - 0.43))
  const handle = y < -0.2 ? 0 : flare * Math.sqrt(Math.max(0, 1 - tail * tail))
  // The bowl runs into the neck without a corner.
  return (bowl ** 4 + handle ** 4) ** 0.25
}
/** The spoon seen from the side: a hollow, a rising neck, a long easy arch. */
export function spoonLine(y: number): number {
  const rise = 0.06 * step(SPOON.shoulder - 0.05, 0.06, y)
  return rise - 0.055 * Math.max(0, (y - 0.02) / 0.48) ** 2
}

export function spoonShape(part: SpoonPart = 'whole', detail = 1): SpoonShape {
  const along = Math.max(8, Math.round((part === 'whole' ? 60 : 32) * detail))
  const across = Math.max(4, Math.round(14 * detail))
  const from = part === 'handle' ? SPOON.shoulder - 0.03 : SPOON.tip
  const to = part === 'bowl' ? SPOON.shoulder + 0.02 : SPOON.end
  const around = across * 2
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= along; i++) {
    // Closer together at both ends, where the outline turns quickest.
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / along)
    const y = from + (to - from) * t
    const wide = Math.max(1e-4, halfWidth(y))
    const depth = DEPTH * Math.sin(Math.PI * inBowl(y)) ** 0.85
    const thick = 0.0075 + 0.005 * step(-0.2, 0, y)
    for (let j = 0; j <= around; j++) {
      const angle = (2 * Math.PI * j) / around
      const u = Math.cos(angle)
      const skin = Math.sin(angle)
      // A raised thumbprint near the end of the handle, as good silver has.
      const crest =
        skin > 0 ? 0.008 * Math.exp(-(((y - 0.4) / 0.045) ** 2)) * skin : 0
      positions.push(
        u * wide,
        y,
        spoonLine(y) - depth * (1 - u * u) + thick * skin + crest,
      )
      uvs.push(j / around, t)
    }
  }
  const row = around + 1
  for (let i = 0; i < along; i++)
    for (let j = 0; j < around; j++) {
      const a = i * row + j
      indices.push(a, a + row, a + 1, a + 1, a + row, a + row + 1)
    }
  return { positions, uvs, indices }
}
