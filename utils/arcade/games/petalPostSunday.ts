import { drawText } from '../font'
import { INK, RAMPS, bevel, glow, hudPanel, shadedOrb } from '../snes'

type Point = { x: number; y: number }
type Obstacle = Point & { w: number; h: number }
type Parcel = Point & { heavy?: boolean; t: number }
export type SundayKind = 'mower' | 'float' | 'wheel' | 'plough'
export class SundayEvent {
  tick = 0
  phase = 1
  hits = 0
  done = false
  failed = false
  obstacles: Obstacle[] = []
  homes: Array<Point & { delivered: boolean }> = []
  square: number | null = null
  private by = 0
  readonly maxHits: number
  readonly name: string
  constructor(readonly kind: SundayKind) {
    this.maxHits = kind === 'mower' ? 3 : kind === 'plough' ? 6 : 4
    this.name =
      kind === 'mower'
        ? 'RUNAWAY LAWNMOWER'
        : kind === 'wheel'
          ? 'THE BIG WHEEL'
          : kind === 'plough'
            ? 'SNOW PLOUGH PARADE'
            : 'CARNIVAL FLOAT'
  }
  get targetX() {
    if (this.kind === 'plough')
      return this.homes.find((home) => !home.delivered)?.x ?? 128
    return this.kind === 'mower'
      ? this.hits % 2 === 0
        ? 167
        : 89
      : this.hits % 2 === 0
        ? 174
        : 82
  }
  get targetY() {
    return this.kind === 'plough'
      ? (this.homes.find((home) => !home.delivered)?.y ?? this.by - 4)
      : this.by - 4
  }
  get open() {
    if (this.kind === 'plough')
      return this.homes.some(
        (home) =>
          !home.delivered && this.by - home.y >= -10 && this.by - home.y <= 150,
      )
    return this.kind === 'mower' || this.kind === 'wheel'
      ? this.phase === 3
      : this.tick % 180 >= 45 && this.tick % 180 < 145
  }
  get timeout() {
    return this.kind === 'mower' ? 3600 : 4200
  }
  update(by: number, bx: number) {
    if (this.done || this.failed) return
    this.tick++
    this.by = by
    if (this.kind === 'plough' && this.square === null) {
      this.homes = Array.from({ length: this.maxHits }, (_, i) => ({
        x: i % 2 ? 82 : 174,
        y: by - 230 - i * 260,
        delivered: false,
      }))
      this.square = this.homes[this.homes.length - 1]!.y - 140
    }
    if (this.kind === 'plough' && this.square !== null && by < this.square) {
      this.failed = this.hits !== this.maxHits
      this.done = !this.failed
      return
    }
    if (this.tick >= this.timeout) {
      this.failed = true
      return
    }
    if (this.kind === 'wheel') {
      this.phase = this.tick < 360 ? 1 : this.tick < 720 ? 2 : 3
      if (this.phase === 1 && this.tick % 120 === 1) {
        const lane = Math.floor(this.tick / 120) % 2
        this.obstacles.push({ x: 112 + lane * 32, y: by - 90, w: 24, h: 20 })
      } else if (this.phase === 2 && this.tick % 110 === 0) {
        const lane = Math.floor(this.tick / 110) % 4
        this.obstacles.push({ x: 91 + lane * 25, y: by - 80, w: 16, h: 16 })
      } else if (this.phase === 3) this.obstacles = []
    } else if (this.kind === 'plough') {
      if (this.tick === 1) {
        for (const [i, home] of this.homes.entries()) {
          const gap = i % 3
          for (let lane = 0; lane < 3; lane++)
            if (lane !== gap)
              this.obstacles.push({
                x: 96 + lane * 32,
                y: home.y - 100,
                w: 23,
                h: 12,
              })
        }
      }
    } else if (this.kind === 'mower') {
      this.phase = this.tick < 360 ? 1 : this.tick < 720 ? 2 : 3
      if (this.phase === 1) {
        // Approach from behind and leave both sidewalks available to dodge.
        const approach = Math.max(0, 48 - this.tick * 0.8)
        this.obstacles = [
          {
            x: 128 + Math.sin(this.tick / 29) * 26,
            y: by + 12 + Math.sin(this.tick / 20) * 14 + approach,
            w: 17,
            h: 13,
          },
        ]
      } else if (this.phase === 2) {
        if (this.tick % 88 === 0) {
          const lane = Math.max(91, Math.min(165, bx))
          this.obstacles.push({ x: lane, y: by - 76, w: 18, h: 10 })
        }
      } else this.obstacles = []
    } else {
      // Each cabin filled slows the crowd surges.
      const interval = 120 + this.hits * 25
      if (this.tick % interval === 0)
        this.obstacles.push({
          x: this.tick % (interval * 2) === 0 ? 95 : 161,
          y: by - 75,
          w: 22,
          h: 12,
        })
    }
    this.obstacles = this.obstacles.filter((o) => o.y - by < 50)
  }
  collision(x: number, y: number) {
    return this.obstacles.some(
      (o) => Math.abs(o.x - x) < o.w / 2 + 5 && Math.abs(o.y - y) < o.h / 2 + 7,
    )
  }
  accept(p: Parcel, by: number) {
    if (this.done || this.failed || !this.open || !p.heavy) return false
    if (this.kind === 'plough') {
      const home = this.homes.find(
        (h) =>
          !h.delivered && Math.abs(p.x - h.x) < 8 && Math.abs(p.y - h.y) < 12,
      )
      if (!home) return false
      home.delivered = true
      this.hits++
      p.t = 999
      return true
    }
    if (Math.abs(p.x - this.targetX) >= 8 || Math.abs(p.y - (by - 4)) >= 12)
      return false
    this.hits++
    p.t = 999
    if (this.hits >= this.maxHits) {
      this.done = true
      this.obstacles = []
    }
    return true
  }
  render(g: CanvasRenderingContext2D, cam: number, by: number) {
    for (const o of this.obstacles) {
      const y = o.y - cam
      if (this.kind === 'mower' && this.phase === 1) {
        bevel(g, o.x - 9, y - 8, 18, 16, RAMPS.rust)
        bevel(g, o.x - 6, y - 10, 12, 8, RAMPS.steel)
        g.fillStyle = INK
        g.fillRect(o.x - 12, y - 6, 4, 12)
        g.fillRect(o.x + 8, y - 6, 4, 12)
      } else if (this.kind === 'wheel') {
        shadedOrb(g, o.x, y, this.phase === 1 ? 12 : 8, RAMPS.gold)
      } else if (this.kind === 'plough') {
        bevel(g, o.x - 12, y - 6, 24, 12, RAMPS.cream)
      } else if (this.kind === 'mower')
        bevel(g, o.x - 10, y - 6, 20, 12, RAMPS.leaf)
      else
        for (let j = 0; j < 3; j++) {
          shadedOrb(g, o.x - 8 + j * 8, y - 4, 4, RAMPS.cream)
          bevel(g, o.x - 12 + j * 8, y, 8, 8, j % 2 ? RAMPS.pink : RAMPS.sky)
        }
    }
    if (this.kind === 'plough') {
      for (const home of this.homes) {
        const y = home.y - cam
        if (y < -30 || y > 270) continue
        const left = home.x < 128
        const x = left ? 18 : 210
        bevel(g, x, y - 23, 28, 23, RAMPS.sky)
        bevel(g, x - 4, y - 30, 36, 9, RAMPS.cream)
        glow(
          g,
          home.x,
          y,
          18,
          home.delivered ? RAMPS.leaf[3] : RAMPS.gold[4],
          0.8,
        )
        bevel(
          g,
          home.x - 7,
          y - 6,
          14,
          12,
          home.delivered ? RAMPS.leaf : RAMPS.gold,
        )
        drawText(g, home.delivered ? 'DONE' : 'POST', home.x, y - 16, {
          align: 'center',
          outline: INK,
          color: RAMPS.cream[4],
        })
      }
      if (this.square !== null && Math.abs(this.square - cam) < 280) {
        hudPanel(g, 50, this.square - cam, 156, 17, RAMPS.leaf)
        drawText(g, 'VALLEY SQUARE', 128, this.square - cam + 5, {
          align: 'center',
          outline: INK,
          color: RAMPS.gold[4],
        })
      }
    } else if (this.kind === 'float' || this.phase === 3) {
      const y = by - 4 - cam,
        x = this.targetX
      if (this.kind === 'float') {
        bevel(g, x - 16, y - 34, 32, 28, RAMPS.gold)
        shadedOrb(g, x, y - 42, 12, RAMPS.gold)
        bevel(g, x + 8, y - 45, 13, 6, RAMPS.rust)
        g.fillStyle = INK
        g.fillRect(x + 3, y - 47, 2, 2)
      } else
        bevel(
          g,
          x - 11,
          y - 19,
          22,
          17,
          this.kind === 'wheel' ? RAMPS.gold : RAMPS.rust,
        )
      bevel(g, x - 8, y - 7, 16, 14, this.open ? RAMPS.leaf : RAMPS.steel)
      if (this.open) {
        glow(g, x, y, 13, RAMPS.gold[3], 0.7)
        drawText(g, 'TOSS', x, y - 22, {
          align: 'center',
          color: RAMPS.gold[4],
          outline: INK,
        })
      }
    }
    hudPanel(g, 30, 32, 196, 27)
    drawText(g, this.name, 128, 36, {
      align: 'center',
      color: RAMPS.gold[4],
      outline: INK,
    })
    drawText(
      g,
      (this.kind === 'mower' || this.kind === 'wheel') && this.phase < 3
        ? this.phase === 1
          ? this.kind === 'wheel'
            ? 'DODGE THE WHEEL'
            : 'DODGE THE MOWER'
          : this.kind === 'wheel'
            ? 'DODGE THE WEDGES'
            : 'WATCH THE HEDGE BLOCKS'
        : this.hits +
            '/' +
            this.maxHits +
            (this.kind === 'plough'
              ? ' HOMES LIT'
              : ' PARCELS  ' + (this.open ? 'OPEN' : 'WAIT')),
      128,
      47,
      { align: 'center', color: RAMPS.cream[4], outline: INK },
    )
  }
}
