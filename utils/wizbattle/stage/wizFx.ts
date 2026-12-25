// Everything in the air and everything that sticks: one flat square each, all of
// them in two draws, however loud it gets. What has happened becomes sparks,
// rings, smoke, goo on the walls and words, with one ceiling over all of it, so
// that the worst moment of a match costs a headset no more than any other.
import { Buffer, DynamicTexture, Mesh, Vector3, VertexBuffer } from './babylon'
import type { Scene, ShaderMaterial, TransformNode } from './babylon'
import type { Vec3 } from '../rules/arena'
import type { Rgb } from './wizArena'
import { FLASHES, spriteMaterial } from './wizShaders'

export const KIND = {
  glow: 0,
  ball: 1,
  flame: 2,
  ring: 3,
  goo: 4,
  star: 5,
  word: 6,
  smoke: 7,
  bolt: 8,
  streak: 9,
  splat: 10,
  mark: 11,
} as const
export type Kind = keyof typeof KIND
const FLOATS = 16
/** The most there ever are in the air, and on the walls. */
export const MOST = { air: 1200, walls: 260 } as const
const WORDS = [
  'SPLAT!',
  'GLOOP!',
  'KA-BLAM!',
  'SHLORP!',
  'BOING!',
  'POP!',
  'FWOOSH!',
  'ZZAP!',
  'SHRINK!',
  'YOINK!',
  'SPLORCH!',
  'STRIKE!',
  'BLORT!',
  'KRAK!',
  'STOMP!',
  'CHOMP!',
] as const
export type Word = (typeof WORDS)[number]

type Bit = {
  kind: number
  at: Vec3
  way: Vec3
  tone: Rgb
  alpha: number
  size: number
  grows: number
  born: number
  life: number
  falls: number
  drag: number
  turn: number
  spin: number
  seed: number
  flat: Vec3 | null
  long: number
}

/** One draw's worth of squares: filled from the front each frame, or a few at a time. */
class Sheet {
  readonly mesh: Mesh
  readonly data: Float32Array
  readonly material: ShaderMaterial
  private readonly buffer: Buffer
  count = 0
  constructor(
    scene: Scene,
    root: TransformNode,
    name: string,
    readonly most: number,
    words: DynamicTexture,
  ) {
    this.data = new Float32Array(most * FLOATS)
    const engine = scene.getEngine(),
      mesh = (this.mesh = new Mesh('wiz-' + name, scene))
    mesh.setVerticesData(
      VertexBuffer.PositionKind,
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
    )
    mesh.setIndices([0, 1, 2, 0, 2, 3])
    this.buffer = new Buffer(engine, this.data, true, FLOATS, false, true)
    ;(['place', 'along', 'tint', 'what'] as const).forEach((kind, i) =>
      mesh.setVerticesBuffer(
        this.buffer.createVertexBuffer(kind, i * 4, 4, FLOATS, true),
      ),
    )
    this.material = spriteMaterial(scene, name)
    this.material.setTexture('words', words)
    mesh.material = this.material
    mesh.parent = root
    mesh.isPickable = false
    mesh.alwaysSelectAsActiveMesh = true
    mesh.forcedInstanceCount = 0
  }
  add(
    kind: number,
    at: Vec3,
    size: number,
    along: Vec3 | null,
    turn: number,
    tone: Rgb,
    alpha: number,
    flat: boolean,
    age: number,
    seed: number,
  ) {
    if (this.count >= this.most) return
    this.set(
      this.count++,
      kind,
      at,
      size,
      along,
      turn,
      tone,
      alpha,
      flat,
      age,
      seed,
    )
  }
  set(
    i: number,
    kind: number,
    at: Vec3,
    size: number,
    along: Vec3 | null,
    turn: number,
    tone: Rgb,
    alpha: number,
    flat: boolean,
    age: number,
    seed: number,
  ) {
    const d = this.data,
      o = i * FLOATS
    d[o] = at[0]
    d[o + 1] = at[1]
    d[o + 2] = at[2]
    d[o + 3] = size
    d[o + 4] = along ? along[0] : 0
    d[o + 5] = along ? along[1] : 0
    d[o + 6] = along ? along[2] : 0
    d[o + 7] = turn
    d[o + 8] = tone[0]
    d[o + 9] = tone[1]
    d[o + 10] = tone[2]
    d[o + 11] = alpha
    d[o + 12] = kind
    d[o + 13] = flat ? 1 : 0
    d[o + 14] = age
    d[o + 15] = seed
  }
  send() {
    this.mesh.forcedInstanceCount = this.count
    this.mesh.isVisible = this.count > 0
    if (this.count)
      this.buffer.updateDirectly(
        this.data.subarray(0, this.count * FLOATS),
        0,
        this.count,
      )
  }
  dispose() {
    this.mesh.dispose(false, true)
    this.buffer.dispose()
  }
}

