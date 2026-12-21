// The show: theatre, crowd, soloist, runway, light and lens put together and
// driven by one state a frame. One fixed seat in the house; the camera only
// leans a little with the music.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { HERO_INSTRUMENTS } from '../hero/instruments'
import type { HeroInstrumentId } from '../hero/instruments'
import type { HeroRun } from '../hero/run'
import { buildReflections, createKit } from './kit'
import type { Kit } from './kit'
import { STAGE_Y, STAGE_Z, Theatre } from './theatre'
import { Performer } from './performer'
import { Crowd } from './crowd'
import { LANE_WIDTH, laneX, Runway } from './runway'
import { Effects } from './effects'
import { paletteFor } from './palette'
import type { ShowPalette } from './palette'

export type PictureQuality = 'high' | 'medium' | 'low'

const TIERS: Record<
  PictureQuality,
  {
    ratio: number
    samples: number
    bloom: number
    shadows: number
    crowd: number
    beams: number
    sparks: number
    confetti: number
  }
> = {
  high: {
    ratio: 2,
    samples: 4,
    bloom: 1,
    shadows: 2048,
    crowd: 640,
    beams: 9,
    sparks: 700,
    confetti: 420,
  },
  medium: {
    ratio: 1.5,
    samples: 2,
    bloom: 0.5,
    shadows: 1024,
    crowd: 420,
    beams: 6,
    sparks: 400,
    confetti: 240,
  },
  low: {
    ratio: 1,
    samples: 0,
    bloom: 0.5,
    shadows: 0,
    crowd: 240,
    beams: 4,
    sparks: 220,
    confetti: 120,
  },
}

