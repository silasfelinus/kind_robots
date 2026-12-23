// Herman's eyes: one camera, the place he is in or thinks he is in, the
// triangle in front of him, and the lens it is all remembered through.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { fireSheet } from '../hero/nam/fire'
import type { FireKind, FireSheet } from '../hero/nam/fire'
import type { HallCues } from '../hero/nam/hall'
import type { NamPlace, NightRun, Pose } from '../hero/nam/night'
import { fetchSet } from '../hero/nam/pieces'
import { buildReflections, createKit, seeded } from '../stage/kit'
import type { Kit } from '../stage/kit'
import type { PictureQuality } from '../stage/view'
import { Blasts, loadSheet } from './fire'
import type { SheetTexture } from './fire'
import { Flora } from './flora'
import { Frame } from './frame'
import { buildHall, openHall } from './hall'
import type { HallFiles } from './hall'
import { buildPlace, setFor } from './places'
import type { Place, PlaceId } from './places'

const TIERS: Record<
  PictureQuality,
  {
    ratio: number
    samples: number
    bloom: number
    shadows: boolean
    rain: number
  }
> = {
  high: { ratio: 2, samples: 4, bloom: 1, shadows: true, rain: 1500 },
  medium: { ratio: 1.4, samples: 2, bloom: 0.5, shadows: false, rain: 800 },
  low: { ratio: 1, samples: 0, bloom: 0.5, shadows: false, rain: 400 },
}

const SET_BASE = '/kind-band/nam/set'
/** How long the opening waits for the built hall before it goes on without. */
const HALL_PATIENCE = 8000