const random = (low: number, high: number) => low + Math.random() * (high - low)

export class WizFx {
  readonly air: Sheet
  readonly walls: Sheet
  readonly flashes = new Array<number>(FLASHES * 4).fill(0)
  readonly tones = new Array<number>(FLASHES * 4).fill(0)
  /** The same flashes where they are when the arena is a model on a table. */
  readonly away = new Array<number>(FLASHES * 4).fill(0)
  private readonly lit: {
    at: Vec3
    tone: Rgb
    reach: number
    until: number
    life: number
  }[] = []
  private readonly bits: Bit[] = []
  private readonly words: DynamicTexture
  private stuck = 0
  private changed = false
  now = 0
  /** A share of everything: 1, or less for whoever asked for less. */
  plenty = 1
  slime = 0.24
  slimeAt(strength: number) {
    if (strength < this.slime) {
      this.stuck = 0
      this.walls.count = 0
      this.changed = true
      for (let i = this.bits.length - 1; i >= 0; i--)
        if (this.bits[i]?.kind === KIND.goo) this.bits.splice(i, 1)
    }
    this.slime = strength
  }
  /** How many whole views' worth of paint a frame may hold. What costs a headset its frame rate is not how many sparks there are but how much of the view the big ones cover: over this, the big ones end sooner. */
  most = 14
  private spent = 0
  private eyes: { at: Vec3; way: Vec3 } | null = null

