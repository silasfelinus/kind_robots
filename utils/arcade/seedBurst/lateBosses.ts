// The Orchard and Frost Conservatory each end in a three-phase encounter.
import type { Boss, BossHost, Tile } from './bosses'
import { INK, RAMPS, bevel, glow, shadedOrb } from '../snes'
import { drawText } from '../font'

const TILE = 16
const HUD = 24
const same = (a: Tile, x: number, y: number) => a.x === x && a.y === y
const point = (t: Tile) => ({ x: t.x * TILE + 8, y: HUD + t.y * TILE + 8 })
const CENTER = { x: 7, y: 6 }
const CYGNETS: Tile[] = [
  { x: 3, y: 5 },
  { x: 7, y: 7 },
  { x: 11, y: 5 },
]
abstract class LateBoss implements Boss {
  abstract readonly kind: 'scarecrow' | 'topiary'
  abstract readonly name: string
  readonly maxHits = 8
  hitsLeft = 8
  phase = 1
  done = false
  protected tick = 0
  protected lastChain: object | null = null
  protected celebrate = 0
  protected warning: Tile[] = []
  abstract body(): Tile[]
  abstract weak(): Tile[]
  abstract update(host: BossHost): void
  abstract bloom(x: number, y: number, chain: object, host: BossHost): void
  danger() {
    return this.warning
  }
  protected hit(chain: object, host: BossHost) {
    if (this.lastChain === chain || this.celebrate) return
    this.lastChain = chain
    this.hitsLeft--
    host.sound('pop')
    if (this.hitsLeft === 5 || this.hitsLeft === 2) {
      this.phase++
      this.tick = 0
      this.warning = []
      this.phaseIntro(host)
    } else if (this.hitsLeft === 0) {
      this.celebrate = 90
      this.warning = []
      host.say(this.name + ' IS SAVED!', 'THE GARDEN BLOOMS')
    }
  }
  protected phaseIntro(_host: BossHost) {}
  protected time() {
    if (this.celebrate) {
      if (--this.celebrate === 0) this.done = true
      return false
    }
    this.tick++
    return !this.done
  }
  renderUnder(g: CanvasRenderingContext2D, tick: number) {
    for (const t of this.warning) {
      const p = point(t)
      g.fillStyle =
        tick % 10 < 5 ? 'rgba(255,180,70,.6)' : 'rgba(255,180,70,.25)'
      g.fillRect(p.x - 7, p.y - 7, 14, 14)
    }
    for (const t of this.weak()) {
      const p = point(t)
      glow(g, p.x, p.y, 11, RAMPS.gold[3], 0.6)
      g.strokeStyle = RAMPS.gold[4]
      g.strokeRect(p.x - 6, p.y - 6, 12, 12)
    }
  }
  render(g: CanvasRenderingContext2D, tick: number) {
    const p = point(CENTER)
    drawText(g, this.name + ' ' + this.phase + '/3', 120, HUD + 2, {
      align: 'center',
      color: RAMPS.cream[4],
      outline: INK,
    })
    for (const t of this.body()) {
      const q = point(t)
      if (this.kind === 'scarecrow') {
        bevel(g, q.x - 2, q.y - 3, 4, 12, RAMPS.earth)
        bevel(g, q.x - 9, q.y - 7, 18, 5, RAMPS.rust)
        shadedOrb(g, q.x, q.y - 8, 6, RAMPS.gold)
        bevel(g, q.x - 8, q.y - 15, 16, 4, RAMPS.earth)
        g.fillStyle = INK
        g.fillRect(q.x - 3, q.y - 9, 2, 2)
        g.fillRect(q.x + 2, q.y - 9, 2, 2)
      } else {
        shadedOrb(g, q.x, q.y + 2, 8, RAMPS.sky)
        shadedOrb(g, q.x + 4, q.y - 6, 5, RAMPS.cream)
        bevel(g, q.x + 7, q.y - 7, 5, 3, RAMPS.gold, { depth: 1 })
        g.fillStyle = INK
        g.fillRect(q.x + 4, q.y - 8, 1, 1)
      }
    }
    if (this.celebrate || this.done)
      shadedOrb(g, p.x, p.y, 12 + (tick % 3), RAMPS.leaf)
  }
}