/** The last glass the light passes: vignette, a breath of grain, colour at the edges when it gets glorious. */
const LENS = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    glory: { value: 0 },
    dark: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float glory;
    uniform float dark;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main() {
      vec2 d = vUv - 0.5;
      float r = dot(d, d);
      vec2 shift = d * r * (0.008 + 0.012 * glory);
      vec3 color = vec3(texture2D(tDiffuse, vUv + shift).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - shift).b);
      color *= 1.0 - r * (0.85 + 0.9 * dark);
      color = mix(color, color * color * (3.0 - 2.0 * color), 0.35);
      color += (hash(vUv * 900.0) - 0.5) * 0.018;
      gl_FragColor = vec4(color, 1.0);
    }`,
}

export type ShowFrame = {
  /** Seconds since the page opened, and since the last frame. */
  clock: number
  delta: number
  /** Song time as heard, and the beat it falls on. */
  time: number
  beat: number
  /** Seconds a note is in view before it lands. */
  lead: number
  bars: readonly number[]
  run: HeroRun | null
  /** How big this part of the song is, 0 to 1. */
  energy: number
  mood: number
  /** 1 while Grandeur is unleashed. */
  glory: number
  /** The hush before the one note, 0 to 1. */
  dark: number
  waiting: boolean
  still: boolean
  /** Where the camera sits: at the runway, or back in the house for menus. */
  seat: 'play' | 'house'
}

export class ShowView {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80)
  private readonly kit: Kit
  private readonly theatre: Theatre
  private readonly performer: Performer
  private readonly runway: Runway
  private crowd: Crowd
  private effects: Effects
  private composer: EffectComposer | null = null
  private target: THREE.WebGLRenderTarget | null = null
  private bloom: UnrealBloomPass | null = null
  private lens: ShaderPass | null = null
  private passes: { dispose?(): void }[] = []
  private readonly key: THREE.SpotLight
  private readonly rims: THREE.SpotLight[] = []
  private readonly fill: THREE.HemisphereLight
  private readonly footlight: THREE.PointLight
  private readonly strikeLight: THREE.PointLight
  private readonly follow: THREE.SpotLight
  private readonly houseLights: THREE.PointLight[] = []
  private readonly reflections: THREE.Texture
  private quality: PictureQuality
  private size = { width: 1, height: 1, ratio: 1 }
  private palette: ShowPalette = paletteFor('')
  private instrument: HeroInstrumentId = 'triangle'
  private energy = 0.3
  private glory = 0
  private dark = 0
  private kick = 0
  private seat = 1

  constructor(renderer: THREE.WebGLRenderer, quality: PictureQuality = 'high') {
    this.renderer = renderer
    this.quality = quality
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    this.reflections = buildReflections(renderer)
    this.scene.environment = this.reflections
    this.scene.environmentIntensity = 0.5
    this.scene.fog = new THREE.FogExp2(0x120810, 0.012)
    this.kit = createKit()
    this.theatre = new Theatre(this.kit)
    this.performer = new Performer(this.kit)
    this.performer.group.position.set(0, STAGE_Y, STAGE_Z - 2)
    this.performer.group.scale.setScalar(1.9)
    this.runway = new Runway(this.kit)
    const tier = TIERS[quality]
    this.crowd = new Crowd(tier.crowd)
    this.effects = new Effects(tier)
    this.scene.add(
      this.theatre.group,
      this.performer.group,
      this.runway.group,
      this.crowd.group,
      this.effects.group,
    )

    // Lamps aim at the heart, not the shoes.
    const heart = new THREE.Object3D()
    heart.position.set(0, STAGE_Y + 4.2, STAGE_Z - 2)
    this.scene.add(heart)
    this.fill = new THREE.HemisphereLight(0xffd9b0, 0x2a1020, 0.5)
    this.key = new THREE.SpotLight(0xffffff, 700, 40, 0.3, 0.55, 1.7)
    this.key.position.set(3.5, 13, -4)
    this.key.target = heart
    this.key.castShadow = true
    this.key.shadow.bias = -0.0006
    this.key.shadow.normalBias = 0.03
    this.follow = new THREE.SpotLight(0xffffff, 0, 40, 0.2, 0.3, 1.5)
    this.follow.position.set(1.5, 10, 2)
    this.follow.target = heart
    for (const side of [-1, 1]) {
      const rim = new THREE.SpotLight(0xffffff, 420, 34, 0.6, 0.8, 1.7)
      rim.position.set(side * 8.5, 10, -20)
      rim.target = heart
      this.rims.push(rim)
    }
    this.footlight = new THREE.PointLight(0xffa04a, 26, 14, 1.8)
    this.footlight.position.set(0, 0.9, STAGE_Z + 1.6)
    this.strikeLight = new THREE.PointLight(0xffffff, 0, 9, 1.8)
    this.strikeLight.position.set(0, 0.9, 0.4)
    for (const side of [-1, 1])
      for (const z of [-4, -12]) {
        const lamp = new THREE.PointLight(0xffb765, 60, 13, 1.6)
        lamp.position.set(side * 8.6, 6.4, z)
        this.houseLights.push(lamp)
        this.scene.add(lamp)
      }
    this.scene.add(
      this.fill,
      this.key,
      this.follow,
      ...this.rims,
      this.footlight,
      this.strikeLight,
    )
    this.applyQuality()
    this.setShow('triangle', '', [0, 1, 2])
  }

  setShow(
    instrument: HeroInstrumentId,
    songId: string,
    lanes: readonly number[],
  ) {
    this.instrument = instrument
    this.palette = paletteFor(songId)
    const colors = HERO_INSTRUMENTS[instrument].lanes.map((lane) => lane.color)
    this.performer.setInstrument(instrument)
    this.theatre.setInstrument(instrument)
    this.theatre.setPalette(this.palette, colors)
    this.runway.setInstrument(instrument)
    this.runway.setColors(colors, this.palette.inner)
    this.runway.setLanes(lanes)
    this.dressEffects()
    this.key.color.set(this.palette.key)
    this.rims[0]!.color.set(this.palette.a)
    this.rims[1]!.color.set(this.palette.b)
    ;(this.scene.fog as THREE.FogExp2).color.set(this.palette.haze)
    this.scene.background = new THREE.Color(this.palette.haze)
  }
  private dressEffects() {
    this.effects.setShape(this.instrument !== 'triangle')
    this.effects.setPalette(this.palette)
    this.crowd.setColors(this.palette.a, this.palette.b, this.palette.haze)
  }

  // ------------------------------------------------------------- moments
  /** `sounding` is the part of the instrument the soloist reaches for. */
  strike(
    lane: number,
    judgement: 'perfect' | 'good' | 'roll' | 'stray',
    sounding = lane,
  ) {
    const good = judgement !== 'stray'
    this.runway.strike(lane, good)
    this.performer.strike(sounding)
    if (!good) return
    const strength =
      judgement === 'perfect' ? 1 : judgement === 'good' ? 0.62 : 0.4
    const hex =
      HERO_INSTRUMENTS[this.instrument].lanes[lane]?.color ?? '#ffffff'
    this.effects.hit(lane, hex, strength, this.glory)
    this.theatre.hit(sounding, strength)
    if (strength > 0.9) this.effects.toll(hex, 0.45 + this.energy * 0.5)
    this.kick = Math.min(1, this.kick + 0.35 * strength)
    this.strikeLight.color.set(hex)
    this.strikeLight.position.x = (lane - 1) * LANE_WIDTH
    this.strikeLight.intensity = 16 * strength
  }
  miss() {
    this.performer.miss()
  }
  celebrate(size: 'streak' | 'glory' | 'finale') {
    this.effects.shower(size === 'streak' ? 0.25 : size === 'glory' ? 0.55 : 1)
    this.effects.flare(size === 'streak' ? 0.6 : 1)
    this.kick = 1
  }
  flare(strength: number) {
    this.effects.flare(strength)
  }

  // ------------------------------------------------------------- picture
  setQuality(quality: PictureQuality) {
    if (quality === this.quality) return
    this.quality = quality
    const tier = TIERS[quality]
    for (const part of [this.crowd, this.effects]) {
      this.scene.remove(part.group)
      part.dispose()
    }
    this.crowd = new Crowd(tier.crowd)
    this.effects = new Effects(tier)
    this.scene.add(this.crowd.group, this.effects.group)
    this.dressEffects()
    this.applyQuality()
    this.resize(this.size.width, this.size.height, this.size.ratio)
  }
  get pictureQuality() {
    return this.quality
  }
  private applyQuality() {
    const tier = TIERS[this.quality]
    this.key.castShadow = tier.shadows > 0
    this.key.shadow.map?.dispose()
    this.key.shadow.map = null
    this.key.shadow.mapSize.setScalar(tier.shadows || 512)
    this.disposePost()
    const target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: tier.samples,
    })
    const composer = new EffectComposer(this.renderer, target)
    const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.5, 1.05)
    const setSize = bloom.setSize.bind(bloom)
    bloom.setSize = (w: number, h: number) =>
      setSize(
        Math.max(4, Math.round(w * tier.bloom)),
        Math.max(4, Math.round(h * tier.bloom)),
      )
    const output = new OutputPass()
    const lens = new ShaderPass(LENS)
    for (const pass of [
      new RenderPass(this.scene, this.camera),
      bloom,
      output,
      lens,
    ])
      composer.addPass(pass)
    this.composer = composer
    this.target = target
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
    this.camera.aspect = width / Math.max(1, height)
    this.aim(0, 0)
  }

  /** Where a lane's strike pad sits on screen, as fractions of the picture. */
  lanePoint(lane: number): { x: number; y: number } {
    const at = new THREE.Vector3(laneX(lane), 0.1, 0.5).project(this.camera)
    return { x: (at.x + 1) / 2, y: (1 - at.y) / 2 }
  }

  /** Frames the whole runway width on a phone and the whole theatre on a desk. */
  private aim(lean: number, bob: number) {
    const aspect = this.camera.aspect
    const tall = Math.min(1, Math.max(0, (1.25 - aspect) / 0.75))
    const back = this.seat
    const eye = new THREE.Vector3(
      lean,
      3.7 + tall * 1.5 + back * 0.9 + bob,
      5.9 + tall * 1.7 + back * 2,
    )
    const look = new THREE.Vector3(
      lean * 0.4,
      1.75 - tall * 0.75 + back * 2.4,
      -9 + tall * 1.4,
    )
    this.camera.position.copy(eye)
    this.camera.lookAt(look)
    // Wide enough for three lanes at the strike line, and never fish-eyed.
    const distance = eye.distanceTo(new THREE.Vector3(0, 0, 0.6))
    const across = 2 * Math.atan(((LANE_WIDTH * 3) / 2 + 0.42) / distance)
    const forWidth = 2 * Math.atan(Math.tan(across / 2) / aspect)
    this.camera.fov = THREE.MathUtils.clamp(
      THREE.MathUtils.radToDeg(Math.max(forWidth, 0)),
      54,
      78,
    )
    this.camera.updateProjectionMatrix()
  }

  draw(frame: ShowFrame) {
    const { delta, still } = frame
    const ease = (rate: number) => 1 - Math.exp(-rate * delta)
    this.energy += (frame.energy - this.energy) * ease(1.6)
    this.glory += (frame.glory - this.glory) * ease(4)
    this.dark +=
      (frame.dark - this.dark) * ease(frame.dark > this.dark ? 1.2 : 9)
    this.kick *= Math.exp(-delta * 6)
    this.seat += ((frame.seat === 'house' ? 1 : 0) - this.seat) * ease(2.2)
    const phase = frame.beat - Math.floor(frame.beat)
    const pulse = still ? 0.3 : Math.exp(-phase * 4.2)
    const light = 1 - this.dark
    const show = {
      time: frame.clock,
      delta,
      beat: frame.beat,
      pulse,
      energy: this.energy * light,
      glory: this.glory,
      mood: frame.mood,
      still,
      dark: this.dark,
      waiting: frame.waiting,
    }
    this.theatre.update(show)
    this.performer.update(show)
    this.crowd.setLights(this.dark)
    this.crowd.update(show)
    this.effects.update(show)
    this.runway.update({
      ...show,
      run: frame.run,
      time: frame.time,
      clock: frame.clock,
      lead: frame.lead,
      bars: frame.bars,
    })

    this.key.intensity =
      (170 + 130 * this.energy + 200 * this.glory) * (0.12 + 0.88 * light)
    this.follow.intensity = 1300 * this.dark
    this.rims.forEach(
      (rim) =>
        (rim.intensity =
          (160 + 260 * this.energy + 160 * pulse * this.energy) *
          (0.1 + 0.9 * light)),
    )
    this.fill.intensity = (0.32 + 0.36 * this.energy) * (0.15 + 0.85 * light)
    this.scene.environmentIntensity =
      (0.34 + 0.3 * this.energy + 0.12 * this.glory) * (0.12 + 0.88 * light)
    this.footlight.intensity = (18 + 18 * this.energy) * light
    for (const lamp of this.houseLights)
      lamp.intensity =
        (30 + 22 * this.energy + 14 * this.glory) * (0.1 + 0.9 * light)
    this.strikeLight.intensity *= Math.exp(-delta * 9)
    if (this.bloom)
      this.bloom.strength = 0.28 + 0.1 * this.energy + 0.06 * this.glory
    if (this.lens) {
      this.lens.uniforms.time!.value = still ? 0 : frame.clock % 10
      this.lens.uniforms.glory!.value = still
        ? 0
        : this.glory + this.kick * 0.25
      this.lens.uniforms.dark!.value = this.dark
    }
    this.aim(
      still ? 0 : Math.sin((frame.beat * Math.PI) / 8) * 0.1 * this.energy,
      still ? 0 : -this.kick * 0.035,
    )
    this.composer!.render()
  }

  dispose() {
    this.disposePost()
    this.theatre.dispose()
    this.performer.dispose()
    this.runway.dispose()
    this.crowd.dispose()
    this.effects.dispose()
    this.reflections.dispose()
    this.kit.dispose()
  }
}
