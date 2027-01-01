// Draws one laboratory: the room, the alcove in view, the cauldron, and
// whatever is in the air. The page owns the buttons, the words and the rules;
// it says where things are, and this makes them glow.
import { type Look, lookOf, MOTIONS } from '../alchemyLab/looks'
import { type Figure, type Spell, spellStrength } from '../alchemyLab/secrets'
import {
  GLOBE_FRAGMENT,
  GLOBE_VERTEX,
  LIGHT_FRAGMENT,
  POT_FRAGMENT,
  QUAD_VERTEX,
  ROOM_FRAGMENT,
  SPRITE_FRAGMENT,
  SPRITE_VERTEX,
} from './shaders'

export interface Spot {
  x: number
  y: number
  /** Radius of the glass. */
  r: number
}

export interface ShelfGlobe extends Spot {
  id: string
  found: boolean
}

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

export interface RoomPlan {
  shelf: Box | null
  /** Top of each shelf board. */
  rows: number[]
  board: number
  window: Box | null
  floor: number
  /** Middle of the mouth, and half its width. */
  pot: Spot | null
  candles: { x: number; y: number; size: number; floating: boolean }[]
  tint: string
  seed: number
}

type Rgb = [number, number, number]

interface Mover extends Spot {
  id: string
  look: Look
  lean: number
  turn: number
  tilt: [number, number]
  stir: number
  alpha: number
  glow: number
  floats: boolean
  hidden: boolean
}

interface Tween {
  key: string
  from: Spot
  to: Spot
  arc: number
  start: number
  length: number
  ease: (t: number) => number
  done: (finished: boolean) => void
}

type SpriteKind = 'spark' | 'smoke' | 'shard' | 'ring' | 'candle'
const SPRITE_KINDS: SpriteKind[] = ['spark', 'smoke', 'shard', 'ring', 'candle']

interface Sprite {
  kind: SpriteKind
  x: number
  y: number
  vx: number
  vy: number
  size: number
  grow: number
  spin: number
  lean: number
  age: number
  life: number
  color: Rgb
  weight: number
  seed: number
}

const PAINTING_SIZE = 256
const PAINTING_PLACES = 48
const MAX_SPRITES = 420
const MAX_GLOBES = 64
const GLOBE_FLOATS = 20
const SPRITE_FLOATS = 10

export const smooth = (t: number) => t * t * (3 - 2 * t)
const settle = (t: number) => 1 - Math.pow(1 - t, 3)

const colors = new Map<string, Rgb>()
export function rgb(hex: string): Rgb {
  let color = colors.get(hex)
  if (!color) {
    const value = Number.parseInt(hex.slice(1), 16)
    color = [
      ((value >> 16) & 255) / 255,
      ((value >> 8) & 255) / 255,
      (value & 255) / 255,
    ]
    colors.set(hex, color)
  }
  return color
}

/** A number between 0 and 1 that belongs to one globe for good. */
function seedOf(id: string): number {
  let sum = 7
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 9973
  return sum / 9973
}

export class LabStage {
  /** Less movement: nothing floats, sways or sprays. */
  calm = false
  /** 0 to 1, how much of the collection is on the shelves. */
  life = 0
  failed = false

  private gl: WebGL2RenderingContext
  private programs: Record<
    'room' | 'light' | 'globe' | 'pot' | 'sprite',
    WebGLProgram
  >
  private uniforms = new Map<
    WebGLProgram,
    Map<string, WebGLUniformLocation | null>
  >()
  private corner: WebGLBuffer
  private globeData = new Float32Array(MAX_GLOBES * GLOBE_FLOATS)
  private spriteData = new Float32Array(MAX_SPRITES * SPRITE_FLOATS)
  private globeBuffer: WebGLBuffer
  private spriteBuffer: WebGLBuffer
  private quadArray: WebGLVertexArrayObject
  private globeArray: WebGLVertexArrayObject
  private spriteArray: WebGLVertexArrayObject
  private roomTexture: WebGLTexture
  private roomFrame: WebGLFramebuffer
  private paintings: WebGLTexture
  private paintingPlace = new Map<string, number>()
  private paintingOrder: string[] = []
  private paintingFor: (id: string) => string | null

  private width = 0
  private height = 0
  private scale = 1
  private plan: RoomPlan | null = null
  private roomStale = true
  private shelf: ShelfGlobe[] = []
  private movers = new Map<string, Mover>()
  private tweens: Tween[] = []
  private sprites: Sprite[] = []
  private brew: { a: Rgb; b: Rgb; toA: Rgb; toB: Rgb; boil: number; to: number }
  private flash = 0
  private flashColor: Rgb = [1, 0.8, 0.5]
  private frame = 0
  private last = 0
  private clock = 0
  private running = false
  private highlighted = new Map<string, number>()
  private dimmed: ReadonlySet<string> = new Set()
  private sky: Sprite[] = []
  private spells = new Map<Spell, number>()
  /** Thirty out of thirty: the alcove in view has its lights on. */
  full = false

