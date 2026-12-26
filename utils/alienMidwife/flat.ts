// The shift without a headset: a mouse, a finger, a few keys, and eyes that turn when the
// pointer nears the edge of the picture. It only listens to an element and says where somebody
// looks and points; whoever owns the page draws, and shows which of the four an empty hand does.
import type { Bare, Game, Input, PointerIn } from './game'
import { add, clamp, ease, scale, unit } from './math'
import type { Vec3 } from './math'

export const BARE: readonly Bare[] = ['stimulate', 'pull', 'tickle', 'punch']
const HOME: Vec3 = [0, 1.55, -0.35],
  REACH = 0.62
/** Keys that are held to move. */
const MOVES: Record<string, readonly [number, number, number]> = {
  KeyW: [0, 1, 0],
  KeyS: [0, -1, 0],
  KeyA: [-1, 0, 0],
  KeyD: [1, 0, 0],
  ArrowUp: [0, 1, 0],
  ArrowDown: [0, -1, 0],
  ArrowLeft: [0, 0, -1],
  ArrowRight: [0, 0, 1],
}

export class Flat {
  game: Game
  bare: Bare = 'tickle'
  /** Up and down, in radians: narrower on a wide screen, wider on a tall one. */
  fov = 1.12
  /** Whether it listens at all. */
  awake = false
  /** The page's own words for what a key did. */
  onPick: ((bare: Bare) => void) | null = null
  yaw = 0
  pitch = -0.1
  private yawTo = 0
  private pitchTo = -0.1
  readonly eyes: Vec3 = [...HOME]
  private readonly eyesTo: Vec3 = [...HOME]
  private x = 0
  private y = 0
  private width = 1
  private height = 1
  private over = false
  private down = false
  private touch = false
  private turning: {
    x: number
    y: number
    yaw: number
    pitch: number
    far: number
  } | null = null
  private tap = 0
  private edge = 0
  private readonly held = new Set<string>()
  private readonly el: HTMLElement
  private readonly undo: (() => void)[] = []

