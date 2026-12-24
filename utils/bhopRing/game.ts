/** Ties a run to the browser: input, the fixed-step loop, picture and sound. */
import { FINGER_JUMP, MouseFilter, limitTurn } from './look'
import { TICK, speedOf } from './movement'
import { ASSIST_COLOR } from './assists'
import { ENEMIES, type EnemyKind } from './enemies'
import { KEY_COLOR, KEY_REACH } from './keys'
import { GOAL_RADIUS, type BhopRun, type RunEvent } from './run'
import { RingSound } from './sound'
import { ringTheme } from './themes'
import { RingView } from './view'

export type GameOptions = {
  sensitivity: number
  cameraFov: number
  volume: number
  music: number
  easyStrafe: boolean
  calm: boolean
  theme: string
}

export type Hud = {
  speed: number
  seconds: number
  chain: number
  /** Metres to the nearest key, or to the middle once it is open. */
  toStop: number
  keysLeft: number
  /** False mouse jumps ignored so far. */
  blocked: number
}

export type GameHost = {
  canvas: HTMLCanvasElement
  radar: HTMLCanvasElement
  options(): GameOptions
  onHud(hud: Hud): void
  onEvent(event: RunEvent): void
  /** The mouse was let go in the middle of a round. */
  onPause(): void
}

const MOUSE_RADIANS = 0.0022
const TOUCH_RADIANS = 0.0075
const MAX_PITCH = 1.2
const HUD_SECONDS = 0.05
const TURN_KEY_SPEED = 2.6

export class RingGame {
  private readonly host: GameHost
  private readonly view: RingView
  private readonly sound = new RingSound()
  private readonly watcher: ResizeObserver
  private readonly keys = new Set<string>()
  private readonly fingers = new Map<number, { x: number; y: number }>()
  private run: BhopRun | null = null
  private readonly mouse = new MouseFilter()
  private yaw = 0
  private pitch = 0
  /** Turning the mouse or finger asked for that ticks have not used yet. */
  private pendingTurn = 0
  private paused = true
  private frameId = 0
  private last = 0
  private spare = 0
  private hudAt = 0
  private mouseJump = false

  constructor(host: GameHost) {
    this.host = host
    const options = host.options()
    this.view = new RingView(host.canvas, ringTheme(options.theme))
    this.watcher = new ResizeObserver(() => this.measure())
    this.watcher.observe(host.canvas)
    window.addEventListener('keydown', this.keyDown)
    window.addEventListener('keyup', this.keyUp)
    window.addEventListener('blur', this.letGo)
    document.addEventListener('mousemove', this.mouseMove)
    document.addEventListener('pointerlockchange', this.lockChange)
    host.canvas.addEventListener('pointerdown', this.pointerDown)
    window.addEventListener('pointermove', this.pointerMove)
    window.addEventListener('pointerup', this.pointerUp)
    window.addEventListener('pointercancel', this.pointerUp)
    this.applyOptions()
    this.measure()
    this.frameId = requestAnimationFrame(this.frame)
  }

  private measure() {
    const { clientWidth, clientHeight } = this.host.canvas
    if (!clientWidth || !clientHeight) return
    this.view.resize(clientWidth, clientHeight)
    // Resizing can move the pointer, which is not the player turning.
    this.mouse.captured(performance.now())
  }

  applyOptions() {
    const options = this.host.options()
    this.view.setFov(options.cameraFov)
    this.sound.setVolume(options.volume, options.music)
    if (this.run) this.view.setRound(this.run.arena, ringTheme(options.theme))
  }

  /** Shows a run, standing at the edge and facing the middle. */
  load(run: BhopRun) {
    this.run = run
    this.yaw = run.startYaw
    this.pitch = 0
    this.pendingTurn = 0
    this.spare = 0
    this.paused = true
    this.view.setRound(run.arena, ringTheme(this.host.options().theme))
    this.report()
  }

  /** Starts or resumes. Call it from a click, tap or key press. */
  play(useMouse: boolean) {
    this.sound.unlock()
    this.run?.begin()
    this.paused = false
    if (useMouse && document.pointerLockElement !== this.host.canvas)
      this.lock()
  }

  pause() {
    this.paused = true
    this.keys.clear()
    this.fingers.clear()
    this.mouseJump = false
    this.pendingTurn = 0
    this.report()
    if (document.pointerLockElement === this.host.canvas)
      document.exitPointerLock()
  }

  playPick() {
    this.sound.play('pick')
  }

