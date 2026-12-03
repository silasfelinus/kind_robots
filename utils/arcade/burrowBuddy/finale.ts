// The Warm Deep is one continuous, vertically scrolling 48-row shaft.
// Descent and escape share the same authored soil, with a rising rumble on
// the return. This is deterministic, uses the cabinet's normal input frames,
// and never changes the ordinary garden's tile geometry.
import type { InputFrame } from '../types'
import { emptyInput } from '../types'
import { drawText } from '../font'
import { INK, RAMPS, bevel, glow, shadedOrb } from '../snes'

export const DEEP_ROWS = 48
const COLS = 16
const TILE = 16
const VIEW = 224
const GATES = [4, 11, 6, 12, 3, 9, 5, 8] as const

type Soil = 'earth' | 'clay' | 'water' | 'ice' | 'root' | 'open'
export function deepSoil(x: number, y: number): Soil {
  if (y === 0 || y === DEEP_ROWS - 1) return 'open'
  if (y % 6 === 0) return x === GATES[y / 6 - 1] ? 'open' : 'root'
  if (y < 12) return 'earth'
  if (y < 24) return 'clay'
  if (y < 36) return 'water'
  return 'ice'
}

type DeepSeat = { x: number; y: number; cooldown: number }

export class WarmDeep {
  x = 8
  y: number
  camera: number
  ticks = 0
  done = false
  failed = false
  dug = new Set<number>()
  thawed = new Set<number>()
  private cooldown = 0
  partner: DeepSeat | null = null
  constructor(
    readonly escape: boolean,
    descent?: WarmDeep,
    twoSeats = false,
  ) {
    this.y = escape ? DEEP_ROWS - 1 : 0
    if (descent) {
      this.x = descent.x
      this.dug = new Set(descent.dug)
      this.thawed = new Set(descent.thawed)
    }
    if (twoSeats)
      this.partner = {
        x: descent?.partner?.x ?? this.x,
        y: this.y,
        cooldown: 0,
      }
    this.camera = this.targetCamera()
  }

  setPlayers(count: number) {
    if (count === 2 && !this.partner)
      this.partner = { x: this.x, y: this.y, cooldown: 0 }
    else if (count !== 2) this.partner = null
  }

  private targetCamera() {
    return Math.max(
      0,
      Math.min(
        DEEP_ROWS * TILE - VIEW,
        ((this.y + (this.partner?.y ?? this.y)) / 2) * TILE - VIEW / 2,
      ),
    )
  }

  update(input: InputFrame, second?: InputFrame) {
    if (this.done || this.failed) return
    this.ticks++
    this.camera += (this.targetCamera() - this.camera) * 0.2
    if (
      this.escape &&
      Math.max(0, this.ticks - 120) / 34 >=
        DEEP_ROWS - Math.max(this.y, this.partner?.y ?? this.y)
    ) {
      this.failed = true
      return
    }
    const first = { x: this.x, y: this.y, cooldown: this.cooldown }
    this.step(first, input, this.partner)
    this.x = first.x
    this.y = first.y
    this.cooldown = first.cooldown
    if (this.partner) this.step(this.partner, second ?? emptyInput(), first)
    const finish = this.escape ? 0 : DEEP_ROWS - 1
    this.done =
      this.y === finish && (!this.partner || this.partner.y === finish)
  }

