/**
 * Bhop Ring movement: classic air-strafe physics on a flat ring. Pure and
 * fixed-step, so the same inputs always give the same run.
 */
export const TICK = 1 / 120
export const PLAYER_RADIUS = 0.45

/** How far off your path you must look to carve, and how fast it turns. */
const CARVE_FROM = 0.75
const CARVE_RATE = 2.4

export const MOVE = {
  gravity: 21,
  jumpSpeed: 9,
  groundSpeed: 12,
  groundAccel: 10,
  friction: 6,
  /** Most speed one tick of air steering can add along the wish direction. */
  airCap: 3.8,
  airStep: 2.6,
  airRecover: 0.15,
} as const

export type Body = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  grounded: boolean
}

export type MoveInput = {
  /** -1 to 1; forward is positive. */
  forward: number
  /** -1 to 1; right is positive. */
  side: number
  /** Radians; 0 looks along -z and turning left increases it. */
  yaw: number
  /** Radians turned since the last tick. */
  turn: number
  jump: boolean
  /** Easy strafe: turning in the air strafes that way by itself. */
  assist: boolean
}

export const newBody = (x: number, z: number): Body => ({
  x,
  y: 0,
  z,
  vx: 0,
  vy: 0,
  vz: 0,
  grounded: true,
})

export const speedOf = (body: Body) => Math.hypot(body.vx, body.vz)

function accelerate(
  body: Body,
  wishX: number,
  wishZ: number,
  wishSpeed: number,
  step: number,
) {
  const along = body.vx * wishX + body.vz * wishZ
  const add = Math.min(wishSpeed - along, step)
  if (add <= 0) return
  body.vx += wishX * add
  body.vz += wishZ * add
}

/**
 * Looking well away from where you are flying swings your path that way and
 * keeps your speed. The gentle turns of a strafe are too small to set it off.
 */
function carve(body: Body, yaw: number) {
  const speed = speedOf(body)
  if (speed < MOVE.groundSpeed) return
  const way = Math.atan2(-body.vx, -body.vz)
  const off = Math.atan2(Math.sin(yaw - way), Math.cos(yaw - way))
  const spare = Math.abs(off) - CARVE_FROM
  if (spare <= 0) return
  const turned = way + Math.sign(off) * Math.min(spare, CARVE_RATE * TICK)
  body.vx = -Math.sin(turned) * speed
  body.vz = -Math.cos(turned) * speed
}

/** Advances one tick. Returns true when the player left the ground. */
export function stepMovement(body: Body, input: MoveInput): boolean {
  const hopped = body.grounded && input.jump
  if (hopped) {
    body.vy = MOVE.jumpSpeed
    body.grounded = false
  }

  if (!body.grounded) carve(body, input.yaw)

  let forward = input.forward
  let side = input.side
  if (!body.grounded) {
    if (side === 0 && input.assist && Math.abs(input.turn) > 0.0004)
      side = input.turn > 0 ? -1 : 1
    // Holding forward in the air never fights the strafe.
    if (side !== 0) forward = 0
  }

  const sin = Math.sin(input.yaw)
  const cos = Math.cos(input.yaw)
  const rawX = -sin * forward + cos * side
  const rawZ = -cos * forward - sin * side
  const length = Math.hypot(rawX, rawZ)
  const wishX = length ? rawX / length : 0
  const wishZ = length ? rawZ / length : 0

  if (body.grounded) {
    const speed = speedOf(body)
    const drop = Math.max(speed, 2) * MOVE.friction * TICK
    const keep = speed > 0 ? Math.max(0, speed - drop) / speed : 0
    body.vx *= keep
    body.vz *= keep
    if (length)
      accelerate(
        body,
        wishX,
        wishZ,
        MOVE.groundSpeed,
        MOVE.groundAccel * MOVE.groundSpeed * TICK,
      )
  } else {
    // Below running speed, hopping forward builds back up to it.
    const slow = side === 0 && speedOf(body) < MOVE.groundSpeed
    if (length && slow)
      accelerate(body, wishX, wishZ, MOVE.groundSpeed, MOVE.airRecover)
    else if (length) accelerate(body, wishX, wishZ, MOVE.airCap, MOVE.airStep)
    body.vy -= MOVE.gravity * TICK
  }

  body.x += body.vx * TICK
  body.z += body.vz * TICK
  if (!body.grounded) {
    body.y += body.vy * TICK
    if (body.y <= 0) {
      body.y = 0
      body.vy = 0
      body.grounded = true
    }
  }
  return hopped
}

/** Keeps the player inside the outer wall, sliding along it. */
export function containBody(body: Body, radius: number) {
  const distance = Math.hypot(body.x, body.z)
  if (distance <= radius) return
  const nx = body.x / distance
  const nz = body.z / distance
  body.x = nx * radius
  body.z = nz * radius
  const outward = body.vx * nx + body.vz * nz
  if (outward > 0) {
    body.vx -= nx * outward
    body.vz -= nz * outward
  }
}