  close() {
    cancelAnimationFrame(this.frameId)
    this.pause()
    this.watcher.disconnect()
    window.removeEventListener('keydown', this.keyDown)
    window.removeEventListener('keyup', this.keyUp)
    window.removeEventListener('blur', this.letGo)
    document.removeEventListener('mousemove', this.mouseMove)
    document.removeEventListener('pointerlockchange', this.lockChange)
    this.host.canvas.removeEventListener('pointerdown', this.pointerDown)
    window.removeEventListener('pointermove', this.pointerMove)
    window.removeEventListener('pointerup', this.pointerUp)
    window.removeEventListener('pointercancel', this.pointerUp)
    this.sound.close()
    this.view.close()
  }

  private lock() {
    // Refused right after Escape; keys and arrow turning still work then.
    const { canvas } = this.host
    const capture = (options?: { unadjustedMovement: boolean }) =>
      canvas.requestPointerLock(options) as Promise<void> | undefined
    // Raw mouse input avoids most false jumps, where Chromium offers it.
    if ('userAgentData' in navigator)
      capture({ unadjustedMovement: true })?.catch((error: unknown) => {
        if ((error as Error)?.name === 'NotSupportedError')
          capture()?.catch(() => {})
      })
    else capture()?.catch(() => {})
  }

  private get live() {
    return !this.paused && this.run?.phase === 'running'
  }

  private readonly keyDown = (event: KeyboardEvent) => {
    if (!this.live || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code === 'Escape') {
      this.pause()
      this.host.onPause()
      return
    }
    if (/^(Space|Arrow|Key[WASD])/.test(event.code)) event.preventDefault()
    this.keys.add(event.code)
  }

  private readonly keyUp = (event: KeyboardEvent) => {
    this.keys.delete(event.code)
  }

  private readonly letGo = () => {
    if (!this.live) return
    this.pause()
    this.host.onPause()
  }

  private readonly lockChange = () => {
    if (document.pointerLockElement === this.host.canvas)
      this.mouse.captured(performance.now())
    else this.letGo()
  }

  private readonly mouseMove = (event: MouseEvent) => {
    if (!this.live || document.pointerLockElement !== this.host.canvas) return
    const { movementX, movementY } = event
    const { sensitivity } = this.host.options()
    const steady = this.mouse.accepts(
      movementX * sensitivity,
      movementY * sensitivity,
      performance.now(),
    )
    if (steady) this.look(movementX, movementY, MOUSE_RADIANS)
  }

  private look(dx: number, dy: number, scale: number) {
    const amount = scale * this.host.options().sensitivity
    this.pendingTurn -= dx * amount
    this.pitch = Math.max(
      -MAX_PITCH,
      Math.min(MAX_PITCH, this.pitch - dy * amount),
    )
  }

  private readonly pointerDown = (event: PointerEvent) => {
    if (!this.live) return
    if (event.pointerType === 'mouse') {
      this.mouseJump = true
      if (document.pointerLockElement !== this.host.canvas) this.lock()
      return
    }
    event.preventDefault()
    this.fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  private readonly pointerMove = (event: PointerEvent) => {
    const finger = this.fingers.get(event.pointerId)
    if (!finger || !this.live) return
    const dx = event.clientX - finger.x
    const dy = event.clientY - finger.y
    // Only the first finger steers, so a second one can hop.
    const [steering] = this.fingers.keys()
    if (event.pointerId === steering && Math.hypot(dx, dy) < FINGER_JUMP)
      this.look(dx, dy * 0.4, TOUCH_RADIANS)
    finger.x = event.clientX
    finger.y = event.clientY
  }

  private readonly pointerUp = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') this.mouseJump = false
    this.fingers.delete(event.pointerId)
  }

  private touching = false

  /** On touch the player always runs; holding a finger down hops. */
  setTouch(touching: boolean) {
    this.touching = touching
  }

  private readonly frame = (now: number) => {
    this.frameId = requestAnimationFrame(this.frame)
    const elapsed = Math.min(0.1, (now - this.last) / 1000 || 0)
    this.last = now
    const { run } = this
    if (!run) return

    if (this.live) {
      this.spare += elapsed
      const ticks = Math.floor(this.spare / TICK)
      this.spare -= ticks * TICK
      let share = 0
      if (ticks) {
        const { now, waiting } = limitTurn(this.pendingTurn, ticks * TICK)
        share = now / ticks
        this.pendingTurn = waiting
      }
      for (let n = 0; n < ticks && run.phase === 'running'; n++)
        this.tick(run, share)
    }

    const speed = this.live ? speedOf(run.body) : 0
    this.sound.update(speed, this.live)
    this.view.render({
      body: run.body,
      yaw: this.yaw,
      pitch: this.pitch,
      world: run.world,
      speed,
      time: now / 1000,
      calm: this.host.options().calm,
    })
    this.hudAt += elapsed
    if (this.live && this.hudAt >= HUD_SECONDS) this.report()
  }

