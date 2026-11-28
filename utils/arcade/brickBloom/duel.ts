// Pollen Duel: a symmetric competitive version of Thorn's authored wall.
// Independent of the campaign, its save and its ranked score.
import { BOSS_SPECS, THORN_Y } from './bosses'
import { BALL_R, LEFT, RIGHT, W } from './rules'
import { COLS } from './walls'
import type { InputFrame } from '../types'

export type Seat = 0 | 1
export const DUEL_Y = [296, THORN_Y] as const
export const DUEL_WIDTH = 36
export const DUEL_TICKS = 60 * 180
const CELL_W = (RIGHT - LEFT) / COLS
const CELL_H = 10
export type DuelCrate = {
  owner: Seat
  x: number
  y: number
  w: number
  h: number
  hp: number
}
type DuelBall = { x: number; y: number; vx: number; vy: number; owner: Seat }
export type PollenDuel = {
  paddles: [number, number]
  crates: DuelCrate[]
  ball: DuelBall
  remaining: [number, number]
  ticks: number
  serve: number
  result: Seat | 'draw' | null
}
type Cue = 'blip' | 'pop' | 'level' | 'warn'
const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0)
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x))

export function createDuel(): PollenDuel {
  const crates: DuelCrate[] = []
  for (const owner of [0, 1] as const) {
    for (const c of BOSS_SPECS.thorn.cells) {
      // Keep the Thorn wall's gaps and mirror its geometry across the centre.
      const y = 105 + (c.row - 2) * 15
      crates.push({
        owner,
        x: LEFT + c.col * CELL_W + 1,
        y: owner === 1 ? y : 320 - y - CELL_H,
        w: CELL_W - 2,
        h: CELL_H,
        hp: c.hp,
      })
    }
  }
  const count = BOSS_SPECS.thorn.cells.length
  return {
    paddles: [W / 2, W / 2],
    crates,
    ball: { x: W / 2, y: DUEL_Y[0] - 5, vx: 0, vy: 0, owner: 0 },
    remaining: [count, count],
    ticks: DUEL_TICKS,
    serve: 50,
    result: null,
  }
}

function finish(d: PollenDuel): boolean {
  const [a, b] = d.remaining
  if (a > 0 && b > 0 && d.ticks > 0) return false
  d.result = a === b ? 'draw' : a < b ? 0 : 1
  return true
}

function resetServe(d: PollenDuel, owner: Seat) {
  d.ball = {
    x: d.paddles[owner],
    y: DUEL_Y[owner] + (owner === 0 ? -5 : 9),
    vx: 0,
    vy: 0,
    owner,
  }
  d.serve = 50
}

/** 60 Hz, independent seat input, no randomness or campaign mutation. */
export function stepDuel(
  d: PollenDuel,
  frames: readonly [InputFrame, InputFrame],
): Cue | undefined {
  if (d.result !== null) return
  d.ticks--
  if (finish(d)) return 'level'
  for (const seat of [0, 1] as const) {
    const frame = frames[seat]
    const x = d.paddles[seat]
    const target = frame.touchPaddleX
    const delta =
      target === undefined
        ? ((frame.held.right ? 1 : 0) - (frame.held.left ? 1 : 0)) * 5
        : clamp(LEFT + clamp(target, 0, 1) * (RIGHT - LEFT) - x, -10, 10)
    d.paddles[seat] = clamp(
      x + delta,
      LEFT + DUEL_WIDTH / 2,
      RIGHT - DUEL_WIDTH / 2,
    )
  }
  const b = d.ball
  if (d.serve > 0) {
    b.x = d.paddles[b.owner]
    if (--d.serve === 0 || frames[b.owner].pressed.a) {
      d.serve = 0
      b.vx = b.owner === 0 ? 1.1 : -1.1
      b.vy = b.owner === 0 ? -3.4 : 3.4
      return 'blip'
    }
    return
  }

  let cue: Cue | undefined
  const steps = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy)))
  for (let step = 0; step < steps; step++) {
    const oldX = b.x
    const oldY = b.y
    b.x += b.vx / steps
    b.y += b.vy / steps
    if (b.x <= LEFT + BALL_R || b.x >= RIGHT - BALL_R) {
      b.x = clamp(b.x, LEFT + BALL_R, RIGHT - BALL_R)
      b.vx = b.x === LEFT + BALL_R ? Math.abs(b.vx) : -Math.abs(b.vx)
    }
    // The opposite colour can deflect the ball but cannot be scored for you.
    const crate = d.crates.find(
      (c) =>
        b.x + BALL_R > c.x &&
        b.x - BALL_R < c.x + c.w &&
        b.y + BALL_R > c.y &&
        b.y - BALL_R < c.y + c.h,
    )
    if (crate) {
      if (oldX + BALL_R <= crate.x || oldX - BALL_R >= crate.x + crate.w) {
        b.x = oldX
        b.vx = -b.vx
      } else {
        b.y = oldY
        b.vy = -b.vy
      }
      cue = 'blip'
      if (crate.owner === b.owner && --crate.hp === 0) {
        d.crates = d.crates.filter((c) => c !== crate)
        d.remaining[crate.owner]--
        cue = 'pop'
        if (finish(d)) return 'level'
      }
    }
    for (const seat of [0, 1] as const) {
      const plane = DUEL_Y[seat] + (seat === 0 ? -BALL_R : 6 + BALL_R)
      const crossing =
        seat === 0
          ? b.vy > 0 && oldY <= plane && b.y >= plane
          : b.vy < 0 && oldY >= plane && b.y <= plane
      if (
        !crossing ||
        Math.abs(b.x - d.paddles[seat]) > DUEL_WIDTH / 2 + BALL_R
      )
        continue
      const offset = clamp((b.x - d.paddles[seat]) / (DUEL_WIDTH / 2), -1, 1)
      const speed = Math.min(6.2, Math.hypot(b.vx, b.vy) + 0.06)
      b.x = clamp(b.x, LEFT + BALL_R, RIGHT - BALL_R)
      b.y = plane + (seat === 0 ? -0.1 : 0.1)
      b.vx = Math.sin(offset * 1.05) * speed
      b.vy = Math.cos(offset * 1.05) * speed * (seat === 0 ? -1 : 1)
      b.owner = seat
      cue = 'blip'
    }
    if (b.y < 26 || b.y > 314) {
      // Missing a return gives the opponent the next serve, not free crate points.
      resetServe(d, other(b.y < 26 ? 1 : 0))
      return 'warn'
    }
  }
  return cue
}
