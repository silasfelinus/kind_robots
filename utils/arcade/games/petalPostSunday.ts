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
    return this.kind === 'mower'
      ? this.hits % 2 === 0
        ? 167
        : 89
      : this.hits % 2 === 0
        ? 174
        : 82
  }
  get open() {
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
    if (this.tick >= this.timeout) {
      this.failed = true
      return
    }
    if (this.kind === 'wheel') {
      this.phase = this.tick < 360 ? 1 : this.tick < 720 ? 2 : 3
      if (this.phase === 1)
        this.obstacles = [
          { x: 128 + Math.sin(this.tick / 24) * 34, y: by + 10, w: 24, h: 20 },
        ]
      else if (this.phase === 2 && this.tick % 110 === 0) {
        const lane = Math.floor(this.tick / 110) % 4
        this.obstacles.push({ x: 91 + lane * 25, y: by - 80, w: 16, h: 16 })
      } else if (this.phase === 3) this.obstacles = []
    } else if (this.kind === 'plough') {
      if (this.tick % 170 === 0) {
        const gap = Math.floor(this.tick / 170) % 3
        for (let lane = 0; lane < 3; lane++)
          if (lane !== gap)
            this.obstacles.push({ x: 96 + lane * 32, y: by - 85, w: 23, h: 12 })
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
    if (this.kind === 'float' || this.kind === 'plough' || this.phase === 3) {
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
          this.kind === 'plough' ? RAMPS.sky : RAMPS.rust,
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
            ' PARCELS  ' +
            (this.open ? 'OPEN' : 'WAIT'),
      128,
      47,
      { align: 'center', color: RAMPS.cream[4], outline: INK },
    )
  }
}