  constructor(scene: Scene, root: TransformNode) {
    const words = (this.words = new DynamicTexture(
        'wiz-words',
        { width: 1024, height: 1024 },
        scene,
        true,
      )),
      c = words.getContext() as CanvasRenderingContext2D
    c.clearRect(0, 0, 1024, 1024)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    WORDS.forEach((word, i) => {
      const x = (i % 2) * 512 + 256,
        y = Math.floor(i / 2) * 128 + 66
      let size = 92
      do {
        size -= 4
        c.font = `italic 900 ${size}px "Arial Black", Impact, sans-serif`
      } while (c.measureText(word).width > 440 && size > 30)
      c.lineWidth = 26
      c.strokeStyle = '#140a1e'
      c.strokeText(word, x, y)
      c.lineWidth = 9
      c.strokeStyle = '#ffffff'
      c.strokeText(word, x, y)
      const g = c.createLinearGradient(0, y - size / 2, 0, y + size / 2)
      g.addColorStop(0, ['#f6ff5a', '#ffe14a', '#ff8ad0', '#7dfff2'][i % 4]!)
      g.addColorStop(1, ['#6fd410', '#ff6a1f', '#ff2f8f', '#22a8ff'][i % 4]!)
      c.fillStyle = g
      c.fillText(word, x, y)
    })
    words.update(true)
    this.walls = new Sheet(scene, root, 'walls', MOST.walls, words)
    this.air = new Sheet(scene, root, 'air', MOST.air, words)
    this.walls.mesh.renderingGroupId = 0
    // Paint on the walls first, then what flies in front of it.
    this.walls.mesh.alphaIndex = 1
    this.air.mesh.alphaIndex = 2
  }
  private bit(
    kind: Kind,
    at: Vec3,
    more: Partial<Bit> & { tone: Rgb; size: number; life: number },
    wait = 0,
  ) {
    if (this.bits.length > MOST.air - 500) return
    this.bits.push({
      kind: KIND[kind],
      at: [...at],
      way: [0, 0, 0],
      alpha: 1,
      grows: 0,
      born: this.now + wait,
      falls: 0,
      drag: 0,
      turn: 0,
      spin: 0,
      seed: Math.random(),
      flat: null,
      long: 0,
      ...more,
    })
  }
  /** Lights up the maze round a place for a moment. */
  flash(at: Vec3, tone: Rgb, reach: number, life: number) {
    this.lit.push({ at: [...at], tone, reach, until: this.now + life, life })
    if (this.lit.length > FLASHES) this.lit.shift()
  }
  spray(
    kind: Kind,
    at: Vec3,
    n: number,
    tone: Rgb,
    speed: number,
    size: number,
    life: number,
    way: Vec3 | null = null,
    more: Partial<Bit> = {},
  ) {
    if (kind === 'goo') n = Math.floor(n * this.plenty * this.slime + 0.5)
    else n = Math.ceil(n * this.plenty)
    for (let i = 0; i < n; i++) {
      const turn = random(0, Math.PI * 2),
        up = random(-1, 1),
        flat = Math.sqrt(1 - up * up),
        v = speed * random(0.35, 1)
      let d: Vec3 = [
        Math.sin(turn) * flat * v,
        up * v,
        Math.cos(turn) * flat * v,
      ]
      if (way)
        d = [
          d[0] * 0.75 + way[0] * speed * 0.7,
          d[1] * 0.75 + way[1] * speed * 0.7,
          d[2] * 0.75 + way[2] * speed * 0.7,
        ]
      this.bit(kind, at, {
        way: d,
        tone,
        size: size * random(0.6, 1.3),
        life: life * random(0.6, 1.2),
        falls: 12,
        drag: 1.2,
        ...more,
      })
    }
  }
  word(word: Word, at: Vec3, size: number) {
    const i = WORDS.indexOf(word)
    this.bit('word', at, {
      tone: [1, 1, 1],
      size,
      life: 0.85,
      way: [0, 1.6, 0],
      drag: 2,
      seed: i,
      turn: random(-0.22, 0.22),
      grows: 0.35,
    })
  }
  splat(at: Vec3, normal: Vec3, size: number, tone: Rgb) {
    if (!this.slime) return
    size *= this.slime === 1 ? 1 : 0.55
    const i = this.stuck++ % MOST.walls
    this.walls.set(
      i,
      KIND.splat,
      [
        at[0] + normal[0] * 0.01,
        at[1] + normal[1] * 0.01,
        at[2] + normal[2] * 0.01,
      ],
      size * random(0.8, 1.25),
      normal,
      random(0, 6.28),
      tone,
      1,
      true,
      0,
      Math.random(),
    )
    this.walls.count = Math.min(MOST.walls, this.stuck)
    this.changed = true
  }
  boom(at: Vec3, size: number, tone: Rgb, hot: boolean) {
    const bright = this.plenty < 1 ? 1.8 : 4.2
    this.flash(
      at,
      [tone[0] * bright, tone[1] * bright, tone[2] * bright],
      size * 3.6 + 2,
      0.45,
    )
    // Whoever asked for less gets no white burst, and half the light.
    if (this.plenty >= 1)
      this.bit('star', at, {
        tone,
        size: size * 0.55,
        grows: size * 1.9,
        life: 0.16,
        turn: random(0, 6),
      })
    this.bit('glow', at, { tone, size: size * 1.9, life: 0.35, alpha: 1.3 })
    this.bit('ring', at, {
      tone: [1, 0.95, 0.75],
      size: size * 0.4,
      grows: size * 5.2,
      life: 0.36,
    })
    this.bit('ring', at, {
      tone,
      size: size * 0.3,
      grows: size * 3.4,
      life: 0.42,
      flat: [0, 1, 0],
    })
    for (let i = 0; i < Math.ceil((hot ? 9 : 5) * this.plenty); i++) {
      const t = random(0, 6.28),
        r = random(0.1, 0.55) * size
      this.bit(
        hot ? 'flame' : 'smoke',
        [
          at[0] + Math.sin(t) * r,
          at[1] + random(-0.3, 0.5) * size,
          at[2] + Math.cos(t) * r,
        ],
        {
          tone: hot
            ? tone
            : [tone[0] * 0.7 + 0.2, tone[1] * 0.7 + 0.2, tone[2] * 0.7 + 0.2],
          size: size * random(0.3, 0.55),
          grows: size * 0.7,
          life: random(0.25, 0.5),
          way: [Math.sin(t) * 2.4, random(0.6, 3), Math.cos(t) * 2.4],
          drag: 3,
        },
      )
    }
    for (let i = 0; i < Math.ceil(5 * this.plenty); i++) {
      const t = random(0, 6.28),
        r = random(0.2, 0.7) * size
      this.bit(
        'smoke',
        [
          at[0] + Math.sin(t) * r,
          at[1] + random(0, 0.6) * size,
          at[2] + Math.cos(t) * r,
        ],
        {
          tone: [0.42, 0.34, 0.52],
          size: size * random(0.22, 0.4),
          grows: size * 0.4,
          life: random(0.5, 0.95),
          way: [Math.sin(t), random(0.8, 2), Math.cos(t)],
          drag: 2,
        },
      )
    }
    this.spray(
      'streak',
      at,
      12 + size * 3,
      tone,
      13 + size * 2.4,
      0.05 + size * 0.008,
      0.45,
      null,
      { long: 0.07, falls: 8, drag: 0.5 },
    )
    this.spray('goo', at, 4 + size * 2, tone, 7 + size, 0.07 + size * 0.02, 0.8)
    // The big ones roll over twice.
    if (size > 2.5) {
      this.bit(
        'ring',
        at,
        {
          tone,
          size: size * 0.3,
          grows: size * 4.2,
          life: 0.5,
          flat: [0, 1, 0],
        },
        0.09,
      )
      this.bit(
        'ring',
        at,
        { tone, size: size * 0.2, grows: size * 6, life: 0.3, alpha: 0.45 },
        0.05,
      )
    }
  }
  /** Somebody was hit, this hard. */
  smack(at: Vec3, tone: Rgb, amount: number) {
    const size = 0.16 + Math.min(0.5, amount * 0.009)
    if (this.plenty >= 1)
      this.bit('star', at, {
        tone,
        size,
        grows: size * 3,
        life: 0.1,
        turn: random(0, 6),
      })
    this.spray(
      'goo',
      at,
      Math.min(14, 3 + amount * 0.22),
      tone,
      5 + amount * 0.04,
      0.06 + size * 0.09,
      0.65,
    )
  }
  /** What is left of somebody: lumps that bounce about, and both eyes. */
  lumps(at: Vec3, tone: Rgb, trunks: Rgb, big: number) {
    this.spray('ball', at, 9, tone, 7.5, 0.13 * big, 1.5, [0, 0.5, 0], {
      drag: 0.4,
    })
    this.spray('ball', at, 4, trunks, 7, 0.1 * big, 1.4, [0, 0.5, 0], {
      drag: 0.4,
    })
    this.spray('ball', at, 2, [1, 1, 1], 6, 0.12 * big, 2.1, [0, 0.9, 0], {
      drag: 0.3,
    })
  }
  /** A column of somebody's own colours, for a combination that has just come together. */
  pillar(at: Vec3, tones: readonly Rgb[]) {
    tones.forEach((tone, i) => {
      this.bit(
        'ring',
        [at[0], at[1] + 0.1, at[2]],
        { tone, size: 0.4, grows: 6, life: 0.5, flat: [0, 1, 0] },
        i * 0.1,
      )
      this.spray(
        'streak',
        [at[0], at[1] + 0.2, at[2]],
        9,
        tone,
        9,
        0.07,
        0.6,
        [0, 1.2, 0],
        { long: 0.12, falls: 2 },
      )
    })
  }
  bolt(from: Vec3, to: Vec3, tone: Rgb, wide = 0.28) {
    const way: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
    this.bit('bolt', from, { tone, size: wide, life: 0.2, flat: way, long: -1 })
    this.flash(to, [tone[0] * 2, tone[1] * 2, tone[2] * 2], 5, 0.2)
  }
  ring(
    at: Vec3,
    tone: Rgb,
    size: number,
    life: number,
    flat: Vec3 | null = [0, 1, 0],
    alpha = 1,
  ) {
    this.bit('ring', at, {
      tone,
      size: size * 0.25,
      grows: (size / life) * 0.75,
      life,
      flat,
      alpha,
    })
  }
  glow(at: Vec3, tone: Rgb, size: number, life: number) {
    this.bit('glow', at, { tone, size, life })
  }
  puff(
    at: Vec3,
    tone: Rgb,
    size: number,
    life: number,
    way: Vec3 = [0, 0.8, 0],
  ) {
    this.bit('smoke', at, { tone, size, grows: size, life, way, drag: 2 })
  }

