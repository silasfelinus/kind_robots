// Downstream mode (GEN2-WORLDS.md section 6). Clearing sky-6 The Headwater
// turns the last tap: from then on every river on the map runs home, every
// course wears a remixed palette, and the toy-box enemies are tame. It is
// read from the save's cleared courses, so an old file needs no new field.
export const DOWNSTREAM_NODE_ID = 'sky-6'

export const downstreamFlows = (done: Iterable<string>) => {
  for (const id of done) if (id === DOWNSTREAM_NODE_ID) return true
  return false
}

/** One wash a world, laid over its painted backdrop as a color blend. */
const WASHES = [
  '#ff9f6e',
  '#a58bff',
  '#f7c948',
  '#ff86b3',
  '#4fd8b0',
  '#ffb14f',
  '#6fc6ff',
  '#ffb8c8',
] as const

export const downstreamWash = (world: number) =>
  WASHES[(Math.max(1, world) - 1) % WASHES.length]!

/** Tint what is already painted: the picture's light stays, its color turns. */
export function drawDownstreamWash(
  g: CanvasRenderingContext2D,
  color: string,
  w: number,
  h: number,
  strength = 0.34,
) {
  g.save()
  g.globalAlpha *= strength
  g.globalCompositeOperation = 'color'
  g.fillStyle = color
  g.fillRect(0, 0, w, h)
  g.restore()
  // Morning light from upstream.
  const light = g.createLinearGradient(0, 0, 0, h)
  light.addColorStop(0, 'rgba(255, 240, 205, 0.24)')
  light.addColorStop(0.6, 'rgba(255, 240, 205, 0)')
  g.fillStyle = light
  g.fillRect(0, 0, w, h)
}

/** Light on the map's rivers, sliding down toward the sea. */
export function drawDownstreamGlints(
  g: CanvasRenderingContext2D,
  tick: number,
  w: number,
  h: number,
) {
  for (let i = 0; i < 22; i++) {
    const lane = (i * 67 + 23) % w
    const y = ((i * 41 + tick * (0.5 + (i % 3) * 0.2)) % (h + 30)) - 15
    const glow = 0.18 + 0.14 * Math.sin(tick / 18 + i * 1.7)
    g.fillStyle = `rgba(232, 252, 255, ${glow})`
    g.fillRect(lane, y, 2, 9 + (i % 3) * 4)
  }
}

/** A tame enemy's little heart: the sign that touching it is safe. */
export function drawTameHeart(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  glad: boolean,
) {
  const r = glad ? 3.2 : 2.2
  g.fillStyle = glad ? '#ff6f9f' : '#ffb7cf'
  g.strokeStyle = '#4a2440'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(x, y + r * 1.7)
  g.bezierCurveTo(x - r * 2.4, y - r * 0.2, x - r, y - r * 1.8, x, y - r * 0.5)
  g.bezierCurveTo(x + r, y - r * 1.8, x + r * 2.4, y - r * 0.2, x, y + r * 1.7)
  g.closePath()
  g.stroke()
  g.fill()
}

export type DownstreamPanel = {
  /** A cutscene plate's key. */
  art: string
  title: string
  lines: readonly [string, string]
}

/** The two coda pages: the rivers turn, then the valves she did or didn't find. */
export const DOWNSTREAM_PANEL: DownstreamPanel = {
  art: 'credits-vista',
  title: 'DOWNSTREAM',
  lines: [
    'The Headwater lets go. Every river in the kingdom runs home.',
    'The toy-box machines run on river water now, and they are friendly.',
  ],
}

export function hiddenValvePanel(
  name: string,
  found: number,
  total: number,
): DownstreamPanel {
  const art = 'finale-reversal'
  if (found >= total)
    return {
      art,
      title: 'EVERY HIDDEN VALVE',
      lines: [
        `${name} turned all ${total} hidden valves, and not one river is lost.`,
        'Teo hangs up the last wrench. “Race you to the sea?”',
      ],
    }
  if (found > 0)
    return {
      art,
      title: 'THE HIDDEN VALVES',
      lines: [
        `${name} found ${found} of ${total}. Somewhere the rest still hum.`,
        '“We have all the time in the world,” says Teo. “And two wrenches.”',
      ],
    }
  return {
    art,
    title: 'THE HIDDEN VALVES',
    lines: [
      `Teo unrolls the old map: ${total} valves nobody has turned yet.`,
      '“Listen for the pipes that hum,” Teo says. “I’ll bring lunch.”',
    ],
  }
}