  constructor(el: HTMLElement, game: Game) {
    this.el = el
    this.game = game
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      act: (event: HTMLElementEventMap[K]) => void,
      target: EventTarget = el,
      options?: AddEventListenerOptions,
    ) => {
      const heard = (e: Event) => {
        if (this.awake) act(e as HTMLElementEventMap[K])
      }
      target.addEventListener(type, heard, options)
      this.undo.push(() => target.removeEventListener(type, heard, options))
    }
    on('pointerdown', (e) => {
      this.at(e)
      this.touch = e.pointerType !== 'mouse'
      this.over = true
      if (e.button === 2) {
        this.turning = {
          x: e.clientX,
          y: e.clientY,
          yaw: this.yawTo,
          pitch: this.pitchTo,
          far: 0,
        }
        this.back = true
        return
      }
      if (e.button !== 0) return
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* it has gone already */
      }
      // On something, it is the game's; on nothing, it turns the head.
      const spot = this.game.aim(this.eyes, this.ahead()).spot,
        bulb = this.game.inHand.tool === 'resonator'
      if (spot || bulb) {
        this.down = this.unseen = true
        this.tap = 0
        if (this.touch) this.fresh = 2
      } else
        this.turning = {
          x: e.clientX,
          y: e.clientY,
          yaw: this.yawTo,
          pitch: this.pitchTo,
          far: 0,
        }
    })
    on('pointermove', (e) => {
      this.at(e)
      this.over = true
      const t = this.turning
      if (t) {
        const k = this.fov / this.height
        t.far = Math.max(t.far, Math.hypot(e.clientX - t.x, e.clientY - t.y))
        this.yawTo = t.yaw - (e.clientX - t.x) * k * 1.25
        this.pitchTo = clamp(
          t.pitch + (e.clientY - t.y) * k * 1.25,
          -1.15,
          0.75,
        )
      }
    })
    const up = (e: PointerEvent) => {
      this.at(e)
      if (this.down && this.unseen) this.tap = 2
      this.down = false
      const t = this.turning
      this.turning = null
      if (t && t.far < 7) {
        if (this.back) this.game.putBack()
        else this.tap = 3
      }
      this.back = false
    }
    on('pointerup', up)
    on('pointercancel', () => {
      this.down = false
      this.turning = null
      this.back = false
    })
    on('pointerleave', () => {
      this.over = false
    })
    on('contextmenu', (e) => e.preventDefault())
    on(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) < 2) return
        e.preventDefault()
        const now = performance.now()
        if (now - this.wheeled > 140) {
          this.wheeled = now
          this.game.switch_(undefined, e.deltaY > 0 ? 1 : -1)
        }
      },
      el,
      { passive: false },
    )
    on('keydown', (e) => this.key(e), window)
    on(
      'keyup',
      (e) => {
        this.held.delete(e.code)
      },
      window,
    )
    on('blur', () => this.held.clear(), window)
  }
  /** A stick turns the head: so many radians to the right, and down. */
  turn(yaw: number, tilt: number) {
    this.yawTo += yaw
    this.pitchTo = clamp(this.pitchTo - tilt, -1.15, 0.75)
  }
  private back = false
  private wheeled = 0
  private fresh = 0
  /** Pressed, and no frame has gone by yet: on a slow machine a click can come and go between two. */
  private unseen = false
  dispose() {
    for (const off of this.undo) off()
    this.undo.length = 0
  }
  /** Back to where a shift is begun from. */
  home() {
    this.yaw = this.yawTo = 0
    this.pitch = this.pitchTo = -0.1
    for (const i of [0, 1, 2] as const) this.eyes[i] = this.eyesTo[i] = HOME[i]!
  }
  pick(bare: Bare) {
    this.bare = bare
    this.onPick?.(bare)
  }
  private at(e: PointerEvent) {
    const r = this.el.getBoundingClientRect()
    this.width = r.width || 1
    this.height = r.height || 1
    this.x = ((e.clientX - r.left) / this.width) * 2 - 1
    this.y = 1 - ((e.clientY - r.top) / this.height) * 2
  }
  private key(e: KeyboardEvent) {
    const from = e.target as HTMLElement | null
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (from && /^(INPUT|TEXTAREA|SELECT)$/.test(from.tagName)) ||
      from?.isContentEditable
    )
      return
    if (MOVES[e.code]) {
      this.held.add(e.code)
      if (e.code.startsWith('Arrow')) e.preventDefault()
      return
    }
    if (e.repeat) return
    const n = /^(?:Digit|Numpad)([1-8])$/.exec(e.code)
    if (n) {
      const k = +n[1]!
      if (this.game.holding('resonator'))
        this.game.play(k + (e.shiftKey ? 0.5 : 0))
      else if (k <= 4) this.pick(BARE[k - 1]!)
      return
    }
    if (e.code === 'KeyR') this.game.switch_()
    else if (e.code === 'KeyQ') this.game.putBack()
    else if (e.code === 'KeyH') this.game.hint()
  }
  /** Which way somebody faces. */
  get look(): Vec3 {
    return [
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      Math.cos(this.yaw) * Math.cos(this.pitch),
    ]
  }
  private ahead(): Vec3 {
    const look = this.look,
      side: Vec3 = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)],
      up: Vec3 = [
        -Math.sin(this.yaw) * Math.sin(this.pitch),
        Math.cos(this.pitch),
        -Math.cos(this.yaw) * Math.sin(this.pitch),
      ],
      t = Math.tan(this.fov / 2)
    return unit(
      add(
        look,
        add(
          scale(side, (this.x * t * this.width) / this.height),
          scale(up, this.y * t),
        ),
      ),
    )
  }
  /** Once a frame. */
  step(dt: number): Input {
    const box = this.el.getBoundingClientRect()
    this.width = box.width || 1
    this.height = box.height || 1
    // A narrow screen sees as much of the room from side to side as it can.
    this.fov = clamp(
      2 *
        Math.atan(
          Math.tan(0.62) /
            Math.max(0.55, Math.min(1.35, this.width / this.height)),
        ),
      1.0,
      1.75,
    )
    // Toward an edge, the head follows: not at once, and not for a finger, which has to be somewhere.
    const out =
      this.over && !this.touch && !this.turning
        ? Math.max(0, Math.abs(this.x) - 0.8) / 0.2
        : 0
    this.edge = out > 0 ? Math.min(1, this.edge + dt * 2.6) : 0
    if (out) this.yawTo += Math.sign(this.x) * out * this.edge * 1.9 * dt
    const rise =
      this.over && !this.touch && !this.turning
        ? Math.max(0, Math.abs(this.y) - 0.86) / 0.14
        : 0
    if (rise)
      this.pitchTo = clamp(
        this.pitchTo + Math.sign(this.y) * rise * 0.8 * dt,
        -0.95,
        0.55,
      )
    let side = 0,
      front = 0
    for (const code of this.held) {
      const m = MOVES[code]
      if (m) {
        side += m[0]
        front += m[1]
        this.yawTo += m[2] * 1.7 * dt
      }
    }
    if (side || front) {
      const s = Math.sin(this.yaw),
        c = Math.cos(this.yaw),
        k = 1.1 * dt
      this.eyesTo[0] += (c * side + s * front) * k
      this.eyesTo[2] += (c * front - s * side) * k
      const x = this.eyesTo[0],
        z = this.eyesTo[2] + 0.1,
        far = Math.hypot(x, z)
      if (far > REACH) {
        this.eyesTo[0] = (x / far) * REACH
        this.eyesTo[2] = (z / far) * REACH - 0.1
      }
    }
    const k = ease(this.turning ? 26 : 12, dt)
    this.yaw += (this.yawTo - this.yaw) * k
    this.pitch += (this.pitchTo - this.pitch) * k
    for (const i of [0, 2] as const)
      this.eyes[i] += (this.eyesTo[i] - this.eyes[i]) * ease(9, dt)
    // A finger arrives before it presses.
    const down = this.fresh > 0 ? false : this.down || this.tap > 0
    if (down) this.unseen = false
    if (this.fresh > 0) this.fresh--
    else if (this.tap > 0) this.tap--
    const pointer: PointerIn = {
      from: this.eyes,
      ahead: this.ahead(),
      down,
      bare: this.bare,
    }
    return { eyes: this.eyes, look: this.look, pointer }
  }
}