  shift(out: (at: Vec3) => Vec3, scale: number) {
    const { flashes, away } = this
    for (let i = 0; i < FLASHES * 4; i += 4) {
      const [x, y, z] = out([flashes[i]!, flashes[i + 1]!, flashes[i + 2]!])
      away[i] = x
      away[i + 1] = y
      away[i + 2] = z
      away[i + 3] = flashes[i + 3]! * scale
    }
  }
  /** Nothing is drawn further than this from there; 0 is everything, everywhere. */
  rim(x: number, z: number, reach: number) {
    for (const { material } of [this.air, this.walls])
      material.setVector3('rim', new Vector3(x, z, reach))
  }
  /** Where the eyes are and which way they look, for how much of the view everything covers. */
  look(at: Vec3, way: Vec3) {
    this.eyes = { at, way }
  }
  /** Roughly how much of the view a square covers: 1 is all of it. */
  private covers(at: Vec3, size: number, along: Vec3 | null, flat: boolean) {
    const { eyes } = this
    if (!eyes) return 0
    const x = at[0] - eyes.at[0],
      y = at[1] - eyes.at[1],
      z = at[2] - eyes.at[2],
      ahead = x * eyes.way[0] + y * eyes.way[1] + z * eyes.way[2],
      far = x * x + y * y + z * z
    // Behind, or well past the corner of the eye.
    if (ahead < 0.2 || far > ahead * ahead * 2.7) return 0
    const wide = Math.min(size, Math.sqrt(far) * 0.9),
      long = along && !flat ? Math.hypot(along[0], along[1], along[2]) : 0
    return Math.min(
      1.2,
      (long ? 0.5 * wide * long : wide * wide * (flat ? 0.35 : 1)) /
        (ahead * ahead),
    )
  }
  /** Begins a frame: what is flying comes first, and whoever draws adds this frame's own after it. */
  begin(seconds: number) {
    this.now += seconds
    const { air, bits, now } = this
    air.count = 0
    const enough = Math.min(1, this.most / Math.max(this.spent, 0.01))
    this.spent = 0
    let kept = 0
    for (const b of bits) {
      const age = (now - b.born) / b.life
      if (age >= 1) continue
      bits[kept++] = b
      if (age < 0) continue
      const slow = Math.max(0, 1 - b.drag * seconds)
      b.way[0] *= slow
      b.way[2] *= slow
      b.way[1] = b.way[1] * slow - b.falls * seconds
      b.at[0] += b.way[0] * seconds
      b.at[1] += b.way[1] * seconds
      b.at[2] += b.way[2] * seconds
      if (b.at[1] < 0.04 && b.falls) {
        b.at[1] = 0.04
        const k = b.kind === KIND.ball ? 0.68 : 0.35
        b.way[1] *= -k
        b.way[0] *= 0.25 + k
        b.way[2] *= 0.25 + k
      }
      const shrink =
        b.kind === KIND.goo || b.kind === KIND.ball || b.kind === KIND.streak
          ? 1 - age * age
          : b.kind === KIND.word
            ? Math.min(1, age * 9) * (age > 0.75 ? (1 - age) * 4 : 1)
            : 1
      const size = (b.size + b.grows * (now - b.born)) * shrink,
        alpha = b.kind === KIND.glow ? b.alpha * (1 - age) : b.alpha
      const along: Vec3 | null =
        b.long > 0
          ? [b.way[0] * b.long, b.way[1] * b.long, b.way[2] * b.long]
          : b.flat
      const covers = this.covers(b.at, size, along, !!b.flat && b.long >= 0)
      if (covers > 0.04 && age > enough) {
        this.spent += covers
        continue
      }
      this.spent += covers
      air.add(
        b.kind,
        b.at,
        size,
        along,
        b.turn + b.spin * age,
        b.tone,
        alpha,
        !!b.flat && b.long >= 0,
        age,
        b.seed,
      )
    }
    bits.length = kept
    for (let i = 0; i < FLASHES; i++) {
      const f = this.lit[i],
        k = f ? Math.max(0, (f.until - now) / f.life) : 0
      this.flashes[i * 4] = f ? f.at[0] : 0
      this.flashes[i * 4 + 1] = f ? f.at[1] : 0
      this.flashes[i * 4 + 2] = f ? f.at[2] : 0
      this.flashes[i * 4 + 3] = f && k ? f.reach : 0.01
      this.tones[i * 4] = f ? f.tone[0] * k * k : 0
      this.tones[i * 4 + 1] = f ? f.tone[1] * k * k : 0
      this.tones[i * 4 + 2] = f ? f.tone[2] * k * k : 0
    }
  }
  /** One of this frame's own: a shot, a mine, a buddy. */
  draw(
    kind: Kind,
    at: Vec3,
    size: number,
    tone: Rgb,
    alpha = 1,
    along: Vec3 | null = null,
    flat = false,
    turn = 0,
    age = 0,
    seed = 0.3,
  ) {
    this.spent += this.covers(at, size, along, flat)
    this.air.add(
      KIND[kind],
      at,
      size,
      along,
      turn,
      tone,
      alpha,
      flat,
      age,
      seed,
    )
  }
  end(eye: Vector3) {
    for (const sheet of [this.air, this.walls]) {
      sheet.material.setVector3('eye', eye)
      sheet.material.setFloat('now', this.now)
    }
    this.air.send()
    if (this.changed) {
      this.walls.send()
      this.changed = false
    }
  }
  clear() {
    this.bits.length = 0
    this.lit.length = 0
    this.stuck = 0
    this.walls.count = 0
    this.air.count = 0
    this.changed = true
  }
  dispose() {
    this.air.dispose()
    this.walls.dispose()
    this.words.dispose()
  }
}
