// The Glare: four prisms, a rescue, then a nonviolent Welcome Glow finale.
import { drawText } from '../font'
import { RAMPS, glow, shadedOrb, rgba } from '../snes'
import { drawMoth, KIND_ART, drawLantern } from './art'
import { inCone } from './flock'
import { W, type Pt } from './zones'
import type { BossFight, GuardianWorld, GuardianHit } from './boss'
export class Glare implements BossFight {
  readonly name = 'THE GLARE'
  readonly calmLine = 'THE CENTRE LANTERN IS HOME'
  x = W / 2
  y = 84
  phase = 1
  holding = false
  done = false
  phaseTick = 0
  prisms = [3, 3, 3, 3]
  rescueHP = 8
  guide = 0
  captured = false
  get needsWelcome() {
    return this.phase === 3 && !this.done
  }
  prism(i: number): Pt {
    const a = this.phaseTick / 88 + (i * Math.PI) / 2
    return { x: this.x + Math.cos(a) * 43, y: this.y + Math.sin(a) * 32 }
  }
  private next() {
    this.phase++
    this.phaseTick = 0
  }
  update(w: GuardianWorld): GuardianHit | undefined {
    if (this.done) return undefined
    this.phaseTick++
    const t = this.phaseTick
    this.x = W / 2 + Math.sin(t / 95) * (this.phase === 3 ? 48 : 30)
    this.y = this.phase === 3 ? Math.min(w.shipY - 40, 100 + t * 0.72) : 84
    if (this.phase === 1) {
      if (t % 82 === 64) w.sound('warn')
      if (t % 82 === 0)
        for (let i = 0; i < 4; i++)
          if (this.prisms[i]! > 0) {
            const p = this.prism(i)
            w.dust(p.x, p.y, (w.lanternX - p.x) / 95)
          }
    } else if (this.phase === 2) {
      if (t === 20) w.sound('warn')
      if (t >= 85 && !this.captured && w.open) {
        this.captured = true
        this.holding = w.finaleCapture?.() ?? false
      }
      if (this.captured && t % 82 === 0)
        for (let i = -1; i <= 1; i++)
          w.dust(this.x + i * 14, this.y + 12, i * 0.5)
    } else {
      if (w.welcome && inCone(this.x, this.y, w.lanternX, w.shipY))
        this.guide = Math.min(120, this.guide + 1)
      else this.guide = Math.max(0, this.guide - 0.3)
      if (this.guide >= 120) {
        this.done = true
        return {
          kind: 'body',
          points: 4000,
          x: this.x,
          y: this.y,
          calmed: true,
          freeAll: true,
        }
      }
    }
    return undefined
  }
  hit(x: number, y: number): GuardianHit | null {
    if (this.done) return null
    if (this.phase === 1) {
      const i = this.prisms.findIndex((hp, j) => {
        const p = this.prism(j)
        return hp > 0 && Math.hypot(p.x - x, p.y - y) < 11
      })
      if (i < 0) return null
      this.prisms[i] = this.prisms[i]! - 1
      const over = this.prisms.every((hp) => hp === 0)
      if (over) this.next()
      return {
        kind: 'panel',
        points: this.prisms[i] === 0 ? 300 : 80,
        x,
        y,
        phaseOver: over,
      }
    }
    if (Math.hypot(x - this.x, y - this.y) > 21) return null
    if (this.phase === 3 || !this.captured)
      return { kind: 'shrug', points: 0, x, y }
    this.rescueHP--
    if (this.rescueHP > 0) return { kind: 'body', points: 100, x, y }
    const held = this.holding
    this.holding = false
    this.next()
    return {
      kind: 'body',
      points: 1000,
      x,
      y,
      phaseOver: true,
      freeAll: true,
      rescueLantern: held,
    }
  }
  grip() {
    return this.phase === 2 && !this.captured
      ? Math.min(1, this.phaseTick / 85)
      : 0
  }
  phaseBanner() {
    return this.phase === 2
      ? { text: 'THE GLARE CAPTURES!', sub: 'BEAM THE ORB TO RESCUE' }
      : { text: 'GUIDE IT HOME', sub: 'HOLD B UNDER THE SOFT LIGHT' }
  }
  pilot() {
    const i = this.prisms.findIndex((hp) => hp > 0)
    return {
      aim: this.phase === 1 && i >= 0 ? this.prism(i).x : this.x,
      push: 0,
    }
  }
  render(g: CanvasRenderingContext2D, tick: number, shipY: number) {
    if (this.done) return
    const ramp = this.phase === 3 ? RAMPS.gold : RAMPS.cream
    glow(
      g,
      this.x,
      this.y,
      this.phase === 3 ? 24 : 55,
      ramp[4],
      this.phase === 3 ? 0.45 : 0.8,
    )
    shadedOrb(g, this.x, this.y, this.phase === 3 ? 10 : 21, ramp)
    if (this.phase === 1)
      for (let i = 0; i < 4; i++)
        if (this.prisms[i]! > 0) {
          const p = this.prism(i)
          glow(g, p.x, p.y, 16, RAMPS.sky[3], 0.55)
          shadedOrb(g, p.x, p.y, 8, RAMPS.sky)
          drawMoth(
            g,
            KIND_ART.luna,
            p.x,
            p.y + 13,
            Math.PI / 2,
            Math.floor(tick / 8) % 2,
          )
        }
    if (this.phase === 2) {
      if (!this.captured) {
        g.fillStyle = rgba(RAMPS.purple[3], 0.12 + this.grip() * 0.25)
        g.fillRect(0, this.y + 15, W, shipY - this.y)
      } else if (this.holding) drawLantern(g, this.x, this.y + 28, true, tick)
      drawText(g, 'RESCUE ' + this.rescueHP, this.x, this.y - 34, {
        align: 'center',
        color: RAMPS.gold[4],
        outline: '#101020',
      })
    }
    if (this.phase === 3) {
      g.fillStyle = '#231c3e'
      g.fillRect(this.x - 28, this.y - 23, 56, 6)
      g.fillStyle = RAMPS.gold[4]
      g.fillRect(this.x - 27, this.y - 22, (54 * this.guide) / 120, 4)
    }
  }
}
export const theGlare = (): BossFight => new Glare()
