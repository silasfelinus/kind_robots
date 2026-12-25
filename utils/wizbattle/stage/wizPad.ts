// A game controller plugged into the page, as this frame's wishes. Whichever one
// was touched last counts. Button numbers are the browser's "standard" layout,
// the same for an Xbox, PlayStation or Switch controller. Pure but for whoever
// passes the controllers in.
import { stick } from './wizAim'

export type PadLike = {
  index: number
  connected: boolean
  mapping: string
  axes: readonly number[]
  buttons: readonly { pressed: boolean; value: number }[]
}
export type PadRead = {
  move: [number, number]
  look: [number, number]
  fire: boolean
  jump: boolean
  dash: boolean
  plant: boolean
  /** The same button as the weapon before: whoever has grown a tongue has it for that. */
  tongue: boolean
  /** Only on the frame they go down. */
  weapon: -1 | 0 | 1
  before: boolean
  view: boolean
  pause: boolean
  back: boolean
  yes: boolean
  no: boolean
  /** One of the three cards by its own button: left, top, right. */
  card: 0 | 1 | 2 | null
  step: [number, number]
  /** Whether anything on it was touched just now. */
  busy: boolean
}
const B = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  back: 8,
  start: 9,
  rs: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
} as const
export class WizPadReader {
  private held = new Set<number>()
  private who = -1
  private flicked = false
  read(pads: readonly (PadLike | null)[]): PadRead | null {
    const known = pads.filter(
        (p): p is PadLike => !!p && p.connected && p.mapping === 'standard',
      ),
      touched = (p: PadLike) =>
        p.buttons.some((b) => b.pressed) ||
        p.axes.some((v) => Math.abs(v) > 0.35)
    const pad =
      known.find((p) => p.index === this.who && touched(p)) ??
      known.find(touched) ??
      known.find((p) => p.index === this.who) ??
      known[0]
    if (!pad) {
      this.held.clear()
      this.who = -1
      return null
    }
    if (pad.index !== this.who) {
      this.who = pad.index
      this.held.clear()
    }
    const down = (i: number) =>
        !!pad.buttons[i] &&
        (pad.buttons[i]!.pressed || pad.buttons[i]!.value > 0.4),
      now = new Set(pad.buttons.map((_, i) => i).filter(down)),
      fresh = (i: number) => now.has(i) && !this.held.has(i)
    const move = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0),
      look = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0)
    // The left stick steps through buttons too, once for each push.
    let sx = (fresh(B.right) ? 1 : 0) - (fresh(B.left) ? 1 : 0),
      sy = (fresh(B.down) ? 1 : 0) - (fresh(B.up) ? 1 : 0)
    const push = Math.max(Math.abs(move[0]), Math.abs(move[1]))
    if (push > 0.6 && !this.flicked) {
      this.flicked = true
      if (Math.abs(move[0]) > Math.abs(move[1])) sx ||= Math.sign(move[0])
      else sy ||= Math.sign(move[1])
    } else if (push < 0.3) this.flicked = false
    const read: PadRead = {
      move: [move[0], 0 - move[1]],
      look: [look[0], 0 - look[1]],
      fire: down(B.rt),
      jump: down(B.a),
      dash: down(B.b) || down(B.lt),
      plant: down(B.x) || down(B.rb),
      tongue: down(B.lb),
      weapon: fresh(B.y) || fresh(B.right) ? 1 : fresh(B.left) ? -1 : 0,
      before: fresh(B.lb),
      view: fresh(B.rs),
      pause: fresh(B.start),
      back: fresh(B.back),
      yes: fresh(B.a),
      no: fresh(B.b),
      card: fresh(B.x) ? 0 : fresh(B.y) ? 1 : fresh(B.b) ? 2 : null,
      step: [sx, sy],
      busy: touched(pad),
    }
    this.held = now
    return read
  }
}

type Box = { id: string; x: number; y: number; w: number; h: number }
/** The button somebody comes to who goes one step that way from the one they are on. */
export function stepTo(
  boxes: readonly Box[],
  from: string | null,
  [dx, dy]: readonly [number, number],
): string | null {
  const at = boxes.find((b) => b.id === from)
  if (!at) return boxes[0]?.id ?? null
  const x = at.x + at.w / 2,
    y = at.y + at.h / 2
  let best = at.id,
    least = Infinity
  for (const b of boxes) {
    if (b === at) continue
    const ox = b.x + b.w / 2 - x,
      oy = b.y + b.h / 2 - y,
      along = ox * dx + oy * dy
    if (along <= 4) continue
    // Straight ahead first. From one row to the next it is the row that counts, then what is nearest in it.
    const across = Math.abs(dx ? oy : ox),
      cost = dx ? along + across * 6 : along * 6 + across
    if (cost < least) {
      least = cost
      best = b.id
    }
  }
  return best
}
