// Flower Show: independent local competitive match. No Tour save or ranked score writes.
import { drawText } from '../font'
import {
  INK,
  RAMPS,
  backdropRng,
  bevel,
  cachedLayer,
  glow,
  hudPanel,
  rgba,
  shadedOrb,
} from '../snes'
import { paintGround, paintPillar, paintWall } from './looks'
import { burstTiles, nextSeed } from './pouch'
import type { Step, Variety, TileLook } from './pouch'
import type { SeasonId } from './plots'
import type { ArcadeSoundLike, InputFrame } from '../types'
import {
  AUTUMN_MUSIC,
  MIDNIGHT_MUSIC,
  SPRING_MUSIC,
  SUMMER_MUSIC,
  WINTER_MUSIC,
} from './music'

const COLS = 15
const ROWS = 13
const TILE = 16
const HUD = 24
const W = COLS * TILE
const H = HUD + ROWS * TILE
export const REGULATION = 120 * 60
export const LAST_BLOOM = 30 * 60
export const DIZZY_TICKS = 120
const FUSE = 120
const COLOURS = ['#38bdf8', '#f472b6', '#a3e635', '#fbbf24']
const SEATS = [16, 28, 166, 178]
const DIRECTIONS: Step[] = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
]
const SEEDS: Variety[] = [
  'sunflower',
  'clover',
  'dandelion',
  'pumpkin',
  'puffcap',
]
const key = (x: number, y: number) => y * COLS + x
const xy = (k: number) => ({ x: k % COLS, y: Math.floor(k / COLS) })
const distance = (a: number, b: number) =>
  Math.abs((a % COLS) - (b % COLS)) +
  Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS))
const edge = (k: number) =>
  Math.min(
    k % COLS,
    COLS - 1 - (k % COLS),
    Math.floor(k / COLS),
    ROWS - 1 - Math.floor(k / COLS),
  )
type Gimmick =
  'water' | 'ice' | 'wind' | 'mushroom' | 'warp' | 'leaves' | 'lamp' | 'glass'
type Arena = {
  name: string
  season: SeasonId
  gimmick: Gimmick
  fixtures: readonly number[]
}
const cells = (...points: [number, number][]) =>
  points.map(([x, y]) => key(x, y))
export const FLOWER_ARENAS: readonly Arena[] = [
  {
    name: 'RIPPLE ROWS',
    season: 'summer',
    gimmick: 'water',
    fixtures: cells([3, 3], [4, 3], [5, 3], [9, 9], [10, 9], [11, 9]),
  },
  {
    name: 'FROST RIBBONS',
    season: 'winter',
    gimmick: 'ice',
    fixtures: cells([3, 5], [4, 5], [5, 5], [9, 7], [10, 7], [11, 7]),
  },
  {
    name: 'WINDMILL GREEN',
    season: 'autumn',
    gimmick: 'wind',
    fixtures: cells([7, 3], [7, 9], [3, 7], [11, 5]),
  },
  {
    name: 'TOADSTOOL HOP',
    season: 'spring',
    gimmick: 'mushroom',
    fixtures: cells([3, 3], [11, 3], [3, 9], [11, 9]),
  },
  {
    name: 'RABBIT RUN',
    season: 'spring',
    gimmick: 'warp',
    fixtures: cells([3, 3], [11, 9], [11, 3], [3, 9]),
  },
  {
    name: 'LEAF CARPET',
    season: 'autumn',
    gimmick: 'leaves',
    fixtures: cells([3, 5], [5, 3], [9, 9], [11, 7]),
  },
  {
    name: 'MOONFLOWER COURT',
    season: 'midnight',
    gimmick: 'lamp',
    fixtures: cells([3, 3], [11, 3], [7, 6], [3, 9], [11, 9]),
  },
  {
    name: 'GLASS GALLERY',
    season: 'summer',
    gimmick: 'glass',
    fixtures: cells([3, 5], [11, 5], [3, 7], [11, 7], [7, 3], [7, 9]),
  },
]
type Curse = 'reverse' | 'tiny' | 'auto'
const CURSES: Curse[] = ['reverse', 'tiny', 'auto']
type Player = {
  seat: number
  k: number
  from: number
  move: number
  dir: Step
  seed: number
  range: number
  dizzy: number
  shield: number
  curse: Curse | null
  cursed: number
  pass: number
}
type Pod = {
  k: number
  owner: number
  fuse: number
  variety: Variety
  dir: Step
  range: number
}
type Bloom = { k: number; owner: number; life: number }
const idle: InputFrame = {
  held: {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
  },
  pressed: {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
  },
}