  private tick(run: BhopRun, share: number) {
    const held = (...codes: string[]) =>
      codes.some((code) => this.keys.has(code)) ? 1 : 0
    const turn =
      share + (held('ArrowLeft') - held('ArrowRight')) * TURN_KEY_SPEED * TICK
    this.yaw += turn
    const events = run.step({
      forward: this.touching
        ? 1
        : held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
      side: held('KeyD') - held('KeyA'),
      yaw: this.yaw,
      turn,
      jump: this.keys.has('Space') || this.mouseJump || this.fingers.size > 0,
      assist: this.host.options().easyStrafe,
    })
    for (const event of events) {
      this.sound.play(event)
      if (event === 'clear' || event === 'over') {
        this.pause()
        this.report()
      }
      this.host.onEvent(event)
    }
  }

  private report() {
    const { run } = this
    if (!run) return
    this.hudAt = 0
    const { x, z } = run.stop
    const reach = run.keysLeft ? KEY_REACH : GOAL_RADIUS
    this.host.onHud({
      speed: speedOf(run.body),
      seconds: run.seconds,
      chain: run.chain,
      toStop: Math.max(0, Math.hypot(run.body.x - x, run.body.z - z) - reach),
      keysLeft: run.keysLeft,
      blocked: this.mouse.blocked,
    })
    this.paintRadar(run)
  }

  /** The view ahead is up, so whatever is chasing you shows at the bottom. */
  private paintRadar(run: BhopRun) {
    const { radar } = this.host
    const paint = radar.getContext('2d')
    if (!paint) return
    const size = radar.width
    const half = size / 2
    const scale = half / 130
    const sin = Math.sin(this.yaw)
    const cos = Math.cos(this.yaw)
    const dot = (x: number, z: number, width: number, color: string) => {
      const dx = x - run.body.x
      const dz = z - run.body.z
      let right = (dx * cos - dz * sin) * scale
      let down = (dx * sin + dz * cos) * scale
      const away = Math.hypot(right, down)
      const edge = half - 6
      if (away > edge) {
        right *= edge / away
        down *= edge / away
      }
      paint.fillStyle = color
      paint.beginPath()
      paint.arc(half + right, half + down, width, 0, Math.PI * 2)
      paint.fill()
    }
    paint.clearRect(0, 0, size, size)
    paint.fillStyle = 'rgba(10, 6, 24, 0.55)'
    paint.beginPath()
    paint.arc(half, half, half, 0, Math.PI * 2)
    paint.fill()
    paint.save()
    paint.clip()
    for (const wall of run.world.walls) {
      const end = (side: number) => {
        const dx = wall.x + Math.cos(wall.angle) * wall.half * side - run.body.x
        const dz = wall.z - Math.sin(wall.angle) * wall.half * side - run.body.z
        return [
          half + (dx * cos - dz * sin) * scale,
          half + (dx * sin + dz * cos) * scale,
        ] as const
      }
      paint.strokeStyle = '#ffffff'
      paint.lineWidth = 2
      paint.beginPath()
      paint.moveTo(...end(-1))
      paint.lineTo(...end(1))
      paint.stroke()
    }
    for (const helper of run.world.helpers)
      if (helper.timer === 0) dot(helper.x, helper.z, 2, ASSIST_COLOR)
    const { goal } = ringTheme(this.host.options().theme)
    dot(0, 0, run.keysLeft ? 3 : 8, run.keysLeft ? '#8b8fa8' : goal)
    for (const hazard of run.world.hazards)
      if (hazard.kind === 'orb' || hazard.kind === 'mine')
        dot(hazard.x, hazard.z, 2, '#ffffff')
    for (const enemy of run.world.enemies)
      if (enemy.kind !== 'spinner' && enemy.kind !== 'gate')
        dot(enemy.x, enemy.z, 5, ENEMIES[enemy.kind as EnemyKind].color)
    for (const key of run.world.keys)
      if (!key.taken) dot(key.x, key.z, 7, KEY_COLOR)
    paint.fillStyle = '#ffffff'
    paint.beginPath()
    paint.moveTo(half, half - 7)
    paint.lineTo(half - 5, half + 5)
    paint.lineTo(half + 5, half + 5)
    paint.fill()
    paint.restore()
  }
}