const LENS = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    aspect: { value: 1.7 },
    shock: { value: 0 },
    dark: { value: 0 },
    under: { value: 0 },
    heat: { value: 0 },
    breath: { value: 0 },
    slip: { value: 0 },
    shut: { value: 0 },
    memory: { value: 0 },
    gild: { value: 0 },
    low: { value: new THREE.Color() },
    high: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float time, aspect, shock, dark, under, heat, breath, slip, shut, memory, gild;
    uniform vec3 low, high;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    float still(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(still(i), still(i + vec2(1.0, 0.0)), f.x), mix(still(i + vec2(0.0, 1.0)), still(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    void main() {
      vec2 d = vUv - 0.5;
      float r = dot(d, d);
      vec2 uv = vUv;
      // Air over a fire, and the underside of a lake.
      uv.x += heat * 0.0032 * (noise(vec2(vUv.x * 13.0, vUv.y * 17.0 - time * 3.1)) - 0.5) * smoothstep(0.05, 0.6, vUv.y);
      uv += under * 0.0085 * vec2(sin(vUv.y * 17.0 + time * 1.9) + 0.5 * sin(vUv.y * 39.0 - time * 2.7), cos(vUv.x * 14.0 + time * 1.6));
      uv -= d * slip * 0.09;
      vec2 split = d * (r * 0.011 + shock * 0.02 + slip * 0.016);
      vec3 color = vec3(texture2D(tDiffuse, uv + split).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - split).b);
      float smear = shock * 0.05 + slip * 0.08;
      if (smear > 0.002) {
        vec3 sum = color;
        for (int i = 1; i < 8; i++) sum += texture2D(tDiffuse, uv - d * smear * float(i) / 7.0).rgb;
        color = sum / 8.0;
      }
      float light = dot(color, vec3(0.299, 0.587, 0.114));
      // Shadows one way, lights the other, as old film kept them.
      color = color * mix(vec3(1.0), high, light) + low * (1.0 - light) * (1.0 - light);
      color = mix(color, color * color * (3.0 - 2.0 * color), 0.28 + 0.2 * memory);
      color = mix(color, vec3(light) * vec3(1.05, 0.98, 0.9), dark * 0.5 + slip * 0.3);
      vec3 pond = color * mix(vec3(0.42, 0.86, 0.84), vec3(1.0), smoothstep(0.35, 0.8, max(color.r, max(color.g, color.b)))) + vec3(0.0, 0.022, 0.028);
      float rays = noise(vec2(atan(d.x, d.y + 0.9) * 26.0 + time * 0.3, time * 0.4));
      pond += vec3(0.05, 0.12, 0.115) * pow(rays, 3.0) * smoothstep(0.1, 0.9, vUv.y);
      color = mix(color, pond, under);
      color *= 1.0 - r * (0.78 + 1.5 * dark + 0.7 * under + 0.35 * memory);
      // While he keeps time: gold in the lights, and beams round the triangle.
      if (gild > 0.003) {
        float bright = smoothstep(0.12, 0.8, dot(color, vec3(0.299, 0.587, 0.114)));
        color = mix(color, color * vec3(1.2, 1.05, 0.84), gild * bright);
        color = mix(vec3(dot(color, vec3(0.299, 0.587, 0.114))), color, 1.0 + gild * 0.3);
        vec2 e = (d + vec2(0.0, 0.06)) * vec2(aspect, 1.0);
        float far = length(e);
        float beam = pow(noise(vec2(atan(e.x, e.y) * 5.0, time * 0.22)), 2.2);
        color += gild * vec3(0.3, 0.19, 0.075) * beam * smoothstep(0.95, 0.12, far) * smoothstep(0.02, 0.2, far);
      }
      color += breath * vec3(0.085, 0.058, 0.026) * smoothstep(0.62, 0.05, r) * 0.7;
      color += (hash(vUv * vec2(900.0 * aspect, 900.0)) - 0.5) * (0.018 + 0.03 * memory);
      color *= 1.0 - shut;
      gl_FragColor = vec4(color, 1.0);
    }`,
}

const RAIN_VERTEX = /* glsl */ `
  attribute vec3 seed;
  uniform float time;
  uniform vec3 eye;
  varying float vFade;
  void main() {
    vec3 room = vec3(16.0, 9.0, 16.0);
    vec3 p = seed * room;
    p.y = mod(p.y - time * (11.0 + seed.x * 4.0), room.y) - 1.0;
    p.x = mod(p.x - eye.x, room.x) - room.x * 0.5 + eye.x;
    p.z = eye.z - 0.8 - p.z;
    vec4 a = viewMatrix * vec4(p, 1.0);
    vec4 b = viewMatrix * vec4(p + vec3(0.02, 0.42, 0.0), 1.0);
    vec4 at = mix(a, b, position.y + 0.5);
    at.x += position.x * 0.0085 * (1.0 + 0.05 * -at.z);
    vFade = smoothstep(16.0, 3.0, -at.z);
    gl_Position = projectionMatrix * at;
  }`

export type NightFrame = {
  clock: number
  delta: number
  time: number
  beat: number
  lead: number
  night: NightRun | null
  energy: number
  nerve: number
  /** 1 while he has taken a breath and has himself in hand. */
  breath: number
  pose: Pose
  still: boolean
  soft: number
  /** How far up the lights of the place are. The triangle is always lit. */
  house: number
  /** What the show has told the hall to do. */
  hall: HallCues
  /** How brightly the night burns for his keeping time, 0 to 1. */
  glow: number
}

export class NamView {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(58, 1, 0.08, 320)
  private readonly eyes = new THREE.PerspectiveCamera(58, 1, 0.05, 90)
  private readonly kit: Kit
  private readonly reflections: THREE.Texture
  private readonly places = new Map<PlaceId, Place>()
  private flora: Flora | null = null
  private flame: SheetTexture | null = null
  private burst: SheetTexture | null = null
  private blasts: Blasts | null = null
  private readonly frame: Frame
  private readonly rain: THREE.Mesh
  /** Hangs between the place and the triangle, and is only ever dark. */
  private readonly shade: THREE.Mesh<
    THREE.PlaneGeometry,
    THREE.MeshBasicMaterial
  >
  private readonly rainTone: THREE.ShaderMaterial
  private composer: EffectComposer | null = null
  private target: THREE.WebGLRenderTarget | null = null
  private bloom: UnrealBloomPass | null = null
  private lens: ShaderPass | null = null
  private passes: { dispose?(): void }[] = []
  private quality: PictureQuality
  private size = { width: 1, height: 1, ratio: 1 }
  private at: NamPlace = 'hall'
  private seen: NamPlace | null = null
  private cut: {
    to: NamPlace
    back: NamPlace
    age: number
    /** When the picture changes; with no times it is one slow fade. */
    steps: readonly number[]
  } | null = null
  private travel = 0
  private lean = 0
  private low = 0
  private jolt = 0
  private kick = 0
  private shake = 0
  private energy = 0.3
  private breath = 0
  private under = 0
  private gild = 0
  private lift = 0
  private sweep = 0
  private pace = 0
  private readonly random = seeded(3)
  /** The built hall, once it is here and until it has taken its place. */
  private hall: HallFiles | null = null
  private fetching = true
  private closed = false
  /** Whether the hall is the built one, which has lamps of its own. */
  furnished = false

  constructor(renderer: THREE.WebGLRenderer, quality: PictureQuality) {
    this.renderer = renderer
    this.quality = quality
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    this.kit = createKit()
    this.reflections = buildReflections(renderer)
    this.scene.environment = this.reflections
    this.scene.environmentIntensity = 0.12
    this.scene.fog = new THREE.FogExp2(0x000000, 0.02)
    this.scene.background = new THREE.Color(0x000000)
    this.frame = new Frame(this.reflections)
    this.shade = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      }),
    )
    this.shade.position.z = -80
    this.shade.renderOrder = -1
    this.shade.visible = false
    this.frame.scene.add(this.shade)

    const drop = new THREE.InstancedBufferGeometry()
    const card = new THREE.PlaneGeometry(1, 1)
    drop.index = card.index
    drop.setAttribute('position', card.getAttribute('position'))
    const random = seeded(33)
    drop.setAttribute(
      'seed',
      new THREE.InstancedBufferAttribute(
        Float32Array.from({ length: 1500 * 3 }, () => random()),
        3,
      ),
    )
    drop.instanceCount = TIERS[quality].rain
    this.rainTone = new THREE.ShaderMaterial({
      vertexShader: RAIN_VERTEX,
      fragmentShader: /* glsl */ `
        varying float vFade;
        uniform float power;
        void main() { gl_FragColor = vec4(vec3(0.5, 0.62, 0.68) * vFade * power, 1.0); }`,
      uniforms: {
        time: { value: 0 },
        eye: { value: new THREE.Vector3() },
        power: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
    this.rain = new THREE.Mesh(drop, this.rainTone)
    this.rain.frustumCulled = false
    this.rain.renderOrder = 7
    this.scene.add(this.rain)
    this.applyQuality()
    void this.fetchHall()
  }

  private async fetchHall() {
    const files = await fetchSet(SET_BASE, 'hall')
    const hall = files && (await openHall(files))
    this.fetching = false
    if (!this.closed) this.hall = hall
  }
  /** Files that came late take over from the hall made in code, but never in the middle of a piece. */
  private changeHall() {
    const { hall } = this
    const old = this.places.get('hall')
    if (!hall || !old) return
    this.hall = null
    const next = buildHall(hall, this.kit, this.flora!, this.flame!)
    this.furnished = true
    next.group.visible = old.group.visible
    this.scene.remove(old.group)
    old.dispose()
    this.places.set('hall', next)
    this.scene.add(next.group)
    if (!this.seen || setFor(this.seen) !== 'hall') return
    const { seen } = this
    this.seen = null
    this.show(seen)
  }

  /** Builds every place, saying how far along it is; nothing is built mid-song. */
  *prepare(): Generator<number> {
    const sheets: Partial<Record<FireKind, FireSheet>> = {}
    for (const [i, kind] of (['flame', 'blast'] as const).entries()) {
      const work = fireSheet(kind)
      let step = work.next()
      while (!step.done) {
        yield (i + step.value) * 0.17
        step = work.next()
      }
      sheets[kind] = step.value
    }
    this.flame = loadSheet(sheets.flame!)
    this.burst = loadSheet(sheets.blast!)
    this.blasts = new Blasts(this.burst)
    this.scene.add(this.blasts.group)
    this.flora = new Flora()
    yield 0.4
    const ids = ['jungle', 'marsh', 'village', 'perimeter', 'hall'] as const
    for (const [i, id] of ids.entries()) {
      const until = performance.now() + HALL_PATIENCE
      while (id === 'hall' && this.fetching && performance.now() < until)
        yield 0.88
      const built = id === 'hall' && this.hall
      const place = built
        ? buildHall(built, this.kit, this.flora, this.flame)
        : buildPlace(id, this.kit, this.flora, this.flame)
      if (built) {
        this.hall = null
        this.furnished = true
      }
      this.places.set(id, place)
      this.scene.add(place.group)
      for (const other of this.places.values())
        other.group.visible = other === place
      this.applyShadows()
      this.renderer.compile(this.scene, this.camera)
      yield 0.4 + (0.6 * (i + 1)) / ids.length
    }
    this.renderer.compile(this.frame.scene, this.eyes)
    this.show(this.at)
  }

  /** What is in front of him this instant. */
  private show(place: NamPlace) {
    if (this.seen === place) return
    const id = setFor(place)
    const next = this.places.get(id)
    if (!next) return
    for (const [key, other] of this.places) other.group.visible = key === id
    next.enter(place)
    this.seen = place
    this.frame.setPlace(place)
    const fog = this.scene.fog as THREE.FogExp2
    fog.color.set(next.look.fog)
    fog.density = next.look.dense
    ;(this.scene.background as THREE.Color).set(next.look.fog)
    this.renderer.toneMappingExposure = next.look.exposure
  }
  private get here(): Place | undefined {
    return this.places.get(setFor(this.seen ?? this.at))
  }

  /** Memory does not dissolve, it cuts: there, back, there again, and gone. */
  goTo(place: NamPlace, steps: readonly number[] | 'now') {
    if (steps === 'now' || !this.seen) {
      this.cut = null
      this.at = place
      this.show(place)
      return
    }
    if (place === this.at) return
    this.cut = { to: place, back: this.at, age: 0, steps }
    this.at = place
  }
  /** A single blink of somewhere else. */
  glimpse(place: NamPlace, steps: readonly number[] = [0.02, 0.2]) {
    if (this.cut) return
    this.cut = { to: place, back: this.at, age: 0, steps }
  }
  private stepCut(delta: number) {
    const { cut } = this
    if (!cut) return { slip: 0, shut: 0 }
    cut.age += delta
    if (!cut.steps.length) {
      // The gentle way: the lights go down, and come up somewhere else.
      const t = cut.age / 1.1
      if (t > 0.5) this.show(cut.to)
      if (t >= 1) this.cut = null
      return { slip: 0, shut: Math.max(0, 1 - Math.abs(t - 0.5) * 2.2) }
    }
    const passed = cut.steps.filter((step) => cut.age >= step).length
    const there = passed % 2 === 1
    this.show(there ? cut.to : cut.back)
    const last = cut.steps[Math.max(0, passed - 1)]!
    const slip = Math.exp(-(cut.age - last) * 9)
    if (passed === cut.steps.length && cut.age > last + 0.4) this.cut = null
    return { slip, shut: 0 }
  }

  // ------------------------------------------------------------- moments
  strike(
    lane: number,
    kind: 'perfect' | 'good' | 'roll' | 'stray',
    glow = false,
  ) {
    this.frame.strike(lane, kind)
    if (kind === 'stray') return
    const strength = kind === 'perfect' ? 1 : kind === 'good' ? 0.7 : 0.5
    this.kick = Math.min(1, this.kick + 0.3 * strength)
    this.here?.struck?.(lane, strength, glow)
  }
  /** One step brighter. `glow` leaves out the light and keeps the sparks. */
  surge(step: number, glow: boolean) {
    this.frame.surge(step)
    if (!glow) this.lift = 0.25 + step * 0.08
  }
  flinch() {
    this.jolt = 1
  }
  flare(glow: boolean) {
    this.here?.sendUp?.(glow)
  }
  blast(side: number, near: number, glow = false) {
    const { here } = this
    if (!here || !this.blasts) return
    const { at, size } = here.landing(side, near)
    const finale = this.seen === 'finale'
    this.blasts.go(at, size, finale ? 1 : 0, 0.5 + near, glow)
    here.lightUp?.((0.3 + near * 0.7) * (glow ? 0.15 : 1))
    this.shake = Math.max(this.shake, 0.25 + near * 0.75)
  }
  sidePoint(lane: number) {
    return this.frame.sidePoint(lane, this.eyes)
  }

  // ------------------------------------------------------------- picture
  setQuality(quality: PictureQuality) {
    if (quality === this.quality) return
    this.quality = quality
    ;(this.rain.geometry as THREE.InstancedBufferGeometry).instanceCount =
      TIERS[quality].rain
    this.applyShadows()
    this.applyQuality()
    this.resize(this.size.width, this.size.height, this.size.ratio)
  }
  private applyShadows() {
    const { shadows } = TIERS[this.quality]
    for (const place of this.places.values())
      place.group.traverse((node) => {
        const light = node as THREE.DirectionalLight
        if (light.isDirectionalLight && light.userData.casts !== false) {
          light.userData.casts ??= light.castShadow
          light.castShadow = shadows && !!light.userData.casts
        }
      })
  }
  private applyQuality() {
    const tier = TIERS[this.quality]
    this.disposePost()
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: tier.samples,
    })
    const composer = new EffectComposer(this.renderer, this.target)
    const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.55, 1)
    const setSize = bloom.setSize.bind(bloom)
    bloom.setSize = (w: number, h: number) =>
      setSize(w * tier.bloom, h * tier.bloom)
    const world = new RenderPass(this.scene, this.camera)
    const hands = new RenderPass(this.frame.scene, this.eyes)
    hands.clear = false
    hands.clearDepth = true
    const output = new OutputPass()
    const lens = new ShaderPass(LENS)
    for (const pass of [world, hands, bloom, output, lens])
      composer.addPass(pass)
    this.composer = composer
    this.bloom = bloom
    this.lens = lens
    this.passes = [bloom, output, lens]
  }
  private disposePost() {
    for (const pass of this.passes) pass.dispose?.()
    this.composer?.dispose()
    this.target?.dispose()
    this.composer = null
  }
  resize(width: number, height: number, devicePixelRatio: number) {
    this.size = { width, height, ratio: devicePixelRatio }
    const ratio = Math.min(TIERS[this.quality].ratio, devicePixelRatio)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.composer?.setPixelRatio(ratio)
    this.composer?.setSize(width, height)
    const aspect = width / Math.max(1, height)
    for (const camera of [this.camera, this.eyes]) {
      camera.aspect = aspect
      camera.fov = aspect < 0.62 ? 78 : aspect < 1 ? 68 : 58
      camera.updateProjectionMatrix()
    }
    if (this.lens) this.lens.uniforms.aspect!.value = aspect
  }

  draw(frame: NightFrame) {
    const { delta, still, soft, clock } = frame
    if (this.hall && !frame.night) this.changeHall()
    const ease = (rate: number) => 1 - Math.exp(-rate * delta)
    const { slip, shut } = this.stepCut(delta)
    const { here } = this
    if (!here || !this.composer) return
    const { look } = here
    const marsh = this.seen === 'marsh'

    this.gild += (frame.glow * soft - this.gild) * ease(0.9)
    this.lift *= Math.exp(-delta * 1.7)
    const wanted = Math.min(1.2, frame.energy + frame.glow * 0.3)
    this.energy += (wanted - this.energy) * ease(1.8)
    this.breath += (frame.breath - this.breath) * ease(3)
    this.lean += (frame.pose.lean - this.lean) * ease(13)
    this.low += ((frame.pose.low ? 1 : 0) - this.low) * ease(marsh ? 7 : 13)
    this.jolt *= Math.exp(-delta * 2.6)
    this.kick *= Math.exp(-delta * 8)
    this.shake *= Math.exp(-delta * 3.2)
    this.pace += (look.speed - this.pace) * ease(2)
    // A slow breath takes the world with it.
    this.travel += this.pace * delta * (1 - this.breath * 0.35)

    const sinking = frame.night?.next(frame.time, 1.6)
    const lit =
      sinking?.move === 'under'
        ? Math.min(1, Math.max(0, 1 - (sinking.time - frame.time) / 1.6))
        : 0
    this.sweep += (lit - this.sweep) * ease(lit > this.sweep ? 5 : 2.4)

    const phase = frame.beat - Math.floor(frame.beat)
    const pulse = still ? 0.3 : Math.exp(-phase * 4)
    const stride = still || this.pace < 1 ? 0 : 1
    const step = clock * 8.6
    const jitter = still ? 0 : this.shake * 0.05 + this.jolt * 0.045
    const x =
      this.lean * 0.92 +
      stride * Math.sin(step / 2) * 0.035 +
      (this.random() - 0.5) * jitter
    const down = this.low * (marsh ? 0.86 : 0.78)
    const y =
      look.eye -
      down +
      stride * Math.abs(Math.sin(step / 2)) * 0.05 +
      (this.random() - 0.5) * jitter -
      this.kick * 0.006 * (still ? 0 : 1) +
      (marsh && !still ? Math.sin(clock * 0.9) * 0.025 : 0)
    this.camera.position.set(x, y, 0)
    this.camera.rotation.set(
      look.pitch +
        (marsh ? this.low * 0.42 : this.low * 0.05) +
        (still ? 0 : this.jolt * 0.05 * Math.sin(clock * 34)),
      -this.lean * 0.05,
      -this.lean * 0.085 +
        (still ? 0 : this.jolt * 0.06 * Math.sin(clock * 27)),
      'YXZ',
    )
    const wet = marsh && y < 0.02 ? 1 : 0
    this.under += (wet - this.under) * ease(16)

    // A glimpse of the hall is of the hall as it was.
    here.stage?.(this.seen === this.at ? frame.hall : {})
    here.update({
      clock,
      delta,
      beat: frame.beat,
      pulse,
      energy: this.energy,
      travel: this.travel,
      still,
      soft,
      sweep: this.sweep,
    })
    this.blasts?.update(delta, this.pace * delta, soft)
    this.frame.update({
      clock,
      delta,
      time: frame.time,
      lead: frame.lead,
      night: frame.night,
      pulse,
      breath: this.breath,
      nerve: frame.nerve,
      glow: frame.glow,
      still,
      offset: new THREE.Vector3(this.lean * 0.92, -down, 0),
    })
    this.shade.visible = frame.house < 0.999
    this.shade.material.opacity = 1 - frame.house
    this.flora!.wind.value = still ? 0 : clock
    this.flora!.gust.value =
      0.7 + this.energy * 0.8 + this.shake * 2.2 * (still ? 0 : 1)
    this.rain.visible = look.rain > 0 && this.under < 0.5
    this.rainTone.uniforms.power!.value = look.rain * 0.34
    this.rainTone.uniforms.time!.value = clock
    this.rainTone.uniforms.eye!.value.copy(this.camera.position)

    this.scene.environmentIntensity =
      setFor(this.seen!) === 'hall' ? 0.34 : 0.05
    if (this.bloom)
      this.bloom.strength =
        look.bloom * (0.75 + 0.35 * this.energy) +
        0.04 * this.breath +
        0.16 * this.gild +
        0.2 * this.lift
    if (this.lens) {
      const u = this.lens.uniforms
      u.time!.value = still ? 0 : clock % 20
      u.shock!.value = still ? 0 : this.jolt + this.shake * 0.25
      u.dark!.value = Math.max(0, 0.55 - frame.nerve) * 1.2 * (1 - this.breath)
      u.under!.value = this.under
      u.heat!.value = still ? 0 : look.heat
      u.breath!.value = this.breath
      u.gild!.value = Math.min(1.1, this.gild + this.lift)
      u.slip!.value = slip * (still ? 0.3 : 1)
      u.shut!.value = shut
      u.memory!.value =
        this.seen !== 'finale' && setFor(this.seen!) === 'hall' ? 0 : 0.6
      u.low!.value.copy(look.low)
      u.high!.value.copy(look.high)
    }
    this.composer.render()
  }

  dispose() {
    this.closed = true
    this.disposePost()
    for (const place of this.places.values()) place.dispose()
    this.blasts?.dispose()
    this.flora?.dispose()
    this.flame?.texture.dispose()
    this.burst?.texture.dispose()
    this.shade.geometry.dispose()
    this.shade.material.dispose()
    this.frame.dispose()
    this.rain.geometry.dispose()
    this.rainTone.dispose()
    this.reflections.dispose()
    this.kit.dispose()
  }
}