export class FlowerShow {
  arenaIndex = 0
  phase: 'select' | 'regulation' | 'last' | 'podium' = 'select'
  ticks = 0
  ring = 0
  exit = false
  players: Player[] = []
  grid: number[] = []
  beds = new Map<number, number>()
  pods: Pod[] = []
  blooms: Bloom[] = []
  spores = new Map<number, Curse>()
  drops = new Set<number>()
  lamps = new Set<number>()
  cracked = new Set<number>()
  leaves = new Set<number>()
  regulation: number[] = []
  podium: number[] = []
  constructor(
    readonly seats: number,
    private readonly rng: () => number,
    private readonly sound: ArcadeSoundLike,
  ) {}
  get arena() {
    return FLOWER_ARENAS[this.arenaIndex]!
  }
  get menuOpen() {
    return this.phase === 'select' || this.phase === 'podium'
  }
  get music() {
    if (this.menuOpen) return null
    return this.arena.season === 'midnight'
      ? MIDNIGHT_MUSIC
      : this.arena.season === 'winter'
        ? WINTER_MUSIC
        : this.arena.season === 'autumn'
          ? AUTUMN_MUSIC
          : this.arena.season === 'summer'
            ? SUMMER_MUSIC
            : SPRING_MUSIC
  }
  get counts() {
    const values = Array.from({ length: this.seats }, () => 0)
    for (const owner of this.beds.values())
      values[owner] = (values[owner] ?? 0) + 1
    return values
  }
  start() {
    this.phase = 'regulation'
    this.ticks = 0
    this.ring = 0
    this.beds.clear()
    this.pods = []
    this.blooms = []
    this.spores.clear()
    this.drops.clear()
    this.lamps.clear()
    this.cracked.clear()
    this.leaves.clear()
    this.regulation = []
    this.podium = []
    this.grid = Array.from({ length: COLS * ROWS }, (_, k) => {
      const { x, y } = xy(k)
      if (edge(k) === 0 || (x % 2 === 0 && y % 2 === 0)) return 1
      if (
        SEATS.some((s) => distance(k, s) <= 2) ||
        this.arena.fixtures.includes(k)
      )
        return 0
      // Mirrored, seeded hedges leave the same opening room in every corner.
      const mirror =
        Math.min(x, COLS - 1 - x) + Math.min(y, ROWS - 1 - y) * COLS
      return (mirror * 17 + this.arenaIndex * 11) % 9 < 3 ? 2 : 0
    })
    for (const k of this.arena.fixtures) {
      this.grid[k] = this.arena.gimmick === 'glass' ? 3 : 0
      if (this.arena.gimmick === 'leaves') this.leaves.add(k)
    }
    this.players = Array.from({ length: this.seats }, (_, seat) => ({
      seat,
      k: SEATS[seat]!,
      from: SEATS[seat]!,
      move: 0,
      dir: DIRECTIONS[2]!,
      seed: 0,
      range: 2,
      dizzy: 0,
      shield: 0,
      curse: null,
      cursed: 0,
      pass: 0,
    }))
    this.spawnSpore()
    this.sound.play('start')
  }
  private open(k: number) {
    return k >= 0 && k < this.grid.length && this.grid[k] === 0
  }
  private free(k: number) {
    return this.open(k) && !this.pods.some((p) => p.k === k)
  }
  private look = (x: number, y: number): TileLook => {
    const border = x <= 0 || y <= 0 || x >= COLS - 1 || y >= ROWS - 1
    const k = key(x, y)
    const cell = this.grid[k]
    return {
      border,
      kind:
        border || cell === 1
          ? 'stone'
          : cell === 2 || cell === 3
            ? 'hedge'
            : 'open',
      pod: this.pods.some((p) => p.k === k),
    }
  }
  private spawnSpore() {
    const pool = this.grid.flatMap((c, k) =>
      c === 0 &&
      !this.spores.has(k) &&
      !this.players.some((p) => p.k === k) &&
      !this.pods.some((p) => p.k === k)
        ? [k]
        : [],
    )
    if (!pool.length || this.spores.size >= 3) return
    const k = pool[Math.floor(this.rng() * pool.length)]!
    this.spores.set(k, CURSES[Math.floor(this.rng() * CURSES.length)]!)
  }
  private plant(p: Player) {
    const variety = SEEDS[p.seed]!
    const own = this.pods.filter((pod) => pod.owner === p.seat)
    if (variety === 'puffcap') {
      const remote = own.find((pod) => pod.variety === 'puffcap')
      if (remote) {
        this.burst(remote)
        return
      }
    }
    if (own.length >= 2 || !this.free(p.k)) return
    this.pods.push({
      k: p.k,
      owner: p.seat,
      fuse: variety === 'puffcap' ? 360 : FUSE,
      variety,
      dir: p.dir,
      range: p.curse === 'tiny' ? 1 : p.range,
    })
    this.sound.play('blip')
  }
  private burst(p: Pod) {
    if (!this.pods.includes(p)) return
    this.pods.splice(this.pods.indexOf(p), 1)
    const { x, y } = xy(p.k)
    const wind = DIRECTIONS[Math.floor(this.ticks / 240) % 4]!
    const dir =
      this.arena.gimmick === 'wind' && p.variety === 'dandelion' ? wind : p.dir
    const chain: Pod[] = []
    for (const tile of burstTiles(p.variety, x, y, dir, p.range, this.look)) {
      const k = key(tile.x, tile.y)
      if (this.grid[k] === 3 && !this.cracked.has(k)) {
        this.cracked.add(k)
        continue
      }
      if (this.grid[k] === 2 || this.grid[k] === 3) {
        if (tile.hit === 'over') continue
        this.grid[k] = 0
        this.cracked.delete(k)
      }
      if (!this.open(k)) continue
      this.beds.set(k, p.owner)
      this.leaves.delete(k)
      if (this.arena.gimmick === 'lamp' && this.arena.fixtures.includes(k))
        this.lamps.add(k)
      this.blooms.push({ k, owner: p.owner, life: 24 })
      const other = this.pods.find((pod) => pod.k === k)
      if (other) chain.push(other)
    }
    this.sound.play('boom')
    for (const other of chain) this.burst(other)
  }
  private shift(p: Player, dir: Step) {
    const { x, y } = xy(p.k)
    let k = key(x + dir.dx, y + dir.dy)
    if (!this.free(k)) return
    const from = p.k
    const fixture = this.arena.fixtures.indexOf(k)
    if (fixture >= 0) {
      if (this.arena.gimmick === 'warp') {
        const destination = this.arena.fixtures[fixture ^ 1]!
        if (this.free(destination)) k = destination
      } else if (this.arena.gimmick === 'mushroom') {
        const next = key(x + dir.dx * 3, y + dir.dy * 3)
        if (edge(next) > this.ring && this.free(next)) k = next
      }
    }
    p.from = distance(from, k) === 1 ? from : k
    p.k = k
    p.move = this.leaves.has(k) ? 14 : 8
    p.dir = dir
  }
  private controls(p: Player, input: InputFrame) {
    if (p.dizzy > 0) {
      p.dizzy--
      return
    }
    if (p.move > 0) p.move--
    if (input.pressed.b) p.seed = nextSeed(SEEDS, p.seed)
    if (input.pressed.a || (p.curse === 'auto' && this.ticks % 90 === p.seat))
      this.plant(p)
    if (p.move > 0) return
    let dir = DIRECTIONS.find((d) =>
      d.dx === 1
        ? input.held.right
        : d.dx === -1
          ? input.held.left
          : d.dy === 1
            ? input.held.down
            : input.held.up,
    )
    if (dir && p.curse === 'reverse') dir = { dx: -dir.dx, dy: -dir.dy }
    if (this.arena.fixtures.includes(p.k)) {
      if (
        this.arena.gimmick === 'ice' &&
        this.free(p.k + p.dir.dx + p.dir.dy * COLS)
      )
        dir = p.dir
      if (this.arena.gimmick === 'water')
        dir = p.k < key(7, 6) ? DIRECTIONS[1] : DIRECTIONS[3]
    }
    if (dir) this.shift(p, dir)
  }
  private shrink() {
    this.ring++
    for (let k = 0; k < this.grid.length; k++) {
      if (edge(k) > this.ring) continue
      this.grid[k] = 1
      this.beds.delete(k)
      this.spores.delete(k)
      this.drops.delete(k)
      this.leaves.delete(k)
      this.lamps.delete(k)
    }
    this.pods = this.pods.filter((p) => this.open(p.k))
    const available = this.grid.flatMap((cell, k) => (cell === 0 ? [k] : []))
    for (const p of this.players)
      if (!this.open(p.k) && available.length) {
        p.k = [...available].sort(
          (a, b) => distance(a, p.k) - distance(b, p.k) || a - b,
        )[0]!
        p.from = p.k
        p.move = 0
        p.shield = 40
      }
    this.sound.play('warn')
  }
  update(frames: readonly InputFrame[]) {
    const lead = frames[0] ?? idle
    if (this.phase === 'select') {
      if (lead.pressed.left || lead.pressed.up)
        this.arenaIndex = (this.arenaIndex + 7) % 8
      if (lead.pressed.right || lead.pressed.down)
        this.arenaIndex = (this.arenaIndex + 1) % 8
      if (lead.pressed.b) this.exit = true
      else if (lead.pressed.a || lead.pressed.start) this.start()
      return
    }
    if (this.phase === 'podium') {
      if (lead.pressed.b) this.exit = true
      else if (lead.pressed.a || lead.pressed.start) this.phase = 'select'
      return
    }
    this.ticks++
    for (const p of this.players) {
      if (p.shield > 0) p.shield--
      if (p.pass > 0) p.pass--
      if (p.cursed > 0 && --p.cursed === 0) p.curse = null
      this.controls(p, frames[p.seat] ?? idle)
      const spore = this.spores.get(p.k)
      if (spore) {
        this.spores.delete(p.k)
        p.curse = spore
        p.cursed = 360
        p.pass = 45
        this.sound.play('warn')
      }
      if (p.dizzy === 0 && this.drops.delete(p.k)) {
        p.range = Math.min(4, p.range + 1)
        this.sound.play('pickup')
      }
    }
    for (const p of this.players)
      if (p.curse && p.pass === 0) {
        const rival = this.players.find(
          (q) => q !== p && q.k === p.k && q.pass === 0,
        )
        if (rival) {
          const curse = rival.curse
          const duration = rival.cursed
          rival.curse = p.curse
          rival.cursed = p.cursed
          rival.pass = 90
          p.curse = curse
          p.cursed = duration
          p.pass = 90
        }
      }
    for (const pod of [...this.pods]) {
      if (
        this.arena.gimmick === 'water' &&
        this.ticks % 18 === 0 &&
        this.arena.fixtures.includes(pod.k)
      ) {
        const k = pod.k + (pod.k < key(7, 6) ? 1 : -1)
        if (this.free(k)) pod.k = k
      }
      if (--pod.fuse <= 0) this.burst(pod)
    }
    for (const p of this.players)
      if (
        !p.dizzy &&
        !p.shield &&
        this.blooms.some((b) => b.k === p.k && b.owner !== p.seat)
      ) {
        p.dizzy = DIZZY_TICKS
        p.shield = DIZZY_TICKS + 30
        this.drops.add(p.k)
        p.range = Math.max(1, p.range - 1)
        this.sound.play('pop')
      }
    this.blooms = this.blooms.filter((b) => --b.life > 0)
    if (this.ticks % 600 === 0) this.spawnSpore()
    if (this.phase === 'regulation' && this.ticks >= REGULATION) {
      this.regulation = this.counts
      this.phase = 'last'
      this.sound.play('warn')
    }
    if (this.phase === 'last') {
      const elapsed = this.ticks - REGULATION
      if (elapsed === 1 || elapsed === 480 || elapsed === 960) this.shrink()
      if (elapsed >= LAST_BLOOM) {
        const last = this.counts
        this.podium = this.players
          .map((p) => p.seat)
          .sort(
            (a, b) =>
              this.regulation[b]! - this.regulation[a]! ||
              last[b]! - last[a]! ||
              a - b,
          )
        this.phase = 'podium'
        this.sound.play('level')
      }
    }
  }
  render(g: CanvasRenderingContext2D) {
    if (this.phase === 'select') {
      g.fillStyle = RAMPS.night[0]
      g.fillRect(0, 0, W, H)
      hudPanel(g, 10, 18, W - 20, H - 36, RAMPS.leaf)
      drawText(g, 'FLOWER SHOW', W / 2, 30, {
        scale: 2,
        align: 'center',
        color: RAMPS.gold[4],
      })
      FLOWER_ARENAS.forEach((arena, i) => {
        const y = 54 + i * 17
        hudPanel(
          g,
          22,
          y,
          W - 44,
          15,
          i === this.arenaIndex ? RAMPS.leaf : RAMPS.night,
        )
        drawText(g, arena.name, W / 2, y + 4, {
          align: 'center',
          color: RAMPS.cream[4],
        })
      })
      drawText(g, 'ARROWS ARENA  A GO  B BACK', W / 2, H - 28, {
        align: 'center',
        color: RAMPS.gold[3],
      })
      return
    }
    const arena = this.arena
    cachedLayer(g, 'flower-show-' + this.arenaIndex, W, H, (ctx) => {
      const rand = backdropRng(71)
      ctx.fillStyle = RAMPS.night[0]
      ctx.fillRect(0, 0, W, H)
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          if (edge(key(x, y)) === 0)
            paintWall(ctx, arena.season, x * TILE, HUD + y * TILE, y)
          else
            paintGround(ctx, arena.season, x * TILE, HUD + y * TILE, x, y, rand)
        }
    })
    const center = (k: number) => ({
      x: (k % COLS) * TILE + 8,
      y: HUD + Math.floor(k / COLS) * TILE + 8,
    })
    this.grid.forEach((cell, k) => {
      const { x, y } = center(k)
      if (cell === 1 && edge(k) > 0) paintPillar(g, arena.season, x - 8, y - 8)
      if (cell === 2) bevel(g, x - 7, y - 7, 14, 14, RAMPS.leaf)
      if (cell === 3)
        bevel(
          g,
          x - 7,
          y - 7,
          14,
          14,
          this.cracked.has(k) ? RAMPS.steel : RAMPS.sky,
        )
    })
    for (const [k, owner] of this.beds) {
      const { x, y } = center(k)
      g.fillStyle = rgba(COLOURS[owner]!, 0.38)
      g.fillRect(x - 7, y - 7, 14, 14)
      for (let i = 0; i < 4; i++) {
        g.fillStyle = COLOURS[owner]!
        g.fillRect(x - 4 + (i % 2) * 5, y - 4 + Math.floor(i / 2) * 5, 3, 3)
      }
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(x - 1, y - 1, 2, 2)
    }
    for (const k of arena.fixtures) {
      if (!this.open(k)) continue
      const { x, y } = center(k)
      if (arena.gimmick === 'lamp') {
        if (this.lamps.has(k)) glow(g, x, y, 24, RAMPS.gold[3], 0.6)
        bevel(
          g,
          x - 2,
          y - 5,
          4,
          10,
          this.lamps.has(k) ? RAMPS.gold : RAMPS.steel,
        )
      } else if (arena.gimmick === 'warp') shadedOrb(g, x, y, 6, RAMPS.purple)
      else if (arena.gimmick === 'mushroom') shadedOrb(g, x, y, 5, RAMPS.rust)
      else if (arena.gimmick === 'water' || arena.gimmick === 'ice') {
        g.fillStyle = rgba(RAMPS.sky[4], 0.55)
        g.fillRect(x - 7, y - 3, 14, 6)
        drawText(
          g,
          arena.gimmick === 'water' ? (k < key(7, 6) ? '>' : '<') : 'ICE',
          x,
          y - 3,
          { align: 'center', outline: INK },
        )
      } else if (arena.gimmick === 'wind')
        drawText(
          g,
          ['^', '>', 'V', '<'][Math.floor(this.ticks / 240) % 4]!,
          x,
          y - 3,
          { align: 'center', outline: INK },
        )
      else if (this.leaves.has(k))
        for (let i = 0; i < 3; i++)
          shadedOrb(g, x - 4 + i * 4, y, 3, RAMPS.gold)
    }
    if (arena.gimmick === 'lamp') {
      g.fillStyle = 'rgba(5,9,24,0.66)'
      this.grid.forEach((cell, k) => {
        if (
          cell === 0 &&
          !this.beds.has(k) &&
          ![...this.lamps].some((lamp) => distance(lamp, k) <= 2)
        ) {
          const { x, y } = center(k)
          g.fillRect(x - 8, y - 8, 16, 16)
        }
      })
    }
    for (const [k, curse] of this.spores) {
      const { x, y } = center(k)
      shadedOrb(g, x, y, 5, RAMPS.purple)
      drawText(
        g,
        curse === 'reverse' ? 'R' : curse === 'tiny' ? 'T' : 'A',
        x,
        y - 3,
        { align: 'center', color: RAMPS.cream[4] },
      )
    }
    for (const k of this.drops) {
      const { x, y } = center(k)
      shadedOrb(g, x, y, 3, RAMPS.gold)
    }
    for (const pod of this.pods) {
      const { x, y } = center(pod.k)
      shadedOrb(g, x, y, 6, RAMPS.earth)
      g.fillStyle = COLOURS[pod.owner]!
      g.fillRect(x - 3, y - 3, 6, 3)
      if (pod.fuse < 30 && pod.fuse % 8 < 4)
        glow(g, x, y, 10, RAMPS.gold[4], 0.7)
    }
    for (const bloom of this.blooms) {
      const { x, y } = center(bloom.k)
      glow(g, x, y, 12, COLOURS[bloom.owner]!, 0.45)
      shadedOrb(g, x, y, 4, RAMPS.cream)
    }
    for (const p of this.players) {
      const to = center(p.k),
        from = center(p.from)
      const f = Math.min(1, p.move / 8)
      const x = to.x + (from.x - to.x) * f,
        y = to.y + (from.y - to.y) * f
      shadedOrb(g, x, y, 6, RAMPS.steel)
      g.fillStyle = COLOURS[p.seat]!
      g.fillRect(x - 4, y - 4, 8, 6)
      g.fillStyle = INK
      g.fillRect(x - 2, y - 2, 1, 2)
      g.fillRect(x + 2, y - 2, 1, 2)
      drawText(
        g,
        p.dizzy
          ? 'ZZ'
          : p.curse
            ? p.curse[0]!.toUpperCase()
            : String(p.seat + 1),
        x,
        y - 12,
        { align: 'center', outline: INK, color: COLOURS[p.seat] },
      )
    }
    g.fillStyle = RAMPS.night[0]
    g.fillRect(0, 0, W, HUD)
    const time = Math.ceil(
      (this.phase === 'regulation'
        ? REGULATION - this.ticks
        : REGULATION + LAST_BLOOM - this.ticks) / 60,
    )
    drawText(g, this.phase === 'regulation' ? arena.name : 'LAST BLOOM', 4, 3, {
      color: RAMPS.gold[4],
    })
    drawText(g, String(Math.max(0, time)) + 'S', W - 4, 3, {
      align: 'right',
      color: RAMPS.cream[4],
    })
    this.counts.forEach((count, i) =>
      drawText(g, 'P' + (i + 1) + ':' + count, 4 + i * 59, 14, {
        color: COLOURS[i],
      }),
    )
    if (this.phase === 'last')
      drawText(g, 'HEDGES CLOSING!', W / 2, H - 14, {
        align: 'center',
        outline: INK,
        color: RAMPS.gold[4],
      })
    if (this.phase === 'podium') {
      g.fillStyle = rgba(INK, 0.92)
      g.fillRect(0, 0, W, H)
      hudPanel(g, 10, 20, W - 20, H - 40, RAMPS.leaf)
      drawText(g, 'FLOWER SHOW', W / 2, 32, {
        scale: 2,
        align: 'center',
        color: RAMPS.gold[4],
      })
      this.podium.forEach((seat, i) => {
        const y = 61 + i * 29
        const tied =
          i > 0 &&
          this.regulation[seat] === this.regulation[this.podium[i - 1]!] &&
          this.counts[seat] === this.counts[this.podium[i - 1]!]
        hudPanel(g, 24, y, W - 48, 24, i === 0 ? RAMPS.gold : RAMPS.night)
        drawText(
          g,
          (tied ? '=' : String(i + 1)) + '. GARDENER ' + (seat + 1),
          31,
          y + 5,
          { color: COLOURS[seat], outline: INK },
        )
        drawText(
          g,
          this.regulation[seat] + ' BEDS / ' + this.counts[seat] + ' LAST',
          31,
          y + 15,
          { color: RAMPS.cream[4], outline: INK },
        )
      })
      drawText(g, 'A REMATCH  B MODES', W / 2, H - 30, {
        align: 'center',
        color: RAMPS.gold[4],
      })
    }
  }
}
