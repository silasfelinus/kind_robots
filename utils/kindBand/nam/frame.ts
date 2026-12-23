// What hangs in front of him: one steel triangle, one beater, and the notes
// flying out of the dark to land on its three sides. Also the rounds that go
// by when he is asked to duck. Drawn over the world, in his own space.
import * as THREE from 'three'
import { HERO_INSTRUMENTS } from '../hero/instruments'
import type { NamPlace, NightRun, TimedCue } from '../hero/nam/night'
import { canvasTexture, seeded, triangleGeometry } from '../stage/kit'

export const SIZE = 1.16
const REACH = SIZE / Math.sqrt(3)
const NEAR = -2.2
/** Metres a second a note covers on its way in. */
const FLY = 6.4
const MAX_BARS = 150
const MAX_ROLLS = 5
const MAX_ROUNDS = 40
const ROUND_SPEED = 84

const TOP = new THREE.Vector3(0, REACH, 0)
const RIGHT = new THREE.Vector3(SIZE / 2, -REACH / 2, 0)
const LEFT = new THREE.Vector3(-SIZE / 2, -REACH / 2, 0)
/** Each lane is one side: left, base, right. */
const SIDES = [
  [LEFT, TOP],
  [LEFT, RIGHT],
  [RIGHT, TOP],
] as const
const GOLDEN = new THREE.Color(1.6, 1.1, 0.35)
const ROUND_TONE: Record<NamPlace, number> = {
  hall: 0xffd27a,
  backstage: 0xffd27a,
  afterwards: 0xffd27a,
  quiet: 0x9dffb0,
  treeline: 0x8dffa6,
  marsh: 0x9dffb0,
  village: 0xff8a34,
  dark: 0x8dffa6,
  finale: 0xffc850,
}

const middle = (lane: number) => {
  const [a, b] = SIDES[lane]!
  return a.clone().add(b).multiplyScalar(0.5)
}

