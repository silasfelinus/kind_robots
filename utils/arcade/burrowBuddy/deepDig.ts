import { emptyInput, type InputFrame } from '../types'
import { drawText } from '../font'
import { INK, RAMPS, bevel, glow, hudPanel, shadedOrb } from '../snes'

const COLS = 16
const TILE = 16
const VIEW = 14
type Threat = { x: number; y: number; hp: number }
type Block = { x: number; y: number; warning: number; falling: boolean }
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n))

// The camera follows Buddy's deepest row. The cave is generated ahead, and
// everything far behind the camera is pruned: the shaft has no fixed end.
export class DeepDig {
  x = 8
  y = 1
  depth = 1
  tick = 0
  pressure = -5
  over = false
  private generated = 0
  private cooldown = 0
  private puffCooldown = 0
  private facing = { x: 0, y: 1 }
  private rows = new Map<number, number>()
  private dug = new Set<number>()
  private grumps: Threat[] = []
  private blocks: Block[] = []
  private beam: { x: number; y: number; t: number } | null = null

  constructor(private rng: () => number) {
    this.extend()
  }

  get score() {
    return Math.min(5_000_000, (this.depth - 1) * 100)
  }
  get level() {
    return 1 + Math.floor(this.depth / 12)
  }
  get camera() {
    return Math.max(0, this.depth - 6)
  }

  private key(x: number, y: number) {
    return y * COLS + x
  }

  private extend() {
    while (this.generated < this.depth + VIEW + 5) {
      const y = ++this.generated
      let mask = 0
      if (y > 4) {
        const gate = Math.floor(this.rng() * COLS)
        for (let x = 0; x < COLS; x++) {
          if (Math.abs(x - gate) > 1 && this.rng() < 0.18) mask |= 1 << x
        }
        if (y % 5 === 0) this.grumps.push({ x: gate, y, hp: 2 })
        if (y % 7 === 0)
          this.blocks.push({
            x: Math.min(COLS - 2, gate),
            y,
            warning: 0,
            falling: false,
          })
      }
      this.rows.set(y, mask)
    }
    const oldest = this.camera - 3
    for (const y of this.rows.keys()) if (y < oldest) this.rows.delete(y)
    for (const key of this.dug)
      if (Math.floor(key / COLS) < oldest) this.dug.delete(key)
    this.grumps = this.grumps.filter((e) => e.y >= oldest)
    this.blocks = this.blocks.filter((b) => b.y >= oldest)
  }

  private stone(x: number, y: number) {
    return Boolean((this.rows.get(y) ?? 0) & (1 << x))
  }
  private blocked(x: number, y: number) {
    return (
      x < 0 ||
      x >= COLS ||
      y < 0 ||
      this.stone(x, y) ||
      this.blocks.some(
        (b) => !b.falling && b.y === y && (b.x === x || b.x + 1 === x),
      )
    )
  }

  update(input: InputFrame) {
    if (this.over) return
    this.tick++
    // Rising crumble front slowly overtakes even a practiced pilot.
    this.pressure += Math.min(0.19, 0.015 + this.depth * 0.00035)
    if (this.y < this.pressure) {
      this.over = true
      return
    }
    if (this.beam && --this.beam.t <= 0) this.beam = null
    if (this.puffCooldown > 0) this.puffCooldown--
    const dx = Number(input.held.right) - Number(input.held.left)
    const dy = dx ? 0 : Number(input.held.down) - Number(input.held.up)
    if (dx || dy) this.facing = { x: dx, y: dy }
    if ((input.pressed.a || input.held.a) && this.puffCooldown === 0) {
      this.puffCooldown = 20
      let x = this.x
      let y = this.y
      for (let i = 0; i < 3; i++) {
        const nx = x + this.facing.x
        const ny = y + this.facing.y
        if (this.blocked(nx, ny)) break
        x = nx
        y = ny
        const hit = this.grumps.find((e) => e.x === x && e.y === y)
        if (hit) {
          hit.hp--
          break
        }
      }
      this.beam = { x, y, t: 8 }
      this.grumps = this.grumps.filter((e) => e.hp > 0)
    }
    if (this.cooldown > 0) this.cooldown--
    else if (dx || dy) {
      const nx = this.x + dx
      const ny = this.y + dy
      if (!this.blocked(nx, ny)) {
        const key = this.key(nx, ny)
        this.cooldown = this.dug.has(key) ? 3 : 7
        this.dug.add(key)
        this.x = nx
        this.y = ny
        if (ny > this.depth) {
          this.depth = ny
          this.extend()
        }
      }
    }
    if (this.tick % Math.max(12, 38 - this.level * 2) === 0) {
      for (const e of this.grumps) {
        if (e.y > this.camera + VIEW || e.y < this.camera - 1) continue
        const sx = Math.sign(this.x - e.x)
        const sy = Math.sign(this.y - e.y)
        if (sy && !this.blocked(e.x, e.y + sy)) e.y += sy
        else if (sx && !this.blocked(e.x + sx, e.y)) e.x += sx
      }
    }
    for (const b of this.blocks) {
      if (b.y > this.camera + VIEW) continue
      if (
        !b.falling &&
        b.warning === 0 &&
        (this.dug.has(this.key(b.x, b.y + 1)) ||
          this.dug.has(this.key(b.x + 1, b.y + 1)))
      )
        b.warning = 36
      if (b.warning > 0 && --b.warning === 0) b.falling = true
      if (b.falling && this.tick % 6 === 0) {
        if (this.stone(b.x, b.y + 1) || this.stone(b.x + 1, b.y + 1))
          b.falling = false
        else b.y++
        this.grumps = this.grumps.filter(
          (e) => e.y !== b.y || e.x < b.x || e.x > b.x + 1,
        )
        if (this.y === b.y && this.x >= b.x && this.x <= b.x + 1)
          this.over = true
      }
    }
    if (this.grumps.some((e) => e.x === this.x && e.y === this.y))
      this.over = true
  }