  constructor(
    private canvas: HTMLCanvasElement,
    paintingFor: (id: string) => string | null = () => null,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'low-power',
    })
    if (!gl) throw new Error('This browser cannot draw the laboratory.')
    this.gl = gl
    this.paintingFor = paintingFor
    const calmA: Rgb = [0.35, 0.85, 0.45]
    const calmB: Rgb = [0.08, 0.3, 0.2]
    this.brew = { a: calmA, b: calmB, toA: calmA, toB: calmB, boil: 0, to: 0.1 }
    this.programs = {
      room: this.program(QUAD_VERTEX, ROOM_FRAGMENT),
      light: this.program(QUAD_VERTEX, LIGHT_FRAGMENT),
      globe: this.program(GLOBE_VERTEX, GLOBE_FRAGMENT),
      pot: this.program(QUAD_VERTEX, POT_FRAGMENT),
      sprite: this.program(SPRITE_VERTEX, SPRITE_FRAGMENT),
    }
    this.corner = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
      gl.STATIC_DRAW,
    )
    this.globeBuffer = gl.createBuffer()!
    this.spriteBuffer = gl.createBuffer()!
    this.quadArray = this.layout(null, [])
    this.globeArray = this.layout(this.globeBuffer, [
      ['aPlace', 4],
      ['aBright', 4],
      ['aDeep', 4],
      ['aMove', 4],
      ['aState', 4],
    ])
    this.spriteArray = this.layout(this.spriteBuffer, [
      ['aPlace', 4],
      ['aTone', 4],
      ['aKind', 2],
    ])
    this.roomTexture = gl.createTexture()!
    this.roomFrame = gl.createFramebuffer()!
    this.paintings = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.paintings)
    gl.texStorage3D(
      gl.TEXTURE_2D_ARRAY,
      1,
      gl.RGBA8,
      PAINTING_SIZE,
      PAINTING_SIZE,
      PAINTING_PLACES,
    )
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    canvas.addEventListener('webglcontextlost', this.lost)
  }

  private lost = (event: Event) => {
    event.preventDefault()
    this.failed = true
    this.stop()
  }

  private program(vertex: string, fragment: string): WebGLProgram {
    const { gl } = this
    const made = gl.createProgram()!
    const shaders = (
      [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const
    ).map(([type, source]) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(made, shader)
      return shader
    })
    for (const [index, name] of [
      'aCorner',
      'aPlace',
      'aBright',
      'aDeep',
      'aMove',
      'aState',
    ].entries())
      gl.bindAttribLocation(made, index, name)
    if (vertex === SPRITE_VERTEX) {
      gl.bindAttribLocation(made, 2, 'aTone')
      gl.bindAttribLocation(made, 3, 'aKind')
    }
    gl.linkProgram(made)
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
      const why = shaders
        .map((shader) => gl.getShaderInfoLog(shader))
        .join('\n')
      throw new Error(`${why}\n${gl.getProgramInfoLog(made) ?? ''}`)
    }
    for (const shader of shaders) gl.deleteShader(shader)
    this.uniforms.set(made, new Map())
    return made
  }

  private at(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    const known = this.uniforms.get(program)!
    if (!known.has(name))
      known.set(name, this.gl.getUniformLocation(program, name))
    return known.get(name)!
  }

  private layout(
    buffer: WebGLBuffer | null,
    fields: [string, number][],
  ): WebGLVertexArrayObject {
    const { gl } = this
    const array = gl.createVertexArray()!
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    if (buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      const stride = fields.reduce((sum, [, size]) => sum + size, 0) * 4
      let offset = 0
      for (const [index, [, size]] of fields.entries()) {
        gl.enableVertexAttribArray(index + 1)
        gl.vertexAttribPointer(index + 1, size, gl.FLOAT, false, stride, offset)
        gl.vertexAttribDivisor(index + 1, 1)
        offset += size * 4
      }
    }
    gl.bindVertexArray(null)
    return array
  }

  resize(width: number, height: number) {
    const scale = Math.min(globalThis.devicePixelRatio || 1, 2)
    if (width === this.width && height === this.height && scale === this.scale)
      return
    this.width = width
    this.height = height
    this.scale = scale
    this.canvas.width = Math.max(1, Math.round(width * scale))
    this.canvas.height = Math.max(1, Math.round(height * scale))
    this.roomStale = true
  }

  furnish(plan: RoomPlan) {
    this.plan = plan
    this.roomStale = true
  }

  setShelf(globes: ShelfGlobe[]) {
    this.shelf = globes
  }

  /** Shelf globes that would add nothing right now. */
  dim(ids: ReadonlySet<string>) {
    this.dimmed = ids
  }

  highlight(id: string, strength: number) {
    if (strength > 0) this.highlighted.set(id, strength)
    else this.highlighted.delete(id)
  }

  /** Draws the figures that have been found over the cauldron. */
  setSky(figures: readonly { figure: Figure; spot: Spot }[]) {
    const gold: Rgb = [1, 0.86, 0.55]
    const blue: Rgb = [0.36, 0.44, 0.7]
    const dot = (x: number, y: number, size: number, color: Rgb): Sprite => ({
      kind: 'spark',
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      grow: 0,
      spin: 0,
      lean: 0,
      age: 0,
      life: 1,
      color,
      weight: 0,
      seed: Math.abs(Math.sin(x * 12.9 + y * 78.2)),
    })
    this.sky = figures.flatMap(({ figure, spot }) => {
      const at = figure.stars.map(
        ([x, y]) => [spot.x + x * spot.r, spot.y - y * spot.r] as const,
      )
      const big = Math.max(3.5, spot.r * 0.2)
      return [
        ...figure.lines.flatMap(([from, to]) => {
          const [ax, ay] = at[from]!
          const [bx, by] = at[to]!
          const count = Math.max(
            2,
            Math.round(Math.hypot(bx - ax, by - ay) / 5),
          )
          return Array.from({ length: count - 1 }, (_, n) => {
            const t = (n + 1) / count
            return dot(ax + (bx - ax) * t, ay + (by - ay) * t, big * 0.5, blue)
          })
        }),
        ...at.map(([x, y]) => dot(x, y, big, gold)),
      ]
    })
  }

  /** Something the whole room feels for a while. */
  cast(spell: Spell) {
    this.spells.set(spell, this.clock)
  }

  private under(spell: Spell): number {
    const since = this.spells.get(spell)
    return since === undefined ? 0 : spellStrength(spell, this.clock - since)
  }

  /** A shelf that has just been filled. */
  celebrate(hex: string) {
    this.pulse(hex, 1)
    for (const globe of this.shelf) {
      this.add('ring', globe, rgb(lookOf(globe.id).bright), {
        size: globe.r * 0.8,
        grow: globe.r * 1.6,
        life: 0.9,
      })
      this.spray(globe, '#ffdf8a', 5, globe.r * 3)
    }
  }

  start() {
    if (this.running || this.failed) return
    this.running = true
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.step)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.frame)
    for (const tween of this.tweens.splice(0)) this.land(tween, true)
  }

  destroy() {
    this.stop()
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }

  // ---- Globes in the air -------------------------------------------------

  /** Puts a globe in the air under a name, or moves the one already there. */
  hold(key: string, id: string, spot: Spot, found = true) {
    this.cancel(key)
    this.movers.set(key, {
      ...spot,
      id,
      look: lookOf(id),
      lean: 0,
      turn: 0,
      tilt: [0, 0],
      stir: 0,
      alpha: found ? 1 : -1,
      glow: found ? 0.4 : 0,
      floats: false,
      hidden: false,
    })
  }

  holds(key: string): boolean {
    return this.movers.has(key)
  }

  spotOf(key: string): Spot | null {
    const mover = this.movers.get(key)
    return mover ? { x: mover.x, y: mover.y, r: mover.r } : null
  }

  /** Carries on under another name, from wherever it is. */
  rename(key: string, next: string) {
    const mover = this.movers.get(key)
    if (!mover) return
    this.drop(key)
    this.drop(next)
    this.movers.set(next, mover)
  }

  drop(key: string) {
    this.cancel(key)
    this.movers.delete(key)
  }

  /** Lets a globe hang in place, bobbing a little. */
  float(key: string) {
    const mover = this.movers.get(key)
    if (mover) mover.floats = true
  }

  glow(key: string, strength: number) {
    const mover = this.movers.get(key)
    if (mover) mover.glow = strength
  }

  /** Follows a finger, sloshing with how fast it goes. */
  drag(key: string, x: number, y: number) {
    const mover = this.movers.get(key)
    if (!mover) return
    this.cancel(key)
    const dx = x - mover.x
    const dy = y - mover.y
    mover.x = x
    mover.y = y
    this.shake(key, dx, dy)
  }

  shake(key: string, dx: number, dy: number) {
    const mover = this.movers.get(key)
    if (!mover || this.calm) return
    const limit = (value: number) => Math.max(-1, Math.min(1, value))
    mover.tilt[0] = limit(mover.tilt[0] - dx / 26)
    mover.tilt[1] = limit(mover.tilt[1] + dy / 26)
    mover.lean = Math.max(-0.6, Math.min(0.6, mover.lean + dx / 260))
    mover.stir = Math.min(1, mover.stir + Math.hypot(dx, dy) / 170)
  }

  spin(key: string, angle: number) {
    const mover = this.movers.get(key)
    if (mover) mover.turn += angle
  }

  /** Resolves true when it lands, false if something else took over. */
  send(
    key: string,
    to: Spot,
    { ms = 480, arc = 0, fast = false } = {},
  ): Promise<boolean> {
    const mover = this.movers.get(key)
    if (!mover) return Promise.resolve(false)
    this.cancel(key)
    mover.floats = false
    if (!this.running) {
      Object.assign(mover, to)
      return Promise.resolve(true)
    }
    return new Promise((done) => {
      this.tweens.push({
        key,
        from: { x: mover.x, y: mover.y, r: mover.r },
        to,
        arc: this.calm ? 0 : arc,
        start: this.clock,
        length: (this.calm ? Math.min(ms, 160) : ms) / 1000,
        ease: fast ? (t) => t * t : settle,
        done,
      })
    })
  }

  private cancel(key: string) {
    const index = this.tweens.findIndex((tween) => tween.key === key)
    if (index >= 0) this.tweens.splice(index, 1)[0]!.done(false)
  }

  private land(tween: Tween, finished: boolean) {
    const mover = this.movers.get(tween.key)
    if (mover && finished) Object.assign(mover, tween.to)
    tween.done(finished)
  }

  /** Breaks the globe under this name into light and splinters. */
  shatter(key: string, push: [number, number] = [0, 0]) {
    const mover = this.movers.get(key)
    if (!mover) return
    this.splinter(mover, mover.look, push)
    this.drop(key)
  }

  splinter(spot: Spot, look: Look, push: [number, number] = [0, 0]) {
    const bright = rgb(look.bright)
    const deep = rgb(look.deep)
    this.pulse(look.bright, 0.7)
    this.add('ring', spot, bright, {
      size: spot.r * 0.7,
      grow: spot.r * 5,
      life: 0.45,
    })
    if (this.calm) return
    for (let n = 0; n < 24; n++) {
      const angle = Math.random() * Math.PI * 2
      const speed = spot.r * (2 + Math.random() * 7)
      this.add('shard', spot, bright, {
        vx: Math.cos(angle) * speed + push[0] * 0.35,
        vy: Math.sin(angle) * speed - spot.r * 3 + push[1] * 0.35,
        size: spot.r * (0.12 + Math.random() * 0.24),
        spin: (Math.random() - 0.5) * 16,
        weight: 900,
        life: 0.7 + Math.random() * 0.5,
      })
    }
    this.spray(spot, look.bright, 22, spot.r * 6)
    for (let n = 0; n < 7; n++)
      this.add('smoke', spot, deep, {
        vx: (Math.random() - 0.5) * spot.r * 3,
        vy: -Math.random() * spot.r * 2,
        size: spot.r * 0.7,
        grow: spot.r * 1.6,
        life: 0.9 + Math.random() * 0.6,
      })
  }

  spray(
    spot: { x: number; y: number },
    hex: string,
    count: number,
    speed: number,
  ) {
    if (this.calm) return
    for (let n = 0; n < count; n++) {
      const angle = Math.random() * Math.PI * 2
      const pace = speed * (0.25 + Math.random())
      this.add('spark', spot, rgb(hex), {
        vx: Math.cos(angle) * pace,
        vy: Math.sin(angle) * pace - speed * 0.3,
        size: 3 + Math.random() * 7,
        weight: 130,
        life: 0.5 + Math.random() * 0.9,
      })
    }
  }

  private add(
    kind: SpriteKind,
    { x, y }: { x: number; y: number },
    color: Rgb,
    extra: Partial<Sprite>,
  ) {
    if (this.sprites.length >= MAX_SPRITES - 40) this.sprites.shift()
    this.sprites.push({
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      size: 6,
      grow: 0,
      spin: 0,
      lean: Math.random() * 6.28,
      age: 0,
      life: 1,
      color,
      weight: 0,
      seed: Math.random(),
      ...extra,
    })
  }

  // ---- The cauldron ------------------------------------------------------

  /** Turns the liquid toward one or two elements. */
  tint(first: string, second = first) {
    this.brew.toA = rgb(lookOf(first).bright)
    this.brew.toB = rgb(
      first === second ? lookOf(first).deep : lookOf(second).bright,
    )
  }

  /** 0 is a sleepy simmer, 1 is a rolling boil. */
  boil(level: number) {
    this.brew.to = level
  }

  pulse(hex: string, strength: number) {
    this.flashColor = rgb(hex)
    this.flash = Math.max(this.flash, strength)
  }

  splash(hex: string, amount = 1) {
    const pot = this.plan?.pot
    if (!pot) return
    this.pulse(hex, 0.5 * amount)
    if (this.calm) return
    for (let n = 0; n < 18 * amount; n++)
      this.add(
        'spark',
        { x: pot.x + (Math.random() - 0.5) * pot.r * 1.1, y: pot.y },
        rgb(hex),
        {
          vx: (Math.random() - 0.5) * pot.r * 2.4,
          vy: -pot.r * (1.2 + Math.random() * 2.4) * amount,
          size: 4 + Math.random() * 8,
          weight: 520,
          life: 0.6 + Math.random() * 0.5,
        },
      )
  }

  /** A sorry little cloud. */
  puff(hex: string) {
    const pot = this.plan?.pot
    if (!pot) return
    for (let n = 0; n < (this.calm ? 2 : 12); n++)
      this.add(
        'smoke',
        { x: pot.x + (Math.random() - 0.5) * pot.r, y: pot.y },
        rgb(hex),
        {
          vx: (Math.random() - 0.5) * 24,
          vy: this.calm ? 0 : -40 - Math.random() * 60,
          size: pot.r * 0.22,
          grow: pot.r * 0.35,
          life: 1 + Math.random() * 0.7,
        },
      )
  }

  // ---- Paintings ---------------------------------------------------------

  private painting(id: string): number {
    const known = this.paintingPlace.get(id)
    if (known !== undefined) return known
    const source = this.paintingFor(id)
    this.paintingPlace.set(id, -1)
    if (source) void this.load(id, source)
    return -1
  }

  private async load(id: string, source: string) {
    try {
      const response = await fetch(source)
      if (!response.ok) return
      const picture = await createImageBitmap(await response.blob(), {
        resizeWidth: PAINTING_SIZE,
        resizeHeight: PAINTING_SIZE,
        resizeQuality: 'high',
      })
      if (this.failed) return
      const place =
        this.paintingOrder.length < PAINTING_PLACES
          ? this.paintingOrder.length
          : this.retire()
      const { gl } = this
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.paintings)
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        place,
        PAINTING_SIZE,
        PAINTING_SIZE,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        picture,
      )
      picture.close()
      this.paintingOrder.push(id)
      this.paintingPlace.set(id, place)
    } catch {
      // The globe keeps its own light.
    }
  }

  private retire(): number {
    const shown = new Set([
      ...this.shelf.map(({ id }) => id),
      ...[...this.movers.values()].map(({ id }) => id),
    ])
    const index = Math.max(
      0,
      this.paintingOrder.findIndex((id) => !shown.has(id)),
    )
    const [old] = this.paintingOrder.splice(index, 1)
    const place = this.paintingPlace.get(old!) ?? 0
    this.paintingPlace.delete(old!)
    return place
  }

  // ---- Every frame -------------------------------------------------------

  private step = (now: number) => {
    if (!this.running) return
    const passed = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    this.clock += passed
    this.advance(passed)
    this.draw()
    this.frame = requestAnimationFrame(this.step)
  }

  private advance(passed: number) {
    for (const tween of [...this.tweens]) {
      const mover = this.movers.get(tween.key)
      const t = Math.min(1, (this.clock - tween.start) / tween.length)
      if (mover) {
        const k = tween.ease(t)
        const x = tween.from.x + (tween.to.x - tween.from.x) * k
        const y =
          tween.from.y +
          (tween.to.y - tween.from.y) * k -
          Math.sin(k * Math.PI) * tween.arc
        this.shake(tween.key, (x - mover.x) * 0.5, (y - mover.y) * 0.5)
        mover.x = x
        mover.y = y
        mover.r = tween.from.r + (tween.to.r - tween.from.r) * k
      }
      if (t >= 1 || !mover) {
        const index = this.tweens.indexOf(tween)
        if (index >= 0) this.tweens.splice(index, 1)
        this.land(tween, true)
      }
    }
    const fade = Math.exp(-passed * 3.2)
    for (const mover of this.movers.values()) {
      mover.tilt[0] *= fade
      mover.tilt[1] *= fade
      mover.lean *= fade
      mover.stir *= Math.exp(-passed * 0.7)
    }
    for (const sprite of this.sprites) {
      sprite.age += passed
      sprite.vy += sprite.weight * passed
      sprite.x += sprite.vx * passed
      sprite.y += sprite.vy * passed
      sprite.size += sprite.grow * passed
      sprite.lean += sprite.spin * passed
    }
    this.sprites = this.sprites.filter(({ age, life }) => age < life)
    const { brew } = this
    const toward = 1 - Math.exp(-passed * 4)
    brew.boil += (brew.to - brew.boil) * toward
    const mixed = (from: Rgb, to: Rgb): Rgb => [
      from[0] + (to[0] - from[0]) * toward,
      from[1] + (to[1] - from[1]) * toward,
      from[2] + (to[2] - from[2]) * toward,
    ]
    brew.a = mixed(brew.a, brew.toA)
    brew.b = mixed(brew.b, brew.toB)
    this.flash *= Math.exp(-passed * 3.4)
    const snow = this.under('snow')
    if (!this.calm && Math.random() < passed * 34 * snow)
      this.add(
        'spark',
        { x: Math.random() * this.width, y: -6 },
        [0.85, 0.92, 1],
        {
          vx: (Math.random() - 0.5) * 26,
          vy: 46 + Math.random() * 46,
          size: 4 + Math.random() * 6,
          life: 5 + Math.random() * 5,
        },
      )
    // The fuller the shelves, the more there is in the air.
    if (!this.calm && Math.random() < passed * (0.8 + this.life * 7))
      this.add(
        'spark',
        {
          x: Math.random() * this.width,
          y: this.height * (0.2 + Math.random() * 0.8),
        },
        Math.random() < this.life ? [0.6, 0.8, 1] : [0.9, 0.62, 0.3],
        {
          vx: (Math.random() - 0.5) * 16,
          vy: -6 - Math.random() * 12,
          size: 2 + Math.random() * 3,
          life: 3 + Math.random() * 4,
        },
      )
    const pot = this.plan?.pot
    if (pot && !this.calm && Math.random() < passed * (3 + brew.boil * 26))
      this.add(
        'smoke',
        { x: pot.x + (Math.random() - 0.5) * pot.r * 1.2, y: pot.y - 2 },
        [brew.a[0] * 0.5, brew.a[1] * 0.5, brew.a[2] * 0.5],
        {
          vx: (Math.random() - 0.5) * 10,
          vy: -18 - Math.random() * 26,
          size: pot.r * 0.16,
          grow: pot.r * 0.2,
          life: 1.6 + Math.random(),
        },
      )
  }

  private draw() {
    const { gl, plan } = this
    if (!plan || !this.width || !this.height) return
    if (this.roomStale) this.paintRoom(plan)
    const time = this.calm ? 12 : this.clock
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.disable(gl.BLEND)
    this.lightRoom(plan, time)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (this.sky.length) this.drawSky(time)
    this.drawSprites(this.candleSprites(plan, time), time)
    this.drawGlobes(this.shelfGlobes(), time)
    if (plan.pot) this.drawPot(plan.pot, 0, time)
    const sinking = [...this.movers].filter(([key]) => key.startsWith('sink'))
    this.drawGlobes(this.airGlobes(sinking.map(([, mover]) => mover)), time)
    if (plan.pot) this.drawPot(plan.pot, 1, time)
    const flying = [...this.movers].filter(([key]) => !key.startsWith('sink'))
    this.drawSprites(
      this.sprites.filter(({ kind }) => kind === 'smoke'),
      time,
    )
    this.drawGlobes(this.airGlobes(flying.map(([, mover]) => mover)), time)
    this.drawSprites(
      this.sprites.filter(({ kind }) => kind !== 'smoke'),
      time,
    )
  }

  private drawSky(time: number) {
    const lit = this.sky.map((star) => {
      const wink =
        0.72 + 0.28 * Math.sin(time * (0.7 + star.seed) + star.seed * 40)
      return {
        ...star,
        color: star.color.map((part) => part * wink) as Rgb,
      }
    })
    for (let n = 0; n < lit.length; n += MAX_SPRITES)
      this.drawSprites(lit.slice(n, n + MAX_SPRITES), time)
  }

  private quad(program: WebGLProgram, box: Box) {
    const { gl } = this
    gl.uniform2f(this.at(program, 'uSize'), this.width, this.height)
    gl.uniform4f(
      this.at(program, 'uRect'),
      box.left,
      box.top,
      box.right,
      box.bottom,
    )
    gl.bindVertexArray(this.quadArray)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private setBox(program: WebGLProgram, name: string, box: Box | null) {
    this.gl.uniform4f(
      this.at(program, name),
      box?.left ?? 0,
      box?.top ?? 0,
      box?.right ?? 0,
      box?.bottom ?? 0,
    )
  }

  private paintRoom(plan: RoomPlan) {
    const { gl } = this
    const program = this.programs.room
    const scale = Math.min(this.scale, 1.5)
    const width = Math.max(1, Math.round(this.width * scale))
    const height = Math.max(1, Math.round(this.height * scale))
    gl.bindTexture(gl.TEXTURE_2D, this.roomTexture)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.roomFrame)
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.roomTexture,
      0,
    )
    gl.viewport(0, 0, width, height)
    gl.disable(gl.BLEND)
    gl.useProgram(program)
    this.setBox(program, 'uShelf', plan.shelf)
    this.setBox(program, 'uWindow', plan.window)
    const rows = new Float32Array(6).fill(-1000)
    rows.set(plan.rows.slice(0, 6))
    gl.uniform1fv(this.at(program, 'uRows'), rows)
    gl.uniform1f(this.at(program, 'uEdge'), plan.board)
    gl.uniform1f(this.at(program, 'uFloor'), plan.floor)
    gl.uniform3fv(this.at(program, 'uTint'), rgb(plan.tint))
    gl.uniform1f(this.at(program, 'uSeed'), plan.seed)
    this.quad(program, {
      left: 0,
      top: 0,
      right: this.width,
      bottom: this.height,
    })
    this.roomStale = false
  }

  private lightRoom(plan: RoomPlan, time: number) {
    const { gl } = this
    const program = this.programs.light
    const places = new Float32Array(32)
    const tones = new Float32Array(24)
    const put = (index: number, at: Spot, power: number, tone: Rgb) => {
      places.set([at.x, at.y, at.r, power], index * 4)
      tones.set(tone, index * 3)
    }
    const reach = Math.min(this.width, this.height)
    for (const [index, candle] of plan.candles.slice(0, 6).entries()) {
      const flicker =
        0.9 +
        0.1 * Math.sin(time * 9 + index * 7) * Math.sin(time * 5.3 + index * 3)
      put(
        index,
        { x: candle.x, y: candle.y - candle.size * 0.4, r: reach * 0.2 },
        1.55 * flicker,
        [1, 0.62, 0.32],
      )
    }
    if (plan.pot)
      put(
        6,
        {
          x: plan.pot.x,
          y: plan.pot.y - plan.pot.r * 0.3,
          r: plan.pot.r * 1.5,
        },
        0.75 + this.brew.boil * 1.5,
        this.brew.a,
      )
    put(
      7,
      plan.pot
        ? { x: plan.pot.x, y: plan.pot.y - plan.pot.r, r: reach * 0.7 }
        : { x: this.width / 2, y: this.height / 2, r: reach },
      this.flash * (this.calm ? 0.5 : 1.8),
      this.flashColor,
    )
    gl.useProgram(program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.roomTexture)
    gl.uniform1i(this.at(program, 'uRoom'), 0)
    gl.uniform4fv(this.at(program, 'uLights'), places)
    gl.uniform3fv(this.at(program, 'uLightColors'), tones)
    gl.uniform1f(this.at(program, 'uLife'), this.life)
    gl.uniform1f(this.at(program, 'uTime'), time)
    gl.uniform1f(this.at(program, 'uGold'), this.under('gold'))
    gl.uniform1f(this.at(program, 'uSnow'), this.under('snow'))
    gl.uniform1f(this.at(program, 'uDisco'), this.under('disco'))
    gl.uniform1f(this.at(program, 'uFull'), this.full ? 1 : 0)
    this.setBox(program, 'uShelf', plan.shelf)
    this.setBox(program, 'uWindow', plan.window)
    this.quad(program, {
      left: 0,
      top: 0,
      right: this.width,
      bottom: this.height,
    })
  }

  private shelfGlobes(): Mover[] {
    const away = new Set(
      [...this.movers]
        .filter(([key]) => key.startsWith('shelf:'))
        .map(([key]) => key.slice(6)),
    )
    return this.shelf
      .filter(({ id }) => !away.has(id))
      .map((globe) => ({
        ...globe,
        look: lookOf(globe.id),
        lean: 0,
        turn: 0,
        tilt: [0, 0],
        stir: 0,
        alpha: globe.found ? (this.dimmed.has(globe.id) ? 0.3 : 1) : -1,
        glow: this.highlighted.get(globe.id) ?? this.garland(globe),
        floats: false,
        hidden: false,
      }))
  }

  /** A finished shelf has a slow light going round it. */
  private garland({ x, y }: Spot): number {
    if (!this.full) return 0
    if (this.calm) return 0.45
    const along = (x + y * 0.8) / Math.max(160, this.width * 0.3)
    return 0.3 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(along - this.clock), 4)
  }

  private airGlobes(movers: Mover[]): Mover[] {
    if (this.calm) return movers
    return movers.map((mover) =>
      mover.floats
        ? { ...mover, y: mover.y + Math.sin(this.clock * 2 + mover.x) * 4 }
        : mover,
    )
  }

  private drawGlobes(globes: Mover[], time: number) {
    const shown = globes.filter(({ hidden }) => !hidden).slice(0, MAX_GLOBES)
    if (!shown.length) return
    const { gl, globeData } = this
    for (const [index, globe] of shown.entries()) {
      const found = globe.alpha > 0 ? 1 : 0
      globeData.set(
        [
          globe.x,
          globe.y,
          globe.r,
          globe.lean,
          ...rgb(globe.look.bright),
          MOTIONS.indexOf(globe.look.motion),
          ...rgb(globe.look.deep),
          seedOf(globe.id),
          globe.tilt[0],
          globe.tilt[1],
          globe.turn,
          globe.stir,
          found,
          Math.abs(globe.alpha),
          globe.glow,
          found ? this.painting(globe.id) : -1,
        ],
        index * GLOBE_FLOATS,
      )
    }
    const program = this.programs.globe
    gl.useProgram(program)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.paintings)
    gl.uniform1i(this.at(program, 'uPaintings'), 1)
    gl.uniform2f(this.at(program, 'uSize'), this.width, this.height)
    gl.uniform1f(this.at(program, 'uTime'), time)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.globeBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      globeData.subarray(0, shown.length * GLOBE_FLOATS),
      gl.DYNAMIC_DRAW,
    )
    gl.bindVertexArray(this.globeArray)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shown.length)
  }

  private drawPot(pot: Spot, part: number, time: number) {
    const { gl, brew } = this
    const program = this.programs.pot
    gl.useProgram(program)
    gl.uniform3f(this.at(program, 'uPot'), pot.x, pot.y, pot.r)
    gl.uniform1i(this.at(program, 'uPart'), part)
    gl.uniform1f(this.at(program, 'uTime'), time)
    gl.uniform3fv(this.at(program, 'uBrewA'), brew.a)
    gl.uniform3fv(this.at(program, 'uBrewB'), brew.b)
    gl.uniform1f(this.at(program, 'uBoil'), brew.boil)
    gl.uniform1f(this.at(program, 'uGold'), this.under('gold'))
    this.quad(program, {
      left: pot.x - pot.r * 1.25,
      top: pot.y - pot.r * 0.35,
      right: pot.x + pot.r * 1.25,
      bottom: pot.y + pot.r * 1.65,
    })
  }

  private candleSprites(plan: RoomPlan, time: number): Sprite[] {
    return plan.candles.map((candle, index) => ({
      kind: 'candle',
      x: candle.x,
      y:
        candle.y +
        (candle.floating ? Math.sin(time * 0.8 + index * 2.1) * 5 : 0),
      vx: 0,
      vy: 0,
      size: candle.size,
      grow: 0,
      spin: 0,
      lean: 0,
      age: 0,
      life: 1,
      color: [1, 1, 1],
      weight: 0,
      seed: index * 0.13,
    }))
  }

  private drawSprites(sprites: Sprite[], time: number) {
    const shown = sprites.slice(-MAX_SPRITES)
    if (!shown.length) return
    const { gl, spriteData } = this
    for (const [index, sprite] of shown.entries()) {
      const left = 1 - sprite.age / sprite.life
      const strength =
        sprite.kind === 'candle'
          ? 1
          : sprite.kind === 'smoke'
            ? Math.min(1, sprite.age * 4) * left * 0.42
            : Math.min(1, left * 1.6)
      spriteData.set(
        [
          sprite.x,
          sprite.y,
          sprite.size,
          sprite.lean,
          ...sprite.color,
          strength,
          SPRITE_KINDS.indexOf(sprite.kind),
          sprite.seed,
        ],
        index * SPRITE_FLOATS,
      )
    }
    const program = this.programs.sprite
    gl.useProgram(program)
    gl.uniform2f(this.at(program, 'uSize'), this.width, this.height)
    gl.uniform1f(this.at(program, 'uTime'), time)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteBuffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      spriteData.subarray(0, shown.length * SPRITE_FLOATS),
      gl.DYNAMIC_DRAW,
    )
    gl.bindVertexArray(this.spriteArray)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shown.length)
  }
}