const RIBBON_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 color;
  uniform float span;
  uniform float time;
  uniform float live;
  void main() {
    float zig = abs(fract(vUv.y * span * 1.5) - 0.5) * 2.0;
    float bright = smoothstep(0.2, 0.02, abs(vUv.x - (0.12 + 0.76 * zig)));
    float edge = smoothstep(0.07, 0.0, min(vUv.x, 1.0 - vUv.x));
    float run = 0.55 + 0.45 * sin(vUv.y * span * 6.0 + time * 16.0);
    gl_FragColor = vec4(color * (bright * (0.5 + live * 1.5 * run) + edge * (0.5 + live) + 0.05 + live * 0.06), 1.0);
  }`

export type FrameState = {
  clock: number
  delta: number
  time: number
  lead: number
  night: NightRun | null
  pulse: number
  breath: number
  nerve: number
  /** How brightly it burns for his keeping time, 0 to 1. */
  glow: number
  still: boolean
  /** Where the camera has moved to from standing straight. */
  offset: THREE.Vector3
}

export class Frame {
  readonly scene = new THREE.Scene()
  readonly rig = new THREE.Group()
  private readonly steel: THREE.MeshStandardMaterial
  private readonly rims: {
    material: THREE.MeshBasicMaterial
    flash: number
  }[] = []
  private readonly beater = new THREE.Group()
  private swing = { lane: 1, t: 9 }
  private spin = 0
  private power = 0
  private drift = 0
  private readonly bars: THREE.InstancedMesh
  private readonly halos: THREE.InstancedMesh
  private readonly ribbons: {
    mesh: THREE.Mesh
    material: THREE.ShaderMaterial
  }[] = []
  private readonly waves: {
    mesh: THREE.Mesh
    material: THREE.MeshBasicMaterial
    age: number
    tone: THREE.Color
  }[] = []
  private waveNext = 0
  private readonly rails: THREE.LineBasicMaterial
  private readonly air = new THREE.Group()
  private readonly rounds: THREE.InstancedMesh
  private readonly roundTone = new THREE.Color()
  private readonly sparks: THREE.Points
  private readonly spark: {
    x: Float32Array
    v: Float32Array
    c: Float32Array
    life: Float32Array
    next: number
  }
  private readonly key: THREE.PointLight
  private readonly glow: THREE.PointLight
  private readonly colors = HERO_INSTRUMENTS.triangle.lanes.map(
    (lane) => new THREE.Color(lane.color),
  )
  private readonly dummy = new THREE.Object3D()
  private readonly color = new THREE.Color()
  private readonly random = seeded(13)
  private readonly owned: { dispose(): void }[] = []
  private home = new THREE.Vector3(0, -0.24, NEAR)

  constructor(reflections: THREE.Texture) {
    const keep = <T extends { dispose(): void }>(thing: T): T => {
      this.owned.push(thing)
      return thing
    }
    this.scene.environment = reflections
    this.scene.environmentIntensity = 0.9
    this.steel = keep(
      new THREE.MeshStandardMaterial({
        color: 0xd6dce4,
        metalness: 1,
        roughness: 0.17,
      }),
    )
    const body = new THREE.Mesh(
      keep(triangleGeometry(SIZE, 0.024, 200)),
      this.steel,
    )
    this.rig.add(body)
    // The gut loop it hangs from, up and out of sight.
    const cord = keep(new THREE.MeshStandardMaterial({ color: 0xcbb78d }))
    for (const side of [-1, 1]) {
      const string = new THREE.Mesh(
        keep(new THREE.CylinderGeometry(0.0035, 0.0035, 1.6, 6)),
        cord,
      )
      string.position.set(side * 0.018, REACH - 0.04 + 0.8, 0)
      string.rotation.z = side * 0.022
      this.rig.add(string)
    }
    // A thin line of light along each side, which answers a strike.
    for (let lane = 0; lane < 3; lane++) {
      const material = keep(
        new THREE.MeshBasicMaterial({
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      )
      const [a, b] = SIDES[lane]!
      const long = a.distanceTo(b)
      const line = new THREE.Mesh(
        keep(new THREE.CylinderGeometry(0.0095, 0.0095, long * 0.78, 8)),
        material,
      )
      line.position.copy(middle(lane)).setZ(0.027)
      line.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        b.clone().sub(a).normalize(),
      )
      this.rig.add(line)
      this.rims.push({ material, flash: 0 })
    }
    this.rig.position.copy(this.home)
    this.scene.add(this.rig)

    const rod = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(0.0115, 0.0115, 0.6, 12)),
      this.steel,
    )
    rod.position.y = 0.3
    const grip = new THREE.Mesh(
      keep(new THREE.CylinderGeometry(0.021, 0.018, 0.17, 12)),
      keep(new THREE.MeshStandardMaterial({ color: 0x3a1a10, roughness: 0.7 })),
    )
    grip.position.y = 0.02
    this.beater.add(rod, grip)
    this.scene.add(this.beater)

    // ---- the notes
    const bar = keep(new THREE.CylinderGeometry(0.0125, 0.0125, 1, 8))
    this.bars = keep(
      new THREE.InstancedMesh(
        bar,
        keep(
          new THREE.MeshBasicMaterial({ transparent: true, depthTest: false }),
        ),
        MAX_BARS,
      ),
    )
    const soft = keep(
      canvasTexture(64, 64, (g) => {
        const image = g.createImageData(64, 64)
        for (let y = 0; y < 64; y++)
          for (let x = 0; x < 64; x++) {
            const across = 1 - Math.abs(x - 31.5) / 32
            const along = Math.min(1, (1 - Math.abs(y - 31.5) / 32) * 5)
            const v = 255 * across ** 2.6 * along
            image.data.set([v, v, v, 255], (y * 64 + x) * 4)
          }
        g.putImageData(image, 0, 0)
      }),
    )
    this.halos = keep(
      new THREE.InstancedMesh(
        keep(new THREE.PlaneGeometry(0.2, 1.1)),
        keep(
          new THREE.MeshBasicMaterial({
            map: soft,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthTest: false,
            depthWrite: false,
          }),
        ),
        MAX_BARS,
      ),
    )
    for (const mesh of [this.halos, this.bars]) {
      mesh.setColorAt(0, this.color.set(0xffffff))
      mesh.count = 0
      mesh.frustumCulled = false
      this.scene.add(mesh)
    }
    this.halos.renderOrder = -2
    this.bars.renderOrder = -1

    for (let i = 0; i < MAX_ROLLS; i++) {
      const material = keep(
        new THREE.ShaderMaterial({
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: RIBBON_FRAGMENT,
          uniforms: {
            color: { value: new THREE.Color() },
            span: { value: 1 },
            time: { value: 0 },
            live: { value: 0 },
          },
          transparent: true,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      )
      const strip = keep(new THREE.PlaneGeometry(1, 1))
      const mesh = new THREE.Mesh(strip, material)
      mesh.frustumCulled = false
      mesh.visible = false
      mesh.renderOrder = -3
      this.scene.add(mesh)
      this.ribbons.push({ mesh, material })
    }
    const outline = keep(
      new THREE.RingGeometry(REACH * 0.99, REACH * 1.014, 3, 1, Math.PI / 2),
    )
    for (let i = 0; i < 12; i++) {
      const material = keep(
        new THREE.MeshBasicMaterial({
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
          side: THREE.DoubleSide,
        }),
      )
      const mesh = new THREE.Mesh(outline, material)
      mesh.visible = false
      this.rig.add(mesh)
      this.waves.push({ mesh, material, age: 9, tone: new THREE.Color() })
    }
    this.rails = keep(
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      }),
    )
    const rail = keep(new THREE.BufferGeometry())
    const points: number[] = []
    const tones: number[] = []
    for (const corner of [TOP, RIGHT, LEFT]) {
      points.push(corner.x, corner.y, 0, corner.x, corner.y, -13)
      tones.push(0.3, 0.26, 0.2, 0, 0, 0)
    }
    rail.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    rail.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
    const lines = new THREE.LineSegments(rail, this.rails)
    lines.renderOrder = -4
    this.rig.add(lines)

    // ---- what goes past his ears
    const streak = keep(new THREE.CylinderGeometry(0.004, 0.016, 1, 6))
    streak.rotateX(-Math.PI / 2)
    this.rounds = keep(
      new THREE.InstancedMesh(
        streak,
        keep(
          new THREE.MeshBasicMaterial({
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
        MAX_ROUNDS,
      ),
    )
    this.rounds.setColorAt(0, this.color)
    this.rounds.count = 0
    this.rounds.frustumCulled = false
    this.air.add(this.rounds)
    this.scene.add(this.air)

    const count = 520
    this.spark = {
      x: new Float32Array(count * 3).fill(-99),
      v: new Float32Array(count * 3),
      c: new Float32Array(count * 3),
      life: new Float32Array(count),
      next: 0,
    }
    const cloud = keep(new THREE.BufferGeometry())
    cloud.setAttribute('position', new THREE.BufferAttribute(this.spark.x, 3))
    cloud.setAttribute('color', new THREE.BufferAttribute(this.spark.c, 3))
    this.sparks = new THREE.Points(
      cloud,
      keep(
        new THREE.PointsMaterial({
          size: 0.03,
          map: keep(
            canvasTexture(32, 32, (g) => {
              const dot = g.createRadialGradient(16, 16, 0, 16, 16, 16)
              dot.addColorStop(0, 'rgba(255,255,255,1)')
              dot.addColorStop(1, 'rgba(255,255,255,0)')
              g.fillStyle = dot
              g.fillRect(0, 0, 32, 32)
            }),
          ),
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    )
    this.sparks.frustumCulled = false
    this.scene.add(this.sparks)

    this.key = new THREE.PointLight(0xffffff, 5, 9, 1.4)
    this.key.position.set(-1.4, 1.5, -0.6)
    this.glow = new THREE.PointLight(0xffffff, 0, 4, 1.6)
    this.scene.add(this.key, this.glow)
  }

  /** Up over his head in the marsh, in front of his chest elsewhere. */
  setPlace(place: NamPlace) {
    this.home.y = place === 'marsh' ? 0.02 : -0.24
    this.roundTone.set(ROUND_TONE[place])
    const warm = place === 'village' || place === 'finale' || place === 'hall'
    this.key.color.set(warm ? 0xffb070 : 0xa8d0e6)
    this.key.intensity = place === 'quiet' ? 2.2 : 5
    this.scene.environmentIntensity =
      place === 'hall' || place === 'finale' ? 1 : warm ? 0.8 : 0.34
  }

  /** Where a side is on the screen, for the words that fly off it. */
  sidePoint(lane: number, camera: THREE.Camera) {
    const at = middle(lane).add(this.rig.position).project(camera)
    return { x: (at.x + 1) / 2, y: (1 - at.y) / 2 }
  }

  strike(lane: number, kind: 'perfect' | 'good' | 'roll' | 'stray') {
    this.swing = { lane, t: 0 }
    const good = kind !== 'stray'
    const strength =
      kind === 'perfect'
        ? 1
        : kind === 'good'
          ? 0.6
          : kind === 'roll'
            ? 0.4
            : 0.15
    this.spin += (lane - 1) * 0.1 * strength + (this.random() - 0.5) * 0.05
    this.rims[lane]!.flash = strength
    const at = middle(lane)
    this.glow.color.copy(this.colors[lane]!)
    this.glow.position.copy(at).add(this.rig.position)
    this.glow.position.z += 0.35
    this.glow.intensity = 2.4 * strength
    if (!good) return
    const { power } = this
    this.ring(lane, 0.75 * strength * (1 + 0.5 * power), 0)
    // The brighter it burns, the more rings follow the first.
    if (power > 0.25) this.ring(lane, 0.45 * strength * power, -0.09)
    if (power > 0.6) this.ring(lane, 0.4 * strength * power, -0.18)
    this.shower(lane, 6 + strength * (16 + 26 * power), 1 + 0.5 * power)
  }
  /** Every side at once, for a step up. */
  surge(step: number) {
    for (let lane = 0; lane < 3; lane++) {
      this.ring(lane, 0.5 + step * 0.1, -0.06 * lane)
      this.shower(lane, 10 + step * 9, 1.2 + step * 0.12)
    }
  }
  private ring(lane: number, bright: number, age: number) {
    const wave = this.waves[this.waveNext]!
    this.waveNext = (this.waveNext + 1) % this.waves.length
    wave.age = age
    wave.tone.copy(this.colors[lane]!).multiplyScalar(bright)
  }
  private shower(lane: number, count: number, fling: number) {
    const s = this.spark
    for (let i = 0; i < count; i++) {
      const k = s.next
      s.next = (s.next + 1) % s.life.length
      const [a, b] = SIDES[lane]!
      const p = a.clone().lerp(b, 0.25 + this.random() * 0.5)
      s.x.set(
        [
          p.x + this.rig.position.x,
          p.y + this.rig.position.y,
          this.rig.position.z + 0.04,
        ],
        k * 3,
      )
      const out = (0.6 + this.random() * 1.6) * fling
      const way = this.random() * Math.PI * 2
      s.v.set(
        [
          p.x * 1.4 + Math.cos(way) * out * 0.6,
          p.y * 1.4 + Math.sin(way) * out * 0.6 + 0.4,
          out * 0.5,
        ],
        k * 3,
      )
      const c = this.color
        .copy(this.colors[lane]!)
        .lerp(new THREE.Color(1, 0.95, 0.8), 0.55)
        .multiplyScalar(1.6)
      s.c.set([c.r, c.g, c.b], k * 3)
      s.life[k] = (0.25 + this.random() * 0.4) * fling
    }
  }

  private place(cue: TimedCue, i: number) {
    const roll = (n: number) => {
      const v = Math.sin((i + 1) * 12.9898 + n * 78.233 + cue.time) * 43758.5453
      return v - Math.floor(v)
    }
    const x =
      cue.move === 'duck'
        ? (roll(1) - 0.5) * 2.6
        : (cue.move === 'left' ? 1 : -1) * (roll(1) * 1.5 - 0.08)
    const y = cue.move === 'duck' ? roll(2) * 0.42 - 0.06 : (roll(2) - 0.55) * 1
    return {
      x,
      y,
      // They all come from somewhere along the trees.
      fromX:
        x * 3 +
        (roll(3) - 0.5) * 9 +
        (cue.move === 'left' ? 6 : cue.move === 'right' ? -6 : 0),
      fromY: 1.4 + roll(4) * 1.4,
    }
  }

  update(state: FrameState) {
    const { delta, night, time, lead } = state
    const ease = (rate: number) => 1 - Math.exp(-rate * delta)
    const sway = state.still ? 0 : 1
    this.rig.position.x +=
      (this.home.x - state.offset.x * 0.1 - this.rig.position.x) * ease(9)
    this.rig.position.y +=
      (this.home.y +
        Math.sin(state.clock * 1.7) * 0.008 * sway -
        state.offset.y * 0.05 -
        this.rig.position.y) *
      ease(9)
    this.spin *= Math.exp(-delta * 3)
    this.rig.rotation.y = this.spin * Math.cos(state.clock * 11) * sway
    this.rig.rotation.z =
      Math.sin(state.clock * 1.3) * 0.008 * sway +
      (state.still ? 0 : (1 - state.nerve) * 0.016 * Math.sin(state.clock * 31))

    // ---- beater: out of the corner, to the side it is asked for, and back
    this.swing.t += delta
    const hit = Math.exp(-(((this.swing.t - 0.02) / 0.055) ** 2))
    const reach = Math.max(hit, this.swing.t < 0.02 ? 1 : 0)
    const from = new THREE.Vector3(0.74, -0.86, NEAR + 0.32)
    const rest = new THREE.Vector3(0.5, -0.36, NEAR + 0.12)
    const target = middle(this.swing.lane)
      .add(this.rig.position)
      .setZ(NEAR + 0.03)
    const tip = rest.lerp(target, reach)
    const hand = from.lerp(
      target.clone().add(new THREE.Vector3(0.36, -0.42, 0.24)),
      reach * 0.85,
    )
    this.beater.position.copy(hand)
    this.beater.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      tip.sub(hand).normalize(),
    )

    const lanes = night?.chart.lanes ?? []
    this.rims.forEach((rim, lane) => {
      rim.flash *= Math.exp(-delta * 8)
      const open = lanes.length !== 2 || lanes.includes(lane)
      const base = lanes.length === 1 ? this.colors[1]! : this.colors[lane]!
      rim.material.color
        .copy(base)
        .multiplyScalar(
          (open && night ? 0.34 + state.pulse * 0.16 : 0.04) +
            rim.flash * 2.6 +
            state.breath * 0.5 +
            this.power * 0.45,
        )
    })
    this.glow.intensity *= Math.exp(-delta * 9)
    this.rails.opacity = night ? 1 : 0

    for (const wave of this.waves) {
      wave.age += delta
      const t = wave.age / 0.5
      wave.mesh.visible = t < 1 && t >= 0
      if (!wave.mesh.visible) continue
      wave.mesh.scale.setScalar(1 + (1 - (1 - t) ** 2.2) * 1.5)
      wave.material.color.copy(wave.tone).multiplyScalar((1 - t) ** 2)
    }

    // ---- notes
    let shown = 0
    let strips = 0
    if (night) {
      const { run, chart } = night
      const one = chart.lanes.length === 1
      for (let i = 0; i < chart.notes.length; i++) {
        const note = chart.notes[i]!
        const ahead = note.time - time
        if (ahead > lead) break
        const tail = ahead + note.roll
        if (tail < -0.25) continue
        const judged = run.judged[i]
        if (judged === 'miss' && ahead < -0.24) continue
        const golden = run.isGoldenAlive(note.golden)
        const arrive = Math.min(1, (lead - ahead) / 0.35)
        const sides = one ? [0, 1, 2] : [note.lane]
        const live = run.rollingNote(time) === i
        for (const lane of sides) {
          const [a, b] = SIDES[lane]!
          const tone = this.color.copy(
            one ? this.colors[1]! : this.colors[lane]!,
          )
          if (judged === 'miss') tone.multiplyScalar(0.14)
          else if (golden) tone.lerp(GOLDEN, 0.8)
          if (note.roll > 0 && strips < MAX_ROLLS * 3 && judged !== 'miss')
            if ((live || !judged) && strips < this.ribbons.length) {
              const strip = this.ribbons[strips++]!
              const close = this.depth(judged ? Math.max(0, ahead) : ahead)
              const far = this.depth(Math.min(lead, tail))
              const p = strip.mesh.geometry.getAttribute('position')
              const o = this.rig.position
              p.setXYZ(0, a.x + o.x, a.y + o.y, far)
              p.setXYZ(1, b.x + o.x, b.y + o.y, far)
              p.setXYZ(2, a.x + o.x, a.y + o.y, close)
              p.setXYZ(3, b.x + o.x, b.y + o.y, close)
              p.needsUpdate = true
              strip.mesh.visible = close - far > 0.03
              strip.material.uniforms.color!.value.copy(tone)
              strip.material.uniforms.span!.value = close - far
              strip.material.uniforms.time!.value = state.clock
              strip.material.uniforms.live!.value = live ? 1 : 0
            }
          if ((judged && judged !== 'miss') || shown >= MAX_BARS) continue
          this.dummy.position
            .copy(a)
            .add(b)
            .multiplyScalar(0.5)
            .add(this.rig.position)
            .setZ(this.depth(ahead))
          this.dummy.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            b.clone().sub(a).normalize(),
          )
          const long = a.distanceTo(b) * 0.84
          this.dummy.scale.set(1 + ahead * 0.5, long * arrive, 1)
          this.dummy.updateMatrix()
          this.bars.setMatrixAt(shown, this.dummy.matrix)
          this.halos.setMatrixAt(shown, this.dummy.matrix)
          const near = 0.45 + 0.55 * Math.max(0, 1 - Math.max(0, ahead) / lead)
          this.bars.setColorAt(shown, tone.multiplyScalar(1.5 * near * arrive))
          this.halos.setColorAt(
            shown,
            tone.multiplyScalar(golden ? 0.62 : 0.36),
          )
          shown++
        }
      }
    }
    for (let i = strips; i < this.ribbons.length; i++)
      this.ribbons[i]!.mesh.visible = false
    for (const mesh of [this.bars, this.halos]) {
      mesh.count = shown
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }

    // ---- rounds, each already knowing where it will pass
    this.air.position.set(-state.offset.x, -state.offset.y, 0)
    let flying = 0
    if (night)
      for (const cue of night.cues) {
        if (cue.move === 'under') continue
        if (cue.time - time > 1 || time - cue.end > 0.2) continue
        const total = Math.max(3, Math.round((cue.end - cue.time) / 0.085))
        for (let i = 0; i < total && flying < MAX_ROUNDS; i++) {
          const pass = cue.time + 0.05 + (i / total) * (cue.end - cue.time)
          const away = (pass - time) * ROUND_SPEED
          if (away > 62 || away < -3) continue
          const p = this.place(cue, i)
          const t = Math.max(0, away) / 62
          this.dummy.position.set(
            p.x + (p.fromX - p.x) * t,
            p.y + (p.fromY - p.y) * t,
            -away,
          )
          this.dummy.lookAt(
            this.dummy.position.x - (p.x - p.fromX) * 0.1,
            this.dummy.position.y - (p.y - p.fromY) * 0.1,
            this.dummy.position.z - 6.2,
          )
          this.dummy.scale.set(1, 1, 5.5)
          this.dummy.updateMatrix()
          this.rounds.setMatrixAt(flying, this.dummy.matrix)
          this.rounds.setColorAt(
            flying,
            this.color
              .copy(this.roundTone)
              .multiplyScalar(2.6 * Math.min(1, Math.max(0, (away + 2) / 9))),
          )
          flying++
        }
      }
    this.rounds.count = flying
    this.rounds.instanceMatrix.needsUpdate = true
    if (this.rounds.instanceColor) this.rounds.instanceColor.needsUpdate = true

    // Kept up long enough, it does not stop throwing sparks between strikes.
    this.power += (state.glow - this.power) * ease(1.5)
    if (this.power > 0.3 && !state.still) {
      this.drift += delta * this.power * 46
      while (this.drift > 1) {
        this.drift--
        this.shower(Math.floor(this.random() * 3), 1, 1.35)
      }
    }
    const s = this.spark
    const cool = Math.exp(-delta * 5)
    for (let i = 0; i < s.life.length; i++) {
      if (s.life[i]! <= 0) continue
      s.life[i]! -= delta
      if (s.life[i]! <= 0) {
        s.x[i * 3 + 1] = -99
        continue
      }
      s.v[i * 3 + 1]! -= 3.4 * delta
      for (let axis = 0; axis < 3; axis++) {
        s.x[i * 3 + axis]! += s.v[i * 3 + axis]! * delta
        s.c[i * 3 + axis]! *= cool
      }
    }
    this.sparks.geometry.getAttribute('position').needsUpdate = true
    this.sparks.geometry.getAttribute('color').needsUpdate = true
  }
  private depth(ahead: number) {
    return NEAR - Math.max(-0.12, ahead) * FLY
  }

  dispose() {
    for (const thing of this.owned) thing.dispose()
  }
}