  pilot(): InputFrame {
    const f = emptyInput()
    f.held.a = true
    if (!this.blocked(this.x, this.y + 1)) f.held.down = true
    else {
      const options = Array.from({ length: COLS }, (_, x) => x)
        .filter((x) => !this.blocked(x, this.y + 1) && !this.blocked(x, this.y))
        .sort((a, b) => Math.abs(a - this.x) - Math.abs(b - this.x))
      const target = options[0]
      if (target !== undefined)
        f.held[target < this.x ? 'left' : 'right'] = true
    }
    return f
  }

  render(g: CanvasRenderingContext2D) {
    g.fillStyle = INK
    g.fillRect(0, 0, 256, 262)
    const sy = (y: number) => 20 + (y - this.camera) * TILE
    for (let y = this.camera; y < this.camera + VIEW; y++) {
      const ramp = [RAMPS.earth, RAMPS.rust, RAMPS.water, RAMPS.sky][
        Math.floor(y / 12) % 4
      ]!
      for (let x = 0; x < COLS; x++) {
        if (this.dug.has(this.key(x, y)) || y === 0) {
          g.fillStyle = RAMPS.night[1]
          g.fillRect(x * TILE, sy(y), TILE, TILE)
        } else
          bevel(
            g,
            x * TILE,
            sy(y),
            TILE,
            TILE,
            this.stone(x, y) ? RAMPS.steel : ramp,
            { depth: 1 },
          )
      }
    }
    for (const b of this.blocks) {
      if (b.y < this.camera || b.y >= this.camera + VIEW) continue
      bevel(
        g,
        b.x * TILE,
        sy(b.y),
        TILE * 2,
        TILE,
        b.warning > 0 && this.tick % 8 < 4 ? RAMPS.gold : RAMPS.earth,
      )
      if (b.warning > 0)
        drawText(g, '!', b.x * TILE + 16, sy(b.y) + 4, {
          align: 'center',
          color: RAMPS.gold[4],
        })
    }
    for (const e of this.grumps) {
      if (e.y < this.camera || e.y >= this.camera + VIEW) continue
      shadedOrb(
        g,
        e.x * TILE + 8,
        sy(e.y) + 8,
        6,
        e.hp === 1 ? RAMPS.pink : RAMPS.leaf,
      )
    }
    const px = this.x * TILE + 8
    const py = sy(this.y) + 8
    if (this.beam) {
      g.strokeStyle = RAMPS.sky[4]
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(this.beam.x * TILE + 8, sy(this.beam.y) + 8)
      g.stroke()
      g.lineWidth = 1
    }
    glow(g, px, py, 14, RAMPS.teal[3], 0.6)
    shadedOrb(g, px, py, 7, RAMPS.teal, { outline: INK })
    if (this.pressure >= this.camera) {
      g.fillStyle = RAMPS.rust[2]
      g.fillRect(
        0,
        20,
        256,
        Math.max(0, Math.min(VIEW * TILE, sy(this.pressure) - 20)),
      )
    }
    hudPanel(g, 0, 0, 256, 20)
    drawText(g, 'DEEP DIG', 6, 5, { color: RAMPS.gold[4] })
    drawText(g, 'DEPTH ' + this.depth, 250, 5, {
      align: 'right',
      color: RAMPS.cream[4],
    })
    hudPanel(g, 0, 244, 256, 18)
    drawText(g, 'ARROWS DIG  A PUFF', 128, 249, {
      align: 'center',
      color: RAMPS.cream[4],
    })
  }
}
