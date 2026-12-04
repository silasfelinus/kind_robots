import { drawText } from '../font'
import { INK, RAMPS, glow, shadedOrb } from '../snes'
import type { Boss, BossHost, Tile } from './bosses'
import type { GrumpKind } from './plots'

const HEART = { x: 7, y: 6 }
const RAIN: readonly GrumpKind[] = ['slug', 'hopper', 'weevil', 'frost-moth']

export class GrumbleBlight implements Boss {
  readonly kind = 'blight' as const
  readonly name = 'GRUMBLE BLIGHT'
  readonly maxHits = 7
  hitsLeft = 7
  phase = 1
  done = false
  private tick = 0
  private chains = new WeakSet<object>()
  private planted = false

  body(): Tile[] {
    return this.phase < 3 ? [HEART] : []
  }

  weak(): Tile[] {
    return this.body()
  }

  danger(): Tile[] {
    return this.body()
  }

  update(host: BossHost) {
    this.tick++
    if (this.planted) {
      if (this.tick >= 100) this.done = true
      return
    }
    if (this.phase === 1 && this.tick % 120 === 0) {
      const wave = Math.floor(this.tick / 120) - 1
      host.spawnGrump?.(RAIN[wave % RAIN.length]!, wave % 2 ? 11 : 3, 5)
    }
    if (this.phase === 2 && this.tick % 360 === 0) {
      host.extinguish?.()
      host.say('LIGHTS OUT!', 'BLOOM A LAMP NEAR THE CLOUD')
    }
  }

  bloom(x: number, y: number, chain: object, host: BossHost) {
    if (this.phase >= 3 || x !== HEART.x || y !== HEART.y) return
    if (this.phase === 2 && !host.lit?.(x, y)) return
    if (this.chains.has(chain)) return
    this.chains.add(chain)
    this.hitsLeft--
    host.sound('blip')
    if (this.hitsLeft === 4) {
      this.phase = 2
      this.tick = 0
      host.extinguish?.()
      host.say('THE BLACKOUT!', 'LIGHT LAMPS TO REACH THE HEART')
    } else if (this.hitsLeft === 1) {
      this.phase = 3
      this.tick = 0
      host.say('ONE SAD SEED', 'WALK TO IT AND PRESS A TO PLANT')
    }
  }

  plant(x: number, y: number, host: BossHost): boolean {
    if (this.phase !== 3 || this.planted || x !== HEART.x || y !== HEART.y)
      return false
    this.planted = true
    this.hitsLeft = 0
    this.tick = 0
    host.sound('level')
    host.say('THE GREAT TREE!', 'THE ESTATE BLOOMS AGAIN')
    return true
  }

  renderUnder(g: CanvasRenderingContext2D, tick: number) {
    if (this.phase === 3)
      glow(g, 120, 128, 18, RAMPS.gold[3], 0.5 + Math.sin(tick / 8) * 0.2)
  }

  render(g: CanvasRenderingContext2D, tick: number) {
    if (this.planted) {
      g.fillStyle = RAMPS.earth[2]
      g.fillRect(116, 104, 8, 30)
      for (const x of [104, 120, 136]) shadedOrb(g, x, 98, 15, RAMPS.leaf)
      for (const x of [108, 120, 132]) shadedOrb(g, x, 94, 4, RAMPS.pink)
      return
    }
    if (this.phase === 3) {
      shadedOrb(g, 120, 128, 5, RAMPS.gold)
      drawText(g, 'PLANT', 120, 113, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: INK,
      })
      return
    }
    for (let i = 0; i < 5; i++)
      shadedOrb(
        g,
        100 + i * 10,
        121 + Math.sin(tick / 13 + i) * 5,
        12,
        RAMPS.purple,
      )
    g.fillStyle = RAMPS.gold[4]
    g.fillRect(115, 122, 3, 3)
    g.fillRect(123, 122, 3, 3)
  }
}