  private step(seat: DeepSeat, input: InputFrame, other: DeepSeat | null) {
    if (seat.cooldown > 0) {
      seat.cooldown--
      return
    }
    const dx = Number(input.held.right) - Number(input.held.left)
    const dy = dx ? 0 : Number(input.held.down) - Number(input.held.up)
    if (!dx && !dy) return
    const nx = seat.x + dx
    const ny = seat.y + dy
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= DEEP_ROWS) return
    // Keep both seats in the shared camera; the leading Buddy must wait.
    if (other && Math.abs(ny - other.y) > 8) return
    const key = ny * COLS + nx
    const soil = deepSoil(nx, ny)
    if (soil === 'root') return
    if (soil === 'ice' && !this.thawed.has(key)) {
      if (input.held.a || input.pressed.a) this.thawed.add(key)
      return
    }
    seat.x = nx
    seat.y = ny
    seat.cooldown =
      this.dug.has(key) || soil === 'open'
        ? 3
        : soil === 'clay'
          ? 9
          : soil === 'water'
            ? 7
            : 5
    this.dug.add(key)
  }

  pilot(second = false): InputFrame {
    const f = emptyInput()
    const seat = second && this.partner ? this.partner : this
    const ny = seat.y + (this.escape ? -1 : 1)
    if (ny < 0 || ny >= DEEP_ROWS) return f
    const gate = ny % 6 === 0 && ny > 0 ? GATES[ny / 6 - 1] : undefined
    if (gate !== undefined && gate !== seat.x)
      f.held[gate > seat.x ? 'right' : 'left'] = true
    else f.held[this.escape ? 'up' : 'down'] = true
    f.held.a = true
    return f
  }

  render(g: CanvasRenderingContext2D) {
    g.fillStyle = INK
    g.fillRect(0, 0, 256, 262)
    const top = Math.floor(this.camera / TILE)
    for (let y = top; y < Math.min(DEEP_ROWS, top + 16); y++) {
      for (let x = 0; x < COLS; x++) {
        const soil = deepSoil(x, y)
        const key = y * COLS + x
        const sy = Math.round(20 + y * TILE - this.camera)
        const ramp =
          soil === 'ice'
            ? RAMPS.sky
            : soil === 'water'
              ? RAMPS.water
              : soil === 'clay'
                ? RAMPS.rust
                : RAMPS.earth
        if (soil === 'open' || this.dug.has(key)) {
          g.fillStyle = RAMPS.night[1]
          g.fillRect(x * TILE, sy, TILE, TILE)
        } else bevel(g, x * TILE, sy, TILE, TILE, ramp, { depth: 1 })
        if (soil === 'root') {
          g.fillStyle = RAMPS.leaf[3]
          g.fillRect(x * TILE, sy + 6, TILE, 4)
        }
        if (soil === 'ice' && !this.thawed.has(key)) {
          g.fillStyle = RAMPS.sky[4]
          g.fillRect(x * TILE + 7, sy + 3, 2, 10)
          g.fillRect(x * TILE + 3, sy + 7, 10, 2)
        }
      }
    }
    if (this.escape) {
      const rumble =
        20 +
        (DEEP_ROWS - Math.max(0, this.ticks - 120) / 34) * TILE -
        this.camera
      if (rumble < 244) {
        g.fillStyle = RAMPS.rust[2]
        g.fillRect(0, Math.max(20, rumble), 256, 244 - Math.max(20, rumble))
      }
    }
    const x = this.x * TILE + 8
    const y = 28 + this.y * TILE - this.camera
    glow(g, x, y, 20, RAMPS.teal[3], 0.4)
    shadedOrb(g, x, y, 7, RAMPS.teal, { outline: INK })
    g.fillStyle = RAMPS.cream[4]
    g.fillRect(x - 4, y - 3, 8, 3)
    if (this.partner) {
      const px = this.partner.x * TILE + 8
      const py = 28 + this.partner.y * TILE - this.camera
      glow(g, px, py, 20, RAMPS.pink[3], 0.4)
      shadedOrb(g, px, py, 6, RAMPS.pink, { outline: INK })
      drawText(g, 'P1', x - 8, y - 13, {
        align: 'center',
        color: RAMPS.teal[4],
        outline: INK,
      })
      drawText(g, 'P2', px + 8, py - 13, {
        align: 'center',
        color: RAMPS.pink[4],
        outline: INK,
      })
    }
    g.fillStyle = INK
    g.fillRect(0, 0, 256, 20)
    g.fillRect(0, 244, 256, 18)
    drawText(g, this.escape ? 'RUMBLE! DIG UP!' : 'THE WARM DEEP', 128, 4, {
      align: 'center',
      color: RAMPS.gold[4],
    })
    drawText(
      g,
      'DEPTH ' + this.y + '/' + (DEEP_ROWS - 1) + '   A THAWS ICE',
      128,
      249,
      { align: 'center', color: RAMPS.cream[4] },
    )
  }
}