export class HarvestScarecrow extends LateBoss {
  readonly kind = 'scarecrow' as const
  readonly name = 'HARVEST SCARECROW'
  private hat: Tile = { x: 7, y: 3 }
  body() {
    return this.celebrate || this.done
      ? []
      : this.phase === 3
        ? [this.hat]
        : [CENTER]
  }
  weak() {
    return this.body()
  }
  protected override phaseIntro(host: BossHost) {
    host.say(
      this.name,
      this.phase === 2
        ? 'FOLLOW THE WIND WITH DANDELION'
        : 'BLOOM THE SWOOPING HAT',
    )
  }
  update(host: BossHost) {
    if (!this.time()) return
    const cycle = this.tick % 180
    if (this.phase === 1) {
      if (cycle === 60) {
        const t = host.gardeners()[0]
        this.warning = t ? [{ ...t }] : []
        host.sound('warn')
      }
      if (cycle === 120) {
        for (const t of this.warning) host.spawnGrump?.('gnat', t.x, t.y)
        this.warning = []
      }
    } else if (this.phase === 2) {
      if (cycle === 60) {
        host.say('WIND TURNING!', 'FOLLOW THE GUST')
        host.sound('warn')
      }
      if (cycle === 120) host.turnWind?.()
    } else {
      if (cycle === 40) {
        const t = host.gardeners()[0]
        this.warning = t
          ? Array.from({ length: 13 }, (_, i) => ({ x: i + 1, y: t.y }))
          : []
        host.sound('warn')
      }
      if (
        cycle >= 90 &&
        cycle < 150 &&
        cycle % 8 === 0 &&
        this.warning.length
      ) {
        const t = this.warning[Math.min(12, Math.floor((cycle - 90) / 8) * 2)]!
        if (host.ground(t.x, t.y)) {
          this.hat = { ...t }
          host.bonkAt(t.x, t.y, 'SWOOPING HAT')
        }
      }
      if (cycle === 150) this.warning = []
    }
  }
  impact(
    x: number,
    y: number,
    variety: string,
    rolling: boolean,
    chain: object,
    host: BossHost,
  ) {
    if (
      this.phase === 1 &&
      variety === 'pumpkin' &&
      rolling &&
      same(CENTER, x, y)
    )
      this.hit(chain, host)
  }
  podBloom(
    x: number,
    y: number,
    variety: string,
    chain: object,
    host: BossHost,
  ) {
    if (this.phase === 2 && variety === 'dandelion' && same(CENTER, x, y))
      this.hit(chain, host)
  }
  bloom(x: number, y: number, chain: object, host: BossHost) {
    if (this.phase === 3 && same(this.hat, x, y)) this.hit(chain, host)
  }
}

export class FrostTopiary extends LateBoss {
  readonly kind = 'topiary' as const
  readonly name = 'FROST TOPIARY'
  private cygnets = new Set<number>()
  private window = 0
  body() {
    return this.celebrate || this.done
      ? []
      : this.phase === 2
        ? CYGNETS
        : [CENTER]
  }
  weak() {
    return this.phase === 2
      ? CYGNETS.filter((_, i) => !this.cygnets.has(i))
      : this.body()
  }
  protected override phaseIntro(host: BossHost) {
    host.say(
      this.name,
      this.phase === 2
        ? 'BLOOM ALL THREE CYGNETS TOGETHER'
        : 'THAW THE RING OF PODS',
    )
  }
  update(host: BossHost) {
    if (!this.time()) return
    if (this.window > 0 && --this.window === 0) this.cygnets.clear()
    const cycle = this.tick % 180
    if (this.phase === 1) {
      const col = 3 + 2 * (Math.floor(this.tick / 180) % 5)
      if (cycle === 60) {
        this.warning = Array.from({ length: 11 }, (_, i) => ({
          x: col,
          y: i + 1,
        }))
        host.sound('warn')
      }
      if (cycle === 120) {
        host.slideColumn?.(col, Math.floor(this.tick / 180) % 2 === 0 ? 1 : -1)
        this.warning = []
      }
    } else if (this.phase === 3) {
      if (cycle === 50) {
        host.say('FROST HEART!', 'CHAIN-THAW THE PODS')
        host.sound('warn')
      }
      if (cycle === 100) host.freezePods?.()
    }
  }
  bloom(x: number, y: number, chain: object, host: BossHost) {
    if (this.phase === 2) {
      const i = CYGNETS.findIndex((t) => same(t, x, y))
      if (i < 0 || this.cygnets.has(i)) return
      if (!this.window) this.window = 180
      this.cygnets.add(i)
      if (this.cygnets.size === 3) {
        this.cygnets.clear()
        this.window = 0
        this.hit(chain, host)
      }
    } else if (this.phase === 1 && same(CENTER, x, y)) this.hit(chain, host)
  }

  // Ordinary blooms cannot hurt the heart: a thawed pod must burst into it.
  podBloom(
    x: number,
    y: number,
    _variety: string,
    chain: object,
    host: BossHost,
    thawed = false,
  ) {
    if (this.phase === 3 && thawed && same(CENTER, x, y)) this.hit(chain, host)
  }
}
