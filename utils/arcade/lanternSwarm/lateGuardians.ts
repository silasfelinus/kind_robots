// Four late-watch Guardians share the BossFight contract, not their attacks.
import { RAMPS, glow, shadedOrb, rgba } from '../snes'
import { drawText } from '../font'
import { drawMoth, KIND_ART } from './art'
import { W, type Pt } from './zones'
import type { BossFight, GuardianWorld, GuardianHit } from './boss'
import { lean } from './boss'

type Style = 'storm' | 'ribbon' | 'owl' | 'flower'
type Target = Pt & { id: number; hp: number }
const CONFIG = {
  storm: {
    name: 'THE STORM DRUMMER',
    calm: 'THE THUNDER SOFTENS',
    part: 'drum',
    count: 3,
    ramp: RAMPS.sky,
  },
  ribbon: {
    name: 'THE AURORA RIBBON',
    calm: 'THE CURTAIN DANCES',
    part: 'segment',
    count: 7,
    ramp: RAMPS.teal,
  },
  owl: {
    name: 'THE CLOCKWORK OWL',
    calm: 'THE CLOCK RESTS',
    part: 'gear',
    count: 2,
    ramp: RAMPS.gold,
  },
  flower: {
    name: 'THE MOONFLOWER QUEEN',
    calm: 'THE GARDEN BLOOMS',
    part: 'petal',
    count: 6,
    ramp: RAMPS.pink,
  },
} as const
class LateGuardian implements BossFight {
  x = W / 2
  y = 78
  phase = 1
  holding = false
  done = false
  tick = 0
  phaseTick = 0
  targets: Target[] = []
  captured = false
  private cfg: (typeof CONFIG)[Style]
  constructor(
    private style: Style,
    private lap: number,
  ) {
    this.cfg = CONFIG[style]
    this.resetTargets()
  }
  get name() {
    return this.cfg.name
  }
  get calmLine() {
    return this.cfg.calm
  }
  private resetTargets() {
    this.phaseTick = 0
    const count =
      this.phase === 1
        ? this.cfg.count
        : this.style === 'flower' && this.phase === 2
          ? 4
          : 1
    this.targets = Array.from({ length: count }, (_, id) => ({
      id,
      x: this.x,
      y: this.y,
      hp: this.phase === 3 ? 5 + this.lap : this.style === 'ribbon' ? 1 : 2,
    }))
    this.positions()
  }
  private positions() {
    const t = this.phaseTick
    const count = this.targets.length
    for (const p of this.targets) {
      const i = p.id
      if (this.style === 'storm' && this.phase === 1) {
        p.x = W / 2 + (i - 1) * 56
        p.y = 83 + Math.sin(t / 20 + i) * 5
      } else if (this.style === 'ribbon' && this.phase === 1) {
        const remaining = this.targets.filter((q) => q.hp > 0).length
        p.x = 24 + i * 28 + Math.sin(t / (34 + remaining * 4) + i * 0.8) * 14
        p.y = 82 + Math.sin(t / 35 + i * 0.75) * 22
      } else if (this.style === 'owl' && this.phase === 1) {
        const a = t / 90 + i * Math.PI
        p.x = this.x + Math.cos(a) * 44
        p.y = this.y + Math.sin(a) * 30
      } else if (this.style === 'flower' && this.phase < 3) {
        const a = t / 100 + (i * Math.PI * 2) / count
        p.x = this.x + Math.cos(a) * 34
        p.y = this.y + Math.sin(a) * 25
      } else {
        p.x = this.x
        p.y = this.y
      }
    }
  }
  update(w: GuardianWorld): undefined {
    if (this.done) return undefined
    this.tick++
    this.phaseTick++
    const t = this.phaseTick
    this.x =
      W / 2 +
      Math.sin(t / (this.phase === 3 ? 44 : 82)) * (this.phase === 3 ? 75 : 35)
    this.y = this.phase === 3 ? 88 + Math.max(0, Math.sin(t / 52)) * 160 : 78
    this.positions()
    const remaining = this.targets.filter((p) => p.hp > 0).length
    if (this.style === 'storm' && this.phase === 1) {
      const beat = 48 + remaining * 12
      if (t % beat === beat - 18) w.sound('warn')
      if (t % beat === 0)
        for (const p of this.targets.filter((q) => q.hp > 0)) {
          for (let i = 0; i < 3; i++) w.dust(p.x + (i - 1) * 7, p.y + 10, 0)
        }
    } else if (this.style === 'owl' && this.phase === 1) {
      if (t % 60 === 44) w.sound('warn')
      if (t % 60 === 0)
        for (const p of this.targets.filter((q) => q.hp > 0))
          for (let j = -1; j <= 1; j++) w.dust(p.x, p.y, j * 0.75)
    } else if (this.style === 'flower' && this.phase === 2 && !this.captured) {
      if (t === 25) w.sound('warn')
      if (t === 65) {
        this.captured = true
        w.takeFlock?.()
      }
    } else if (t % Math.max(24, 70 - this.phase * 10 - this.lap * 3) === 0) {
      const vx = Math.max(-1.2, Math.min(1.2, (w.lanternX - this.x) / 70))
      w.dust(this.x, this.y + 12, vx)
      if (this.phase === 3) {
        w.dust(this.x - 14, this.y + 8, -0.9)
        w.dust(this.x + 14, this.y + 8, 0.9)
      }
    }
    if (
      this.phase === 3 &&
      w.open &&
      Math.abs(this.x - w.lanternX) < 15 &&
      Math.abs(this.y - w.shipY) < 16
    )
      w.crash(this.x)
    return undefined
  }
  hit(x: number, y: number): GuardianHit | null {
    if (this.done) return null
    const target = this.targets.find(
      (p) =>
        p.hp > 0 && Math.hypot(p.x - x, p.y - y) < (this.phase === 3 ? 18 : 10),
    )
    if (!target) return null
    if (
      this.style === 'flower' &&
      ((this.phase === 1 && this.phaseTick % 100 >= 55) ||
        (this.phase === 2 && !this.captured))
    )
      return { kind: 'shrug', points: 0, x, y }
    target.hp--
    const hit: GuardianHit = {
      kind: this.cfg.part,
      points: target.hp ? 50 : 250,
      x: target.x,
      y: target.y,
    }
    if (!target.hp && this.style === 'ribbon' && this.phase === 1)
      hit.friend = 'luna'
    if (!target.hp && this.style === 'flower' && this.phase === 2)
      hit.freeFlock = true
    if (this.targets.every((p) => p.hp <= 0)) {
      if (this.phase === 3) {
        this.done = true
        hit.calmed = true
        hit.points += 1500
      } else {
        this.phase++
        this.resetTargets()
        hit.phaseOver = true
      }
    }
    return hit
  }
  grip() {
    return this.style === 'flower' && this.phase === 2 && !this.captured
      ? Math.min(1, this.phaseTick / 65)
      : 0
  }
  phaseBanner() {
    return {
      text:
        this.phase === 2
          ? this.style === 'flower'
            ? 'FLOCK CAPTURE!'
            : 'GUARDIAN UNMASKED!'
          : 'FINAL SWOOP!',
      sub:
        this.style === 'flower' && this.phase === 2
          ? 'BEAM THE PETALS TO FREE FRIENDS'
          : 'FOLLOW THE GLOWING TARGET',
    }
  }
  pilot(lanternX: number, shipY: number) {
    const p = this.targets.find((t) => t.hp > 0)
    return {
      aim: p?.x ?? null,
      push: lean(lanternX, shipY, this.x, this.y, 20),
    }
  }
  render(g: CanvasRenderingContext2D, tick: number, shipY: number) {
    if (this.done) return
    const ramp = this.cfg.ramp
    const flap = Math.floor(tick / 8) % 2
    const kind =
      this.style === 'storm'
        ? 'puffer'
        : this.style === 'ribbon'
          ? 'comet'
          : this.style === 'owl'
            ? 'pendulum'
            : 'moon'
    glow(g, this.x, this.y, 42, ramp[3], 0.3)
    drawMoth(
      g,
      KIND_ART[kind],
      this.x,
      this.y,
      Math.PI / 2,
      flap,
      this.phase === 3 ? 3 : 2,
    )
    if (this.style === 'owl' && this.phase === 1) {
      g.strokeStyle = rgba(ramp[3], 0.75)
      g.lineWidth = 3
      for (const p of this.targets.filter((q) => q.hp > 0)) {
        g.beginPath()
        g.moveTo(this.x, this.y)
        g.lineTo(p.x, p.y)
        g.stroke()
      }
    }
    if (this.style === 'ribbon' && this.phase === 1) {
      g.strokeStyle = ramp[2]
      g.lineWidth = 5
      g.beginPath()
      this.targets
        .filter((p) => p.hp > 0)
        .forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
      g.stroke()
    }
    for (const p of this.targets.filter((q) => q.hp > 0)) {
      glow(g, p.x, p.y, 15, ramp[4], 0.55)
      const shielded =
        this.style === 'flower' &&
        ((this.phase === 1 && this.phaseTick % 100 >= 55) ||
          (this.phase === 2 && !this.captured))
      shadedOrb(g, p.x, p.y, 8, shielded ? RAMPS.steel : ramp)
      drawText(g, shielded ? 'X' : String(p.hp), p.x, p.y - 3, {
        align: 'center',
        color: '#ffffff',
        outline: '#101020',
      })
      if (
        this.style === 'storm' &&
        this.phase === 1 &&
        this.phaseTick %
          (48 + this.targets.filter((q) => q.hp > 0).length * 12) >=
          30
      ) {
        g.fillStyle = rgba(ramp[4], 0.18)
        g.fillRect(p.x - 6, p.y + 10, 12, shipY - p.y)
      }
    }
    if (this.grip() > 0) {
      g.fillStyle = rgba(ramp[3], 0.15 * this.grip())
      g.fillRect(0, this.y + 10, W, shipY - this.y)
    }
  }
}
export const stormDrummer = (lap: number): BossFight =>
  new LateGuardian('storm', lap)
export const auroraRibbon = (lap: number): BossFight =>
  new LateGuardian('ribbon', lap)
export const clockworkOwl = (lap: number): BossFight =>
  new LateGuardian('owl', lap)
export const moonflowerQueen = (lap: number): BossFight =>
  new LateGuardian('flower', lap)
