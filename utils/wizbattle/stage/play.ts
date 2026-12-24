// WizBattle on a page of its own: an engine, a camera and a clock round the game that Holodeck plays (wizBattle.ts).
import { Color4, Engine, Scene, TargetCamera, Vector3 } from './babylon'
import { WizBattle } from './wizBattle'

export type WizWay = 'bots' | 'setup' | 'people' | 'lab'
export type WizNews = {
  /** The match among people this visitor is in, for whoever wants to send it to a friend. */
  table: string | null
  fighting: boolean
  /** The console is on the matches among people. */
  people: boolean
  line: WizBattle['link']['state']
}
export type WizPlayHost = {
  left(): void
  news(news: WizNews): void
}

const SHARPEST = 1.5
const ROUGHEST = 0.6
/** Milliseconds a frame may take for so long before the picture gets coarser. */
const SLOW = 26
const PATIENCE = 2500

export class WizPlay {
  private readonly engine: Engine
  private readonly scene: Scene
  private readonly game: WizBattle
  private readonly watch: ResizeObserver
  private inside = false
  private next: (() => void) | null = null
  private sharp = Math.min(SHARPEST, window.devicePixelRatio || 1)
  private late = 0
  private told = ''

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: WizPlayHost,
  ) {
    this.engine = new Engine(canvas, true, {
      stencil: true,
      preserveDrawingBuffer: false,
      audioEngine: false,
      doNotHandleTouchAction: true,
    })
    this.engine.setHardwareScalingLevel(1 / this.sharp)
    const scene = (this.scene = new Scene(this.engine))
    scene.detachControl()
    scene.skipPointerMovePicking = true
    scene.clearColor = new Color4(0.07, 0.04, 0.11, 1)
    const camera = new TargetCamera('eyes', Vector3.Zero(), scene)
    camera.minZ = 0.05
    camera.maxZ = 400
    scene.activeCamera = camera
    const less = matchMedia('(prefers-reduced-motion: reduce)')
    this.game = new WizBattle(scene, canvas, {
      leave: () => this.leave(),
      haptic: () => {},
      gentle: () => less.matches,
    })
    this.game.prepare()
    this.watch = new ResizeObserver(() => this.engine.resize())
    this.watch.observe(canvas)
    this.engine.runRenderLoop(this.turn)
  }

  signIn(origin: string, room: string, bearer: string) {
    this.game.link.signIn(origin, room, bearer)
  }
  signOut() {
    this.game.link.signOut()
  }

  /** In, and on to what was asked for as soon as the arena stands. */
  enter(way: WizWay) {
    this.go(() => {
      if (way === 'bots') this.game.start()
      else if (way === 'people') this.game.toHall()
      else if (way === 'lab') this.game.intoLab()
    })
  }
  join(table: string) {
    this.game.seek(table)
    this.go(() => this.game.seek(table))
  }

  private go(next: () => void) {
    this.next = next
    this.engine.stopRenderLoop(this.turn)
    this.engine.runRenderLoop(this.turn)
    this.inside = true
    this.canvas.focus({ preventScroll: true })
  }
  private leave() {
    this.inside = false
    this.next = null
    this.host.left()
  }

  private readonly turn = () => {
    const { engine, game, scene, inside } = this
    const ms = Math.min(engine.getDeltaTime(), 100)
    if (inside && game.ready && !this.next) game.desktop(ms / 1000)
    game.update(inside, scene.activeCamera, engine.getDeltaTime(), false)
    if (inside && game.ready) {
      const { next } = this
      this.next = null
      next?.()
      this.keepUp(engine.getDeltaTime())
      scene.render()
      this.tell()
    } else if (!inside && game.ready) engine.stopRenderLoop(this.turn)
  }
  /** A phone or an old computer that cannot keep up gets a coarser picture, a step at a time. */
  private keepUp(ms: number) {
    if (ms > 250) return
    this.late = Math.max(0, this.late + (ms > SLOW ? ms : -ms))
    if (this.late < PATIENCE || this.sharp <= ROUGHEST) return
    this.late = 0
    this.sharp = Math.max(ROUGHEST, this.sharp * 0.8)
    this.engine.setHardwareScalingLevel(1 / this.sharp)
  }
  private tell() {
    const { link, inPlay } = this.game
    const news = {
      table: link.table?.id ?? null,
      fighting: inPlay,
      people: this.game.amongPeople,
      line: link.state,
    }
    const told = Object.values(news).join()
    if (told === this.told) return
    this.told = told
    this.host.news(news)
  }

  dispose() {
    this.watch.disconnect()
    this.engine.stopRenderLoop()
    this.game.update(false, null, 0, false)
    this.game.dispose()
    this.scene.dispose()
    this.engine.dispose()
  }
}
