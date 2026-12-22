// Where the music takes him: the hall, the treeline, the marsh, the village,
// the edge of the light. Each is a set with its own sky, air and lamps. There
// is nobody in any of them. That is the point of all of them.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { plainLight } from '../hero/nam/hall'
import type { HallCues } from '../hero/nam/hall'
import type { NamPlace } from '../hero/nam/night'
import { canvasTexture, seeded } from '../stage/kit'
import type { Kit } from '../stage/kit'
import { Flames, Motes } from './fire'
import type { FlameSpot, SheetTexture } from './fire'
import type { Flora, Spot } from './flora'

export type PlaceFrame = {
  clock: number
  delta: number
  beat: number
  pulse: number
  energy: number
  /** Metres run since the place began. */
  travel: number
  still: boolean
  /** 1 is full flashes, less is gentler. */
  soft: number
  /** 0 to 1, how much of a searchlight is on him. */
  sweep: number
}

export type Look = {
  fog: number
  dense: number
  /** Eye height, and how far the head is tipped back. */
  eye: number
  pitch: number
  /** Metres a second. */
  speed: number
  exposure: number
  bloom: number
  /** Colour poured into the shadows and the lights, film style. */
  low: THREE.Color
  high: THREE.Color
  rain: number
  heat: number
}

export interface Place {
  readonly group: THREE.Group
  readonly look: Look
  enter(place: NamPlace): void
  update(frame: PlaceFrame): void
  /** Where a shell lands. */
  landing(side: number, near: number): { at: THREE.Vector3; size: number }
  struck?(lane: number, strength: number, glow: boolean): void
  lightUp?(strength: number): void
  /** One goes up; a `glow` comes up slowly and not as far. */
  sendUp?(glow: boolean): void
  /** Turns something in the hall up or down, 0 to 1. */
  stage?(cues: HallCues): void
  dispose(): void
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

// ------------------------------------------------------------------ sky

const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  uniform vec3 top;
  uniform vec3 low;
  uniform vec3 glow;
  uniform vec3 glowWay;
  uniform vec3 moonWay;
  uniform float moon;
  uniform float cloud;
  uniform float time;
  uniform float flash;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float drift(vec2 p) {
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 5; i++) { sum += noise(p) * size; p = p * 2.03 + 7.1; size *= 0.5; }
    return sum;
  }
  void main() {
    vec3 way = normalize(vWay);
    float up = max(0.0, way.y);
    vec3 color = mix(low, top, pow(up, 0.55));
    float near = max(0.0, dot(normalize(vec3(way.x, way.y * 1.6, way.z)), glowWay));
    color += glow * (pow(near, 6.0) * 0.9 + pow(near, 2.0) * 0.22) * (1.0 - up * 0.6);
    vec2 sheet = way.xz / (up + 0.16) * 1.1 + time * 0.012;
    float cover = smoothstep(0.42, 0.78, drift(sheet)) * cloud * smoothstep(0.0, 0.12, up);
    float toMoon = max(0.0, dot(way, moonWay));
    float thin = drift(sheet * 2.0 + 3.0);
    vec3 cloudTone = mix(low, top, 0.4) * 1.5 + glow * (0.22 + 0.5 * pow(near, 3.0)) * thin + vec3(0.55, 0.65, 0.8) * moon * pow(toMoon, 24.0) * thin;
    color = mix(color, cloudTone, cover * 0.85);
    float disc = smoothstep(0.99925, 0.99945, toMoon);
    color += vec3(1.0, 0.97, 0.88) * moon * (disc * 2.2 * (1.0 - cover * 0.9) + pow(toMoon, 220.0) * 0.4 + pow(toMoon, 14.0) * 0.07);
    float star = step(0.9977, hash(floor(way.xz / (up + 0.3) * 190.0)));
    color += star * (1.0 - cover) * moon * smoothstep(0.08, 0.5, up) * 0.55;
    color += glow * flash * (0.3 + cover);
    gl_FragColor = vec4(color, 1.0);
  }`

class Sky {
  readonly mesh: THREE.Mesh
  readonly material: THREE.ShaderMaterial
  constructor(options: {
    top: number
    low: number
    glow: number
    glowPower?: number
    glowWay?: THREE.Vector3
    moon?: number
    moonWay?: THREE.Vector3
    cloud?: number
  }) {
    this.material = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vWay;
        void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        top: { value: new THREE.Color(options.top) },
        low: { value: new THREE.Color(options.low) },
        glow: {
          value: new THREE.Color(options.glow).multiplyScalar(
            options.glowPower ?? 1,
          ),
        },
        glowWay: {
          value: (options.glowWay ?? V(0, 0.05, -1)).clone().normalize(),
        },
        moonWay: {
          value: (options.moonWay ?? V(0.35, 0.5, -1)).clone().normalize(),
        },
        moon: { value: options.moon ?? 0 },
        cloud: { value: options.cloud ?? 0.6 },
        time: { value: 0 },
        flash: { value: 0 },
      },
      side: THREE.BackSide,
      depthWrite: false,
    })
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(150, 32, 20),
      this.material,
    )
    this.mesh.renderOrder = -2
    this.mesh.frustumCulled = false
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}

/** The forest all round, too far off to walk to. */
export function treeWall(
  flora: Flora,
  radius: number,
  height: number,
  color: number,
  turn = 0,
) {
  const geometry = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    48,
    1,
    true,
  )
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++)
    uv.setX(i, uv.getX(i) * Math.round(radius / 11))
  geometry.translate(0, height / 2 - 1.2, 0)
  const material = new THREE.MeshBasicMaterial({
    map: flora.wall,
    alphaTest: 0.35,
    side: THREE.BackSide,
    color,
    fog: false,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.y = turn
  mesh.renderOrder = -1
  return { mesh, material }
}

/** Ground and everything on it, laid end to end and run past for ever. */
class Belt {
  readonly group = new THREE.Group()
  private readonly copies: THREE.Object3D[] = []
  readonly length: number
  constructor(length: number, copies: number, build: () => THREE.Object3D) {
    this.length = length
    const first = build()
    for (let i = 0; i < copies; i++) {
      const copy = i ? first.clone() : first
      this.copies.push(copy)
      this.group.add(copy)
    }
  }
  run(travel: number) {
    const along = travel % this.length
    this.copies.forEach((copy, i) => {
      copy.position.z = along - (i - 1) * this.length
    })
  }
}

function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  tones: readonly string[],
  count: number,
  size: readonly [number, number],
  seed: number,
) {
  const random = seeded(seed)
  for (let i = 0; i < count; i++) {
    const x = random() * w
    const y = random() * h
    const r = size[0] + random() ** 2 * (size[1] - size[0])
    g.fillStyle = tones[Math.floor(random() * tones.length)]!
    const turn = random() * 3
    const flat = 0.35 + random() * 0.5
    for (const dx of [-w, 0, w])
      for (const dy of [-h, 0, h]) {
        if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r)
          continue
        g.beginPath()
        g.ellipse(x + dx, y + dy, r, r * flat, turn, 0, Math.PI * 2)
        g.fill()
      }
  }
}

function groundTexture(kind: 'mud' | 'forest') {
  const texture = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = kind === 'mud' ? '#4a3a2a' : '#2c2a1b'
    g.fillRect(0, 0, w, h)
    if (kind === 'mud') {
      speckle(
        g,
        w,
        h,
        ['#57462f', '#3d2f21', '#65523a', '#352a1f'],
        700,
        [4, 46],
        3,
      )
      speckle(g, w, h, ['#6d5a40', '#2c221a', '#7b684b'], 1600, [1, 5], 4)
      speckle(g, w, h, ['#4c5230', '#5b6238'], 160, [2, 10], 6)
    } else {
      speckle(
        g,
        w,
        h,
        ['#37331f', '#232417', '#40391f', '#2f3a1e'],
        700,
        [4, 40],
        5,
      )
      speckle(
        g,
        w,
        h,
        ['#4f4526', '#1b1c12', '#5e4b28', '#3f4a24'],
        2600,
        [2, 9],
        8,
      )
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

/** Rolling ground with a trodden way down the middle. */
function groundGeometry(width: number, length: number, rough: number) {
  const geometry = new THREE.PlaneGeometry(width, length, 48, 32)
  geometry.rotateX(-Math.PI / 2)
  const p = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    // Whole waves in a length, so one piece meets the next.
    const k = (Math.PI * 2) / length
    const off = Math.min(1, Math.max(0, (Math.abs(x) - 1.6) / 4))
    p.setY(
      i,
      off *
        rough *
        (0.55 +
          0.5 * Math.sin(z * k * 3 + x * 0.6) +
          0.35 * Math.sin(z * k * 7 - x * 0.9)),
    )
    uv.setXY(i, x / 5, z / (length / Math.round(length / 5)))
  }
  geometry.computeVertexNormals()
  return geometry
}

export class Owned {
  protected readonly owned: { dispose(): void }[] = []
  protected keep<T extends { dispose(): void }>(thing: T): T {
    this.owned.push(thing)
    return thing
  }
  dispose() {
    for (const thing of this.owned) thing.dispose()
  }
}

// ---------------------------------------------------------------- the hall

/** One edge of a balcony: down one side, round the back, up the other. */
function balconyPath(out: number): THREE.Vector3[] {
  const half = 10.6 + out
  const points: THREE.Vector3[] = []
  for (let i = 0; i <= 10; i++) points.push(V(-half, 0, -3 - i * 1.7))
  for (let i = 1; i < 28; i++) {
    const a = Math.PI + (i / 28) * Math.PI
    points.push(V(Math.cos(a) * half, 0, -20 + Math.sin(a) * half * 0.78))
  }
  for (let i = 10; i >= 0; i--) points.push(V(half, 0, -3 - i * 1.7))
  return points
}

function ribbon(
  points: readonly THREE.Vector3[],
  profile: readonly (readonly [number, number])[],
  stretch = 1,
): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  let along = 0
  points.forEach((point, i) => {
    const before = points[Math.max(0, i - 1)]!
    const after = points[Math.min(points.length - 1, i + 1)]!
    const way = after.clone().sub(before).normalize()
    // Inward, toward the open middle of the house.
    const inward = V(-way.z, 0, way.x)
    if (i) along += point.distanceTo(before)
    profile.forEach(([into, up], j) => {
      positions.push(point.x + inward.x * into, up, point.z + inward.z * into)
      uvs.push((along / 2.2) * stretch, j / (profile.length - 1))
    })
  })
  const row = profile.length
  for (let i = 0; i < points.length - 1; i++)
    for (let j = 0; j < row - 1; j++) {
      const a = i * row + j
      index.push(a, a + row, a + 1, a + 1, a + row, a + row + 1)
    }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function garlands(g: CanvasRenderingContext2D, w: number, h: number) {
  const base = g.createLinearGradient(0, 0, 0, h)
  base.addColorStop(0, '#f1e4c8')
  base.addColorStop(1, '#d9c6a2')
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  g.lineCap = 'round'
  for (const [tone, width, drop] of [
    ['#8d6322', 15, 3],
    ['#e6b85c', 9, 0],
  ] as const) {
    g.strokeStyle = tone
    g.fillStyle = tone
    g.lineWidth = width
    g.beginPath()
    g.moveTo(0, h * 0.24 + drop)
    g.quadraticCurveTo(w / 2, h * 1.02 + drop, w, h * 0.24 + drop)
    g.stroke()
    for (const x of [0, w]) {
      g.beginPath()
      g.arc(x, h * 0.27 + drop, h * 0.13, 0, Math.PI * 2)
      g.fill()
    }
    g.beginPath()
    g.ellipse(w / 2, h * 0.34 + drop, h * 0.15, h * 0.2, 0, 0, Math.PI * 2)
    g.fill()
    g.fillRect(0, drop, w, h * 0.055)
    g.fillRect(0, h * 0.93 + drop, w, h * 0.055)
  }
}

/** Herman's part. Sixty bars of rest, and the one thing he is here for. */
function scorePaint(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#f4ead0'
  g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(120,90,40,0.12)'
  g.fillRect(w / 2 - 6, 0, 12, h)
  g.fillStyle = '#2a2018'
  g.textAlign = 'center'
  g.font = `600 ${h * 0.055}px Georgia, serif`
  g.fillText('TRIANGLE', w * 0.25, h * 0.09)
  g.font = `italic ${h * 0.034}px Georgia, serif`
  g.fillText('Herman, this is you', w * 0.25, h * 0.135)
  for (let page = 0; page < 2; page++)
    for (let staff = 0; staff < 6; staff++) {
      const x = w * (0.05 + page * 0.5)
      const y = h * (0.2 + staff * 0.13)
      const long = w * 0.4
      g.strokeStyle = '#4b3d2c'
      g.lineWidth = 1.4
      for (let i = 0; i < 5; i++) {
        g.beginPath()
        g.moveTo(x, y + i * h * 0.011)
        g.lineTo(x + long, y + i * h * 0.011)
        g.stroke()
      }
      for (let bar = 0; bar <= 4; bar++)
        g.fillRect(x + (long * bar) / 4 - 1, y, 2, h * 0.044)
      for (let bar = 0; bar < 4; bar++) {
        const middle = x + (long * (bar + 0.5)) / 4
        if ((page * 6 + staff) * 4 + bar === 33) {
          g.beginPath()
          g.ellipse(middle, y + h * 0.022, h * 0.012, h * 0.009, -0.3, 0, 7)
          g.fill()
          g.fillRect(middle + h * 0.01, y - h * 0.03, 2.5, h * 0.05)
          g.strokeStyle = '#b3261e'
          g.lineWidth = 4
          g.beginPath()
          g.ellipse(middle, y + h * 0.01, h * 0.05, h * 0.045, 0.1, 0, 7)
          g.stroke()
        } else
          g.fillRect(middle - h * 0.014, y + h * 0.011, h * 0.028, h * 0.008)
      }
    }
}

/** The same two pages, wherever he finds himself reading them. */
let pages: THREE.Texture | null = null
export function scorePage() {
  pages ??= canvasTexture(1024, 700, scorePaint)
  return new THREE.MeshStandardMaterial({
    map: pages,
    roughness: 0.9,
    emissiveMap: pages,
    emissive: 0xffe2b0,
    emissiveIntensity: 0.1,
  })
}

export function musicStand(kit: Kit, page: THREE.Material) {
  const group = new THREE.Group()
  const iron = kit.materials.lacquer
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 1.12, 10),
    iron,
  )
  pole.position.y = 0.56
  group.add(pole)
  for (let i = 0; i < 3; i++) {
    const foot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.014, 0.42, 8),
      iron,
    )
    const a = (i / 3) * Math.PI * 2 + 0.4
    foot.position.set(Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17)
    foot.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25)
    group.add(foot)
  }
  const desk = new THREE.Group()
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.4, 0.012), iron)
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.02, 0.06), iron)
  lip.position.set(0, -0.19, 0.03)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.36), page)
  sheet.position.set(0, 0.005, 0.009)
  desk.add(plate, lip, sheet)
  desk.position.y = 1.16
  desk.rotation.x = -0.42
  group.add(desk)
  return group
}

function seatGeometry() {
  const soft = (w: number, h: number, d: number) => {
    const box = new THREE.BoxGeometry(w, h, d, 3, 3, 1)
    const p = box.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2)
      const v = p.getY(i) / (h / 2)
      // Buttoned and rounded: corners drawn in, the middle proud.
      const round = 1 - 0.13 * u * u * v * v
      p.setXYZ(
        i,
        p.getX(i) * round,
        p.getY(i) * round,
        p.getZ(i) * (1.3 - 0.5 * (u * u + v * v) * 0.5),
      )
    }
    box.computeVertexNormals()
    return box
  }
  const back = soft(0.5, 0.72, 0.1)
  back.rotateX(-0.12)
  back.translate(0, 0.72, 0)
  const cushion = soft(0.48, 0.1, 0.42)
  cushion.translate(0, 0.42, 0.22)
  return mergeGeometries([back, cushion])!
}

/** A shaft of light with dust in it. */
export function lightBeam(
  from: THREE.Vector3,
  to: THREE.Vector3,
  width: number,
) {
  const way = to.clone().sub(from)
  const long = way.length()
  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vP;
      void main() {
        vAlong = uv.y;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vP = normalize(-view.xyz);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vN;
      varying vec3 vP;
      uniform float power;
      void main() {
        float body = pow(abs(dot(normalize(vN), normalize(vP))), 2.2);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * body * pow(vAlong, 1.6) * power, 1.0);
      }`,
    uniforms: { power: { value: 0.1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(width * 0.3, width * 1.8, long, 26, 1, true),
    material,
  )
  mesh.position.copy(from).addScaledVector(way, 0.5)
  mesh.quaternion.setFromUnitVectors(V(0, -1, 0), way.clone().normalize())
  mesh.renderOrder = 5
  return { mesh, material }
}

class Hall extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x120a08,
    dense: 0.012,
    eye: 1.62,
    pitch: 0.045,
    speed: 0,
    exposure: 1,
    bloom: 0.42,
    low: new THREE.Color(0.02, 0.006, 0.0),
    high: new THREE.Color(1.04, 1, 0.94),
    rain: 0,
    heat: 0,
  }
  private readonly lamps: THREE.MeshBasicMaterial
  private readonly key: THREE.SpotLight
  private readonly fill: THREE.HemisphereLight
  private readonly side: THREE.PointLight[] = []
  private readonly glare: { sprite: THREE.Sprite; base: number }[] = []
  private readonly cones: THREE.ShaderMaterial[] = []
  private readonly wild = new THREE.Group()
  private readonly flames: Flames
  private readonly glints: Motes
  private readonly embers: Motes
  private readonly fireLights: THREE.PointLight[] = []
  private readonly wallTone: THREE.MeshBasicMaterial
  private place: NamPlace = 'hall'
  private cues: HallCues = {}
  private fall = 0

  constructor(kit: Kit, flora: Flora, sheet: SheetTexture) {
    super()
    const { group } = this
    const add = (
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      at: readonly [number, number, number] = [0, 0, 0],
    ) => {
      const mesh = new THREE.Mesh(this.keep(geometry), material)
      mesh.position.set(...at)
      mesh.receiveShadow = true
      group.add(mesh)
      return mesh
    }
    const boards = this.keep(
      canvasTexture(512, 512, (g, w, h) => {
        const random = seeded(12)
        for (let i = 0; i < 8; i++) {
          const x = (i * w) / 8
          g.fillStyle = `hsl(${26 + random() * 6} ${46 + random() * 10}% ${21 + random() * 9}%)`
          g.fillRect(x, 0, w / 8, h)
          for (let k = 0; k < 46; k++) {
            g.strokeStyle = `rgba(40,18,6,${0.08 + random() * 0.16})`
            g.lineWidth = 0.6 + random() * 1.4
            const gx = x + random() * (w / 8)
            g.beginPath()
            g.moveTo(gx, 0)
            g.bezierCurveTo(gx + 5, h * 0.3, gx - 5, h * 0.7, gx, h)
            g.stroke()
          }
          g.fillStyle = 'rgba(10,4,1,0.85)'
          g.fillRect(x, 0, 2.4, h)
        }
      }),
    )
    boards.wrapS = boards.wrapT = THREE.RepeatWrapping
    boards.repeat.set(5, 2)
    const wood = this.keep(
      new THREE.MeshPhysicalMaterial({
        map: boards,
        roughness: 0.36,
        clearcoat: 0.6,
        clearcoatRoughness: 0.24,
      }),
    )
    const floor = new THREE.PlaneGeometry(24, 9)
    floor.rotateX(-Math.PI / 2)
    add(floor, wood, [0, 0, 2.05])
    add(
      new THREE.BoxGeometry(24, 1.4, 0.24),
      kit.materials.lacquer,
      [0, -0.71, -2.5],
    )
    const lip = new THREE.CylinderGeometry(0.05, 0.05, 24, 12)
    lip.rotateZ(Math.PI / 2)
    add(lip, kit.materials.gold, [0, 0.01, -2.46])

    this.lamps = this.keep(new THREE.MeshBasicMaterial({ color: 0xffc27a }))
    const bulbs: THREE.BufferGeometry[] = []
    const shells: THREE.BufferGeometry[] = []
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) * 1.25
      const bulb = new THREE.SphereGeometry(0.045, 10, 8)
      bulb.translate(x, 0.06, -2.28)
      bulbs.push(bulb)
      const shell = new THREE.SphereGeometry(0.13, 14, 8, 0, Math.PI, 0, 1.6)
      shell.translate(x, 0.0, -2.33)
      shells.push(shell)
    }

    // ---- the house: stalls, then four tiers
    const seat = this.keep(seatGeometry())
    const velvet = this.keep(
      new THREE.MeshPhysicalMaterial({
        color: 0x7e0c1d,
        roughness: 0.8,
        sheen: 1,
        sheenColor: new THREE.Color(0xff6a5a),
        sheenRoughness: 0.45,
      }),
    )
    const spots: THREE.Matrix4[] = []
    const dummy = new THREE.Object3D()
    for (let row = 0; row < 17; row++)
      for (let i = -13; i <= 13; i++) {
        if (Math.abs(Math.abs(i) - 6) < 0.6) continue
        const x = i * 0.62
        dummy.position.set(
          x,
          -1.4 + row * 0.075,
          -5.2 - row * 1.02 + (x * x) / 62,
        )
        dummy.rotation.set(0, -x * 0.028, 0)
        dummy.updateMatrix()
        spots.push(dummy.matrix.clone())
      }
    const stalls = this.keep(
      new THREE.InstancedMesh(seat, velvet, spots.length),
    )
    spots.forEach((m, i) => stalls.setMatrixAt(i, m))
    stalls.frustumCulled = false
    group.add(stalls)
    const pit = new THREE.PlaneGeometry(26, 34)
    pit.rotateX(-Math.PI / 2 + 0.07)
    add(
      pit,
      this.keep(
        new THREE.MeshStandardMaterial({ color: 0x2a0b0d, roughness: 1 }),
      ),
      [0, -0.95, -18],
    )

    const panel = this.keep(canvasTexture(256, 128, garlands))
    panel.wrapS = THREE.RepeatWrapping
    const cream = this.keep(
      new THREE.MeshStandardMaterial({
        map: panel,
        roughness: 0.55,
        side: THREE.DoubleSide,
      }),
    )
    const gilt = this.keep(kit.materials.gold.clone())
    gilt.side = THREE.DoubleSide
    const dark = this.keep(
      new THREE.MeshStandardMaterial({
        color: 0x5a1d1c,
        roughness: 0.95,
        side: THREE.DoubleSide,
      }),
    )
    const plush = this.keep(velvet.clone())
    plush.side = THREE.DoubleSide
    const boxSeats: THREE.Matrix4[] = []
    for (let tier = 0; tier < 4; tier++) {
      const y = 1.5 + tier * 2.75
      const out = tier * 0.55
      const path = balconyPath(out)
      add(
        ribbon(path, [
          [0.02, y - 0.02],
          [0.13, y + 0.3],
          [0.13, y + 0.62],
          [0.02, y + 0.9],
        ]),
        cream,
      )
      add(
        ribbon(path, [
          [-0.1, y - 0.26],
          [0.14, y - 0.2],
          [0.17, y - 0.1],
          [0.04, y],
        ]),
        gilt,
      )
      add(
        ribbon(path, [
          [0.04, y + 0.88],
          [0.13, y + 0.96],
          [0.04, y + 1.04],
          [-0.14, y + 1.02],
        ]),
        plush,
      )
      add(
        ribbon(path, [
          [-0.1, y - 0.25],
          [-3, y - 0.2],
        ]),
        dark,
      )
      add(
        ribbon(balconyPath(out + 2.9), [
          [0, y - 0.3],
          [0, y + 2.7],
        ]),
        dark,
      )
      let since = 0
      path.forEach((point, i) => {
        const before = path[Math.max(0, i - 1)]!
        const after = path[Math.min(path.length - 1, i + 1)]!
        const way = after.clone().sub(before).normalize()
        const inward = V(-way.z, 0, way.x)
        if (i % 2 === 0) {
          const globe = new THREE.SphereGeometry(0.105, 12, 9)
          globe.translate(
            point.x + inward.x * 0.32,
            y + 0.42,
            point.z + inward.z * 0.32,
          )
          bulbs.push(globe)
          const arm = new THREE.CylinderGeometry(0.02, 0.05, 0.3, 6)
          arm.translate(
            point.x + inward.x * 0.24,
            y + 0.2,
            point.z + inward.z * 0.24,
          )
          shells.push(arm)
        }
        since++
        if (since < 1) return
        since = 0
        dummy.position.set(
          point.x - inward.x * 0.9,
          y - 0.1,
          point.z - inward.z * 0.9,
        )
        dummy.rotation.set(0, Math.atan2(inward.x, inward.z), 0)
        dummy.updateMatrix()
        boxSeats.push(dummy.matrix.clone())
      })
    }
    const upstairs = this.keep(
      new THREE.InstancedMesh(seat, velvet, boxSeats.length),
    )
    boxSeats.forEach((m, i) => upstairs.setMatrixAt(i, m))
    upstairs.frustumCulled = false
    group.add(upstairs)

    // ---- the ceiling, rings of light round a shallow dome
    const dome = new THREE.SphereGeometry(26, 40, 10, 0, Math.PI * 2, 0, 0.62)
    dome.scale(1, 0.42, 1)
    add(
      dome,
      this.keep(
        new THREE.MeshStandardMaterial({
          color: 0xcdb58c,
          roughness: 0.8,
          side: THREE.BackSide,
        }),
      ),
      [0, 4.2, -15],
    )
    for (const [r, y] of [
      [4, 14.7],
      [8, 14.2],
      [12, 13.2],
    ] as const) {
      const ring = new THREE.TorusGeometry(r, 0.12, 8, 60)
      ring.rotateX(Math.PI / 2)
      add(ring, kit.materials.gold, [0, y - 0.25, -15])
      for (let i = 0; i < r * 4; i++) {
        const a = (i / (r * 4)) * Math.PI * 2
        const star = new THREE.SphereGeometry(0.07, 8, 6)
        star.translate(Math.cos(a) * r, y - 0.42, -15 + Math.sin(a) * r)
        bulbs.push(star)
      }
    }
    add(mergeGeometries(bulbs)!, this.lamps)
    add(
      mergeGeometries(shells.map((s) => (s.index ? s.toNonIndexed() : s)))!,
      kit.materials.gold,
    )

    // ---- the band, who have all left their instruments
    const page = this.keep(scorePage())
    const stand = musicStand(kit, page)
    stand.position.set(-0.92, 0, -1.55)
    stand.rotation.y = 0.42
    group.add(stand)
    group.add(this.orchestra(kit))

    // ---- light
    this.fill = new THREE.HemisphereLight(0xffe2ba, 0x3a1210, 0.42)
    const heart = new THREE.Object3D()
    heart.position.set(0, 1, -1.4)
    this.key = new THREE.SpotLight(0xffefd2, 340, 40, 0.24, 0.6, 1.5)
    this.key.position.set(1.5, 12.4, -24)
    this.key.target = heart
    group.add(heart, this.key, this.fill)
    for (const [x, y, z] of [
      [-7.5, 4.5, -8],
      [7.5, 4.5, -8],
      [0, 6.5, -23],
      [0, 11, -13],
    ] as const) {
      const lamp = new THREE.PointLight(0xffb46a, 60, 20, 1.5)
      lamp.position.set(x, y, z)
      this.side.push(lamp)
      group.add(lamp)
    }
    const star = this.keep(
      canvasTexture(128, 128, (g) => {
        const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64)
        glow.addColorStop(0, 'rgba(255,255,255,1)')
        glow.addColorStop(0.09, 'rgba(255,246,226,0.95)')
        glow.addColorStop(0.2, 'rgba(255,214,150,0.2)')
        glow.addColorStop(0.45, 'rgba(255,200,130,0.045)')
        glow.addColorStop(1, 'rgba(255,190,110,0)')
        g.fillStyle = glow
        g.fillRect(0, 0, 128, 128)
      }),
    )
    for (const [x, y, z, size] of [
      [1.6, 11.9, -26, 6.5],
      [-5.4, 11.5, -25, 4.6],
      [7.4, 9, -21, 3],
    ] as const) {
      const sprite = new THREE.Sprite(
        this.keep(
          new THREE.SpriteMaterial({
            map: star,
            color: new THREE.Color(1.6, 1.4, 1.1),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            transparent: true,
          }),
        ),
      )
      sprite.position.set(x, y, z)
      sprite.scale.setScalar(size)
      this.glare.push({ sprite, base: size })
      group.add(sprite)
      group.add(this.beam(V(x, y, z), V(x * 0.05, 0.2, -1.2), size * 0.2))
    }
    // Opera glasses, programmes, a watch: the only sign of the house.
    this.glints = this.keep(new Motes(130, [19, 2.4, 20], 0xffe3b0, 0))
    this.glints.points.position.set(0, -0.75, -4)
    this.glints.material.uniforms.scale!.value = 34
    group.add(this.glints.points)

    // ---- and what comes in with the last piece
    const fires: FlameSpot[] = []
    const random = seeded(8)
    for (let tier = 0; tier < 4; tier++)
      balconyPath(tier * 0.55).forEach((point, i) => {
        if ((i + tier) % 4 !== 1) return
        fires.push({
          x: point.x * 1.02,
          y: 2.3 + tier * 2.75,
          z: point.z,
          size: 2 + random() * 2.2,
          smoke: 0.5,
        })
      })
    for (let i = 0; i < 9; i++)
      fires.push({
        x: (random() - 0.5) * 17,
        y: -1.2,
        z: -9 - random() * 14,
        size: 1.8 + random() * 2.4,
        smoke: 0.8,
      })
    this.flames = this.keep(new Flames(sheet, fires))
    this.wild.add(this.flames.mesh)
    const palms: Spot[] = []
    const low: Spot[] = []
    for (let i = 0; i < 11; i++)
      palms.push({
        x: (i % 2 ? 1 : -1) * (4.4 + random() * 5),
        y: -1.7,
        z: -7 - random() * 17,
        size: 0.8 + random() * 0.45,
      })
    for (let i = 0; i < 90; i++)
      low.push({
        x: (random() - 0.5) * 20,
        y: -1.35,
        z: -4.4 - random() * 18,
        size: 0.7 + random() * 0.7,
      })
    this.wild.add(
      flora.plant('palm', palms),
      flora.plant('grass', low),
      flora.plant(
        'banana',
        low.slice(0, 16).map((s) => ({ ...s, x: s.x * 1.1, size: 0.9 })),
      ),
    )
    const wall = treeWall(flora, 23, 13, 0x6b3a1c)
    wall.mesh.position.set(0, -1, -14)
    this.wallTone = this.keep(wall.material)
    this.keep(wall.mesh.geometry)
    this.wild.add(wall.mesh)
    this.embers = this.keep(new Motes(420, [22, 13, 24], 0xffa030, 1.5))
    this.embers.points.position.y = -1
    this.wild.add(this.embers.points)
    for (const x of [-7, 7, 0]) {
      const lamp = new THREE.PointLight(0xff6a22, 0, 22, 1.4)
      lamp.position.set(x, 3.5, x ? -10 : -20)
      this.fireLights.push(lamp)
      group.add(lamp)
    }
    this.wild.visible = false
    group.add(this.wild)
  }

  private beam(from: THREE.Vector3, to: THREE.Vector3, width: number) {
    const { mesh, material } = lightBeam(from, to, width)
    this.keep(mesh.geometry)
    this.cones.push(this.keep(material))
    return mesh
  }

  /** Basses asleep on their sides, kettledrums with the lids off. */
  private orchestra(kit: Kit) {
    const group = new THREE.Group()
    const outline = new THREE.Shape()
    outline.moveTo(0, -0.5)
    outline.bezierCurveTo(0.42, -0.5, 0.46, -0.12, 0.26, 0.02)
    outline.bezierCurveTo(0.2, 0.1, 0.33, 0.2, 0.3, 0.32)
    outline.bezierCurveTo(0.27, 0.46, 0.1, 0.5, 0, 0.56)
    outline.bezierCurveTo(-0.1, 0.5, -0.27, 0.46, -0.3, 0.32)
    outline.bezierCurveTo(-0.33, 0.2, -0.2, 0.1, -0.26, 0.02)
    outline.bezierCurveTo(-0.46, -0.12, -0.42, -0.5, 0, -0.5)
    const body = this.keep(
      new THREE.ExtrudeGeometry(outline, {
        depth: 0.15,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 3,
        curveSegments: 18,
      }),
    )
    const varnish = this.keep(
      new THREE.MeshPhysicalMaterial({
        color: 0x7a2f10,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      }),
    )
    const neck = this.keep(new THREE.BoxGeometry(0.055, 1.05, 0.05))
    const spike = this.keep(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6))
    for (const [x, z, turn, size] of [
      [2.5, -0.7, -0.7, 1.15],
      [3.5, -0.2, -0.95, 1.2],
      [4.5, 0.2, -1.05, 1.2],
      [-3.9, 0.1, 1.05, 0.95],
    ] as const) {
      const bass = new THREE.Group()
      const shell = new THREE.Mesh(body, varnish)
      const board = new THREE.Mesh(neck, kit.materials.lacquer)
      board.position.set(0, 0.86, 0.2)
      const pin = new THREE.Mesh(spike, kit.materials.steel)
      pin.position.set(0, -0.6, 0.08)
      bass.add(shell, board, pin)
      bass.scale.setScalar(size)
      bass.position.set(x, 0.68 * size, z - 0.6)
      bass.rotation.set(-0.22, turn, 0.14)
      group.add(bass)
    }
    const copper = this.keep(
      new THREE.MeshStandardMaterial({
        color: 0xb5622f,
        metalness: 1,
        roughness: 0.28,
      }),
    )
    const bowl = this.keep(
      new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, Math.PI / 2, 1.5),
    )
    const skin = this.keep(new THREE.CylinderGeometry(0.425, 0.425, 0.03, 32))
    for (const [x, z, s] of [
      [-2.3, -0.95, 1],
      [-3.1, -0.65, 1.12],
    ] as const) {
      const drum = new THREE.Group()
      const shell = new THREE.Mesh(bowl, copper)
      const head = new THREE.Mesh(skin, kit.materials.ivory)
      drum.add(shell, head)
      drum.scale.setScalar(s)
      drum.position.set(x, 0.78 * s, z)
      group.add(drum)
    }
    return group
  }

  enter(place: NamPlace) {
    this.place = place
    this.cues = {}
    const wild = place === 'finale'
    this.wild.visible = wild
    this.look.fog = wild ? 0x2a0f06 : 0x120a08
    this.look.dense = wild ? 0.016 : 0.012
    this.look.bloom = wild ? 0.34 : 0.42
    this.look.heat = wild ? 0.6 : 0
    this.fall = 0
  }
  stage(cues: HallCues) {
    this.cues = cues
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  update(frame: PlaceFrame) {
    const wild = this.place === 'finale'
    const t = frame.still ? 0 : frame.clock
    this.fall *= Math.exp(-frame.delta * 2.4)
    const e = frame.energy
    const lit = plainLight(this.place, this.cues)
    const flick = frame.still
      ? 1
      : 1 + 0.08 * Math.sin(t * 13) * Math.sin(t * 7.3)
    const lamp = (1.35 + 0.4 * e) * lit
    this.lamps.color.setRGB(1.5 * lamp, 0.98 * lamp, 0.5 * lamp)
    this.key.intensity = (wild ? 60 + 40 * e : 230 + 110 * e) * lit
    this.fill.intensity = ((wild ? 0.24 : 0.36) + 0.2 * e) * lit
    for (const light of this.side)
      light.intensity = ((wild ? 24 : 46) + 26 * e) * lit
    for (const { sprite, base } of this.glare)
      sprite.scale.setScalar(
        base * lit * (0.94 + 0.1 * e + 0.03 * Math.sin(t * 2)),
      )
    for (const cone of this.cones)
      cone.uniforms.power!.value = (wild ? 0.02 : 0.05 + 0.04 * e) * lit
    this.glints.material.uniforms.time!.value = t * 0.35
    this.glints.material.uniforms.power!.value = wild ? 0 : 0.9 * lit
    if (!wild) return
    this.flames.material.uniforms.time!.value = frame.clock
    this.flames.material.uniforms.power!.value = 0.42 + 0.34 * e
    this.embers.material.uniforms.time!.value = frame.clock
    this.embers.material.uniforms.power!.value = 1.6 + e
    this.wallTone.color
      .setRGB(0.5, 0.2, 0.07)
      .multiplyScalar(0.35 + 0.4 * e + this.fall * frame.soft)
    for (const light of this.fireLights)
      light.intensity =
        (26 + 34 * e) * flick * (1 + this.fall * 0.8 * frame.soft)
  }
  landing(side: number, near: number) {
    // In the boxes, and up where the gods sit.
    return {
      at: V(side * 8.6, 2.6 + near * 3.4, -11 - (1 - near) * 9),
      size: 4.4 + near * 3,
    }
  }
}

// ------------------------------------------------------------ the treeline

const JUNGLE_LENGTH = 40

class Jungle extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x0b1a1c,
    dense: 0.03,
    eye: 0.85,
    pitch: 0.06,
    speed: 0,
    exposure: 1,
    bloom: 0.36,
    low: new THREE.Color(0, 0.012, 0.018),
    high: new THREE.Color(1.03, 1, 0.92),
    rain: 0,
    heat: 0,
  }
  private readonly belt: Belt
  private readonly sky: Sky
  private readonly moon: THREE.DirectionalLight
  private readonly fill: THREE.HemisphereLight
  private readonly flare: THREE.PointLight
  private readonly flareStar: THREE.Sprite
  private readonly walls: THREE.MeshBasicMaterial[] = []
  private readonly flies: Motes
  private readonly near = new THREE.Group()
  private readonly flames: Flames
  private running = false
  private fall = 0

  constructor(kit: Kit, flora: Flora, sheet: SheetTexture) {
    super()
    const ground = this.keep(groundTexture('forest'))
    const earth = this.keep(
      new THREE.MeshStandardMaterial({ map: ground, roughness: 0.95 }),
    )
    const random = seeded(19)
    const spread = (
      count: number,
      from: number,
      to: number,
      size: readonly [number, number],
    ): Spot[] =>
      Array.from({ length: count }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (from + random() ** 1.3 * (to - from)),
        z: -random() * JUNGLE_LENGTH,
        size: size[0] + random() * (size[1] - size[0]),
      }))
    const fires: FlameSpot[] = Array.from({ length: 5 }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * (8 + random() * 8),
      y: 0,
      z: -random() * JUNGLE_LENGTH,
      size: 2 + random() * 2,
      smoke: 0.9,
    }))
    this.flames = this.keep(new Flames(sheet, fires))
    this.belt = new Belt(JUNGLE_LENGTH, 3, () => {
      const piece = new THREE.Group()
      const floor = new THREE.Mesh(
        this.keep(groundGeometry(60, JUNGLE_LENGTH, 0.7)),
        earth,
      )
      floor.position.z = -JUNGLE_LENGTH / 2
      floor.receiveShadow = true
      piece.add(
        floor,
        flora.plant('palm', spread(16, 3.6, 20, [0.75, 1.25]), {
          shadow: true,
        }),
        flora.plant('banana', spread(26, 2.5, 13, [0.7, 1.25]), {
          shadow: true,
        }),
        flora.plant('bamboo', spread(14, 3.4, 16, [0.8, 1.25])),
        flora.plant('brush', spread(80, 2.3, 18, [0.6, 1.35])),
        flora.plant('grass', spread(170, 1.35, 12, [0.5, 1.15])),
        this.flames.mesh,
      )
      return piece
    })
    this.group.add(this.belt.group)

    // Leaves right in front of his face while he lies still.
    const close: Spot[] = []
    for (let i = 0; i < 16; i++)
      close.push({
        x: (i % 2 ? 1 : -1) * (0.95 + random() * 1.3),
        z: -1.7 - random() * 1.7,
        size: 0.55 + random() * 0.4,
        y: -0.12,
      })
    this.near.add(
      flora.plant('grass', close),
      flora.plant('banana', [
        { x: -2.1, z: -2.7, size: 0.62, turn: 1.2 },
        { x: 2.3, z: -3, size: 0.7, turn: 4 },
      ]),
    )
    const page = this.keep(scorePage())
    const stand = musicStand(kit, page)
    stand.position.set(1.35, -0.12, -4.4)
    stand.rotation.set(0, -0.3, 0.05)
    this.near.add(stand)
    this.group.add(this.near)

    this.sky = this.keep(
      new Sky({
        top: 0x05090f,
        low: 0x122228,
        glow: 0xff7a35,
        glowPower: 0.12,
        moon: 0.8,
        moonWay: V(-0.42, 0.42, -1),
        cloud: 0.75,
      }),
    )
    this.group.add(this.sky.mesh)
    for (const [r, h, turn] of [
      [44, 19, 0.4],
      [70, 34, 2],
    ] as const) {
      const wall = treeWall(flora, r, h, 0x223a3a, turn)
      this.walls.push(this.keep(wall.material))
      this.keep(wall.mesh.geometry)
      this.group.add(wall.mesh)
    }
    this.moon = new THREE.DirectionalLight(0x9fc0e0, 1.1)
    this.moon.position.set(-9, 12, -14)
    this.moon.castShadow = true
    this.moon.shadow.mapSize.setScalar(1024)
    const box = this.moon.shadow.camera
    box.left = -16
    box.right = 16
    box.top = 14
    box.bottom = -14
    box.far = 46
    this.moon.shadow.bias = -0.002
    this.moon.target.position.set(0, 0, -10)
    this.fill = new THREE.HemisphereLight(0x5f8a96, 0x141a10, 0.5)
    this.flare = new THREE.PointLight(0xff9a4a, 0, 90, 1.1)
    this.flareStar = new THREE.Sprite(
      this.keep(
        new THREE.SpriteMaterial({
          map: this.keep(softDot()),
          color: new THREE.Color(3, 1.9, 0.9),
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      ),
    )
    this.flies = this.keep(new Motes(60, [14, 2.4, 14], 0xb8ff6a, 0.06))
    this.group.add(
      this.moon,
      this.moon.target,
      this.fill,
      this.flare,
      this.flareStar,
      this.flies.points,
    )
  }
  enter(place: NamPlace) {
    this.running = place === 'treeline'
    this.near.visible = !this.running
    this.look.eye = this.running ? 1.6 : 0.62
    this.look.pitch = this.running ? 0.03 : 0.09
    this.look.speed = this.running ? 6.6 : 0
    this.look.fog = this.running ? 0x1c2422 : 0x070f12
    this.look.dense = this.running ? 0.026 : 0.034
    this.look.heat = this.running ? 0.12 : 0
    this.flames.mesh.visible = this.running
    for (const copy of this.belt.group.children)
      for (const child of copy.children)
        if ((child as THREE.Mesh).material === this.flames.material)
          child.visible = this.running
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  update(frame: PlaceFrame) {
    this.belt.run(frame.travel)
    this.fall *= Math.exp(-frame.delta * 2.2)
    const lit = this.fall * frame.soft
    const run = this.running ? 1 : 0
    this.sky.material.uniforms.time!.value = frame.still ? 0 : frame.clock
    this.sky.material.uniforms.flash!.value = lit * 5
    ;(this.sky.material.uniforms.glow!.value as THREE.Color)
      .set(0xff7a35)
      .multiplyScalar(run ? 0.36 + 0.2 * frame.energy : 0.05)
    // A flare swinging down on its little parachute.
    const swing = frame.still ? 0 : frame.clock
    const x = 7 + Math.sin(swing * 0.9) * 2.6
    const y = 17 - ((swing * 0.7) % 9)
    this.flare.position.set(x, y, -20)
    this.flareStar.position.set(x * 1.4, y * 1.4, -28)
    this.flareStar.scale.setScalar(
      run ? 3.4 + Math.sin(swing * 21) * 0.3 : 0.001,
    )
    this.flare.intensity = run * (84 + 12 * Math.sin(swing * 23))
    this.moon.intensity = run ? 1.2 : 1.05
    this.fill.intensity = (run ? 0.72 : 0.36) + lit * 0.9
    this.walls.forEach((wall, i) =>
      wall.color
        .setRGB(run ? 0.62 : 0.17, run ? 0.5 : 0.31, run ? 0.36 : 0.36)
        .multiplyScalar((run ? 0.42 : 0.5) * (1 + i * 0.4) + lit * 1.1),
    )
    this.flames.material.uniforms.time!.value = frame.clock
    this.flies.material.uniforms.time!.value = frame.still
      ? 0
      : frame.clock * 0.4
    this.flies.material.uniforms.power!.value = run ? 0 : 1.5
  }
  landing(side: number, near: number) {
    return {
      at: V(side * (5 + near * 4), 0.2, -9 - (1 - near) * 24),
      size: 5.5 + near * 3.5,
    }
  }
}

export function softDot() {
  return canvasTexture(64, 64, (g) => {
    const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    glow.addColorStop(0, 'rgba(255,255,255,1)')
    glow.addColorStop(0.16, 'rgba(255,255,255,0.75)')
    glow.addColorStop(0.4, 'rgba(255,255,255,0.16)')
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = glow
    g.fillRect(0, 0, 64, 64)
  })
}

// --------------------------------------------------------------- the marsh

const WATER_FRAGMENT = /* glsl */ `
  varying vec3 vWorld;
  uniform float time;
  uniform float travel;
  uniform float rain;
  uniform float sweep;
  uniform vec3 deep;
  uniform vec3 top;
  uniform vec3 low;
  uniform vec3 moonWay;
  uniform vec3 fogTone;
  uniform float fogDense;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float swell(vec2 p) {
    return noise(p * 0.8 + time * 0.25) * 0.55 + noise(p * 2.3 - time * 0.4) * 0.28 + noise(p * 6.1 + time * 0.7) * 0.09;
  }
  // Each square of water takes a drop now and then, and rings.
  float rings(vec2 p) {
    float sum = 0.0;
    for (int layer = 0; layer < 2; layer++) {
      vec2 q = p * (layer == 0 ? 1.5 : 2.6) + float(layer) * 5.3;
      vec2 cell = floor(q);
      float at = fract(time * 0.8 + hash(cell) * 7.0);
      vec2 middle = vec2(hash(cell + 3.1), hash(cell + 8.7)) * 0.6 + 0.2;
      float d = length(fract(q) - middle);
      float ring = d - at * 0.45;
      sum += sin(ring * 60.0) * smoothstep(0.07, 0.0, abs(ring)) * (1.0 - at);
    }
    return sum;
  }
  void main() {
    vec2 p = vWorld.xz + vec2(0.0, -travel);
    vec3 toEye = cameraPosition - vWorld;
    float away = length(toEye);
    toEye /= away;
    float e = 0.05;
    float calm = 1.0 / (1.0 + away * 0.07);
    float h = swell(p);
    vec2 slope = vec2(swell(p + vec2(e, 0.0)) - h, swell(p + vec2(0.0, e)) - h) / e;
    float r = rings(p) * rain * calm;
    slope += vec2(dFdx(r), dFdy(r)) * 1.2;
    vec3 n = normalize(vec3(-slope.x * 0.24 * calm - r * 0.05, 1.0, -slope.y * 0.24 * calm - r * 0.05));
    if (!gl_FrontFacing) {
      // From underneath: a bright, broken window straight up, dark all round.
      float window = smoothstep(0.35, 0.95, abs(toEye.y) + slope.x * 0.16 + slope.y * 0.16);
      vec3 seen = mix(deep * 0.5, mix(low, vec3(0.13, 0.25, 0.27), 0.5) * 1.1, window);
      seen += vec3(0.8, 0.95, 0.9) * pow(max(0.0, slope.x + slope.y), 3.0) * 0.28 * window;
      seen += vec3(1.0, 0.95, 0.75) * sweep * window * 0.42;
      gl_FragColor = vec4(seen, 0.93);
      return;
    }
    vec3 away3 = reflect(-toEye, n);
    float fresnel = 0.03 + 0.97 * pow(1.0 - max(0.0, dot(toEye, n)), 4.2);
    vec3 sky = mix(low, top, pow(max(0.0, away3.y), 0.5));
    // The far trees stand on their heads in it.
    float trees = smoothstep(0.24, 0.05, away3.y + (noise(vec2(away3.x * 14.0, 2.0)) - 0.5) * 0.12);
    sky = mix(sky, low * 0.16, trees * 0.85);
    float toMoon = max(0.0, dot(away3, moonWay));
    vec3 silver = vec3(0.85, 0.93, 1.0) * (pow(toMoon, 420.0) * 3.4 + pow(toMoon, 60.0) * 0.1);
    vec3 color = mix(deep, sky, fresnel) + silver;
    color += vec3(1.0, 0.94, 0.74) * sweep * (0.015 + 0.075 * fresnel) * (0.7 + 0.6 * h);
    float haze = 1.0 - exp(-pow(away * fogDense, 2.0));
    gl_FragColor = vec4(mix(color, fogTone, haze), 0.96);
  }`

class Marsh extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x0a1719,
    dense: 0.03,
    eye: 0.34,
    pitch: 0.2,
    speed: 0.28,
    exposure: 1.05,
    bloom: 0.34,
    low: new THREE.Color(0, 0.012, 0.018),
    high: new THREE.Color(0.95, 1.02, 1),
    rain: 0.8,
    heat: 0,
  }
  private readonly water: THREE.ShaderMaterial
  private readonly belt: Belt
  private readonly sky: Sky
  private readonly moon: THREE.DirectionalLight
  private readonly fill: THREE.HemisphereLight
  private readonly lamp: THREE.SpotLight
  private readonly lampStar: THREE.Sprite
  private readonly shaft: THREE.Mesh
  private readonly shaftTone: THREE.ShaderMaterial
  private readonly walls: THREE.MeshBasicMaterial[] = []
  private fall = 0

  constructor(kit: Kit, flora: Flora) {
    super()
    const moonWay = V(-0.36, 0.46, -1).normalize()
    this.water = this.keep(
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }`,
        fragmentShader: WATER_FRAGMENT,
        uniforms: {
          time: { value: 0 },
          travel: { value: 0 },
          rain: { value: 1 },
          sweep: { value: 0 },
          deep: { value: new THREE.Color(0x010505) },
          top: { value: new THREE.Color(0x07131b) },
          low: { value: new THREE.Color(0x122529) },
          moonWay: { value: moonWay },
          fogTone: { value: new THREE.Color(0x0a1719) },
          fogDense: { value: 0.03 },
        },
        transparent: true,
        side: THREE.DoubleSide,
      }),
    )
    const sheet = this.keep(new THREE.PlaneGeometry(180, 180))
    sheet.rotateX(-Math.PI / 2)
    const surface = new THREE.Mesh(sheet, this.water)
    surface.renderOrder = 2
    this.group.add(surface)

    const random = seeded(23)
    const ring = (count: number, from: number, to: number): Spot[] =>
      Array.from({ length: count }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (from + random() ** 1.5 * (to - from)),
        z: -random() * 36,
        y: -0.35,
        size: 0.8 + random() * 0.7,
      }))
    const seat = this.keep(seatGeometry())
    const velvet = this.keep(
      new THREE.MeshPhysicalMaterial({
        color: 0x8a1020,
        roughness: 0.55,
        sheen: 1,
        sheenColor: new THREE.Color(0xff8a7a),
      }),
    )
    const pad = this.keep(new THREE.CircleGeometry(0.34, 20, 0.3, 5.8))
    pad.rotateX(-Math.PI / 2)
    const lily = this.keep(
      new THREE.MeshStandardMaterial({
        color: 0x3f6a38,
        roughness: 0.35,
        side: THREE.DoubleSide,
      }),
    )
    const page = this.keep(scorePage())
    this.belt = new Belt(36, 3, () => {
      const piece = new THREE.Group()
      piece.add(
        flora.plant('reed', ring(230, 1.5, 15)),
        flora.plant(
          'palm',
          ring(9, 7, 22).map((s) => ({ ...s, y: -0.6 })),
        ),
        flora.plant(
          'brush',
          ring(26, 6, 20).map((s) => ({ ...s, y: -0.3, size: 1.5 })),
        ),
      )
      // The stalls, up to their arms in it.
      const dummy = new THREE.Object3D()
      const seats = this.keep(new THREE.InstancedMesh(seat, velvet, 15))
      for (let i = 0; i < 15; i++) {
        const bank = Math.floor(i / 5)
        dummy.position.set(
          (bank === 1 ? 2.3 : -4.6) + (i % 5) * 0.63 + (bank === 2 ? 0.4 : 0),
          -0.44 + random() * 0.09,
          -7 - bank * 9 + random() * 0.2,
        )
        dummy.rotation.set(
          (random() - 0.5) * 0.24,
          bank === 1 ? -0.35 : 0.3,
          (random() - 0.5) * 0.26,
        )
        dummy.scale.setScalar(1.1)
        dummy.updateMatrix()
        seats.setMatrixAt(i, dummy.matrix)
      }
      seats.frustumCulled = false
      const pads = this.keep(new THREE.InstancedMesh(pad, lily, 60))
      for (let i = 0; i < 60; i++) {
        dummy.position.set(
          (i % 2 ? 1 : -1) * (0.9 + random() * 7),
          0.012 + random() * 0.01,
          -random() * 36,
        )
        dummy.rotation.set(0, random() * 6.3, 0)
        dummy.scale.setScalar(0.5 + random() * 0.8)
        dummy.updateMatrix()
        pads.setMatrixAt(i, dummy.matrix)
      }
      pads.frustumCulled = false
      pads.renderOrder = 3
      const stand = musicStand(kit, page)
      stand.position.set(1.7, -0.62, -5.4)
      stand.rotation.set(0.08, -0.35, 0.12)
      piece.add(seats, pads, stand)
      return piece
    })
    this.group.add(this.belt.group)

    this.sky = this.keep(
      new Sky({
        top: 0x050c13,
        low: 0x13262b,
        glow: 0xff7a3a,
        glowPower: 0.16,
        glowWay: V(0.8, 0.02, -1),
        moon: 1,
        moonWay,
        cloud: 0.8,
      }),
    )
    this.group.add(this.sky.mesh)
    for (const [r, h, turn] of [
      [40, 12, 1.4],
      [66, 24, 3],
    ] as const) {
      const wall = treeWall(flora, r, h, 0x1b3234, turn)
      this.walls.push(this.keep(wall.material))
      this.keep(wall.mesh.geometry)
      this.group.add(wall.mesh)
    }
    this.moon = new THREE.DirectionalLight(0x86b4cc, 0.5)
    this.moon.position.copy(moonWay).multiplyScalar(20)
    this.fill = new THREE.HemisphereLight(0x5b8c98, 0x0c1614, 0.55)
    this.lamp = new THREE.SpotLight(0xfff0c4, 0, 60, 0.3, 0.7, 1)
    this.lamp.position.set(12, 10, -30)
    this.group.add(this.moon, this.fill, this.lamp, this.lamp.target)
    this.lampStar = new THREE.Sprite(
      this.keep(
        new THREE.SpriteMaterial({
          map: this.keep(softDot()),
          color: new THREE.Color(1.3, 1.16, 0.85),
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          fog: false,
        }),
      ),
    )
    this.lampStar.position.copy(this.lamp.position)
    this.shaftTone = this.keep(
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying float vAlong;
          varying vec3 vN;
          varying vec3 vP;
          void main() {
            vAlong = uv.y;
            vec4 view = modelViewMatrix * vec4(position, 1.0);
            vN = normalize(normalMatrix * normal);
            vP = normalize(-view.xyz);
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying float vAlong;
          varying vec3 vN;
          varying vec3 vP;
          uniform float power;
          void main() {
            float body = pow(abs(dot(normalize(vN), normalize(vP))), 1.8);
            gl_FragColor = vec4(vec3(1.0, 0.93, 0.7) * body * (0.25 + pow(vAlong, 2.0)) * power, 1.0);
          }`,
        uniforms: { power: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    )
    const cone = this.keep(new THREE.CylinderGeometry(0.2, 3.6, 1, 28, 1, true))
    cone.translate(0, -0.5, 0)
    this.shaft = new THREE.Mesh(cone, this.shaftTone)
    this.shaft.position.copy(this.lamp.position)
    this.shaft.renderOrder = 5
    this.group.add(this.lampStar, this.shaft)
  }
  enter() {
    this.fall = 0
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  update(frame: PlaceFrame) {
    this.belt.run(frame.travel)
    this.fall *= Math.exp(-frame.delta * 1.8)
    const t = frame.still ? frame.clock * 0.3 : frame.clock
    const u = this.water.uniforms
    u.time!.value = t
    u.travel!.value = frame.travel
    u.sweep!.value = frame.sweep * frame.soft
    this.sky.material.uniforms.time!.value = t
    this.sky.material.uniforms.flash!.value = this.fall * 2.4 * frame.soft
    // The light wanders the far bank until it comes for him.
    const wander = Math.sin(t * 0.55) * 11
    const { sweep } = frame
    const aim = V(
      wander * (1 - sweep),
      0,
      (-17 + Math.sin(t * 0.8) * 5) * (1 - sweep) - 1 * sweep,
    )
    this.lamp.target.position.copy(aim)
    this.lamp.intensity = 22 + sweep * 34 * frame.soft
    const way = aim.sub(this.lamp.position)
    this.shaft.scale.set(1, way.length(), 1)
    this.shaft.quaternion.setFromUnitVectors(V(0, -1, 0), way.normalize())
    this.shaftTone.uniforms.power!.value = 0.075 + sweep * 0.075 * frame.soft
    this.lampStar.scale.setScalar(1.6 + sweep * 4.6 * frame.soft)
    this.fill.intensity = 0.36 + 0.2 * frame.energy + sweep * 0.22
    this.walls.forEach((wall, i) =>
      wall.color
        .setRGB(0.24, 0.42, 0.44)
        .multiplyScalar(0.42 + i * 0.32 + this.fall * frame.soft),
    )
  }
  landing(side: number, near: number) {
    return { at: V(side * 30, 1, -52 + near * 10), size: 14 }
  }
}

// ------------------------------------------------------------- the village

function thatchPaint(g: CanvasRenderingContext2D, w: number, h: number) {
  const random = seeded(51)
  g.fillStyle = '#4e3d24'
  g.fillRect(0, 0, w, h)
  for (let course = 0; course < 8; course++) {
    const y = (course / 8) * h
    for (let i = 0; i < 520; i++) {
      const x = random() * w
      const long = h * (0.1 + random() * 0.07)
      g.strokeStyle = `hsl(${34 + random() * 10} ${26 + random() * 22}% ${17 + random() * 27}%)`
      g.lineWidth = 0.8 + random() * 1.6
      const start = y + random() * h * 0.03
      for (const wrap of [0, -h]) {
        g.beginPath()
        g.moveTo(x, start + wrap)
        g.lineTo(x + (random() - 0.5) * 9, start + long + wrap)
        g.stroke()
      }
    }
    const fall = g.createLinearGradient(0, y, 0, y + h * 0.03)
    fall.addColorStop(0, 'rgba(8,4,0,0.62)')
    fall.addColorStop(1, 'rgba(8,4,0,0)')
    g.fillStyle = fall
    g.fillRect(0, y, w, h * 0.03)
  }
}

function weavePaint(g: CanvasRenderingContext2D, w: number, h: number) {
  const random = seeded(53)
  const cell = w / 16
  g.fillStyle = '#2e2414'
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const across = (i + j) % 2 === 0
      const l = 34 + random() * 17
      const x = i * cell
      const y = j * cell
      const tone = across
        ? g.createLinearGradient(x, y, x + cell, y)
        : g.createLinearGradient(x, y, x, y + cell)
      tone.addColorStop(0, `hsl(37 32% ${l * 0.55}%)`)
      tone.addColorStop(0.5, `hsl(39 34% ${l}%)`)
      tone.addColorStop(1, `hsl(37 32% ${l * 0.55}%)`)
      g.fillStyle = tone
      if (across) g.fillRect(x, y + cell * 0.08, cell, cell * 0.84)
      else g.fillRect(x + cell * 0.08, y, cell * 0.84, cell)
    }
}

type HutPile = Record<
  'thatch' | 'weave' | 'wood' | 'clay' | 'void' | 'cloth',
  THREE.BufferGeometry[]
>

/** A house somebody kept: raised floor, woven walls, a deep thatched roof. */
function hut(pile: HutPile, x: number, z: number, turn: number, wide: number) {
  const place = new THREE.Matrix4().compose(
    V(x, 0, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)),
    V(1, 1, 1),
  )
  const put = (
    kind: keyof HutPile,
    geometry: THREE.BufferGeometry,
    at: readonly [number, number, number],
    spin: readonly [number, number, number] = [0, 0, 0],
  ) => {
    const piece = geometry.index ? geometry.toNonIndexed() : geometry
    piece.applyMatrix4(
      new THREE.Matrix4().compose(
        V(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...spin)),
        V(1, 1, 1),
      ),
    )
    piece.applyMatrix4(place)
    pile[kind].push(piece)
  }
  const w = wide
  const d = 3.3
  const floor = 0.55
  const wall = 1.95
  const box = (a: number, b: number, c: number) =>
    new THREE.BoxGeometry(a, b, c)
  put('wood', box(w + 0.5, 0.12, d + 1), [0, floor, 0.25])
  for (const px of [-1, -0.33, 0.33, 1])
    for (const pz of [-1, 1]) {
      const post = new THREE.CylinderGeometry(
        0.06,
        0.075,
        wall + floor + 0.3,
        8,
      )
      put('wood', post, [(px * w) / 2, (wall + floor) / 2, (pz * d) / 2])
    }
  const scaled = (geometry: THREE.BufferGeometry, u: number, v: number) => {
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
    return geometry
  }
  const y = floor + wall / 2
  put('weave', scaled(box(w, wall, 0.05), w / 1.6, 1.2), [0, y, -d / 2])
  for (const side of [-1, 1])
    put('weave', scaled(box(0.05, wall, d), d / 1.6, 1.2), [
      (side * w) / 2,
      y,
      0,
    ])
  const front = (w - 1) / 2
  for (const side of [-1, 1])
    put('weave', scaled(box(front, wall, 0.05), front / 1.6, 1.2), [
      side * (0.5 + front / 2),
      y,
      d / 2,
    ])
  put('void', box(0.98, wall, 0.02), [0, y, d / 2 - 0.3])
  put('wood', box(1.1, 0.08, 0.1), [0, floor + wall - 0.12, d / 2])
  for (let step = 0; step < 3; step++)
    put('wood', box(0.9, 0.05, 0.2), [
      0,
      floor - 0.14 - step * 0.17,
      d / 2 + 0.85 + step * 0.2,
    ])
  // The roof: two deep slopes and a ridge, sagging a little in the middle.
  const eave = floor + wall - 0.25
  const rise = 1.75
  const reach = d / 2 + 0.95
  const long = w + 1.5
  const slope = Math.hypot(rise, reach)
  for (const side of [-1, 1])
    for (const [lift, grow] of [
      [0, 1],
      [0.09, 0.985],
    ] as const) {
      const sheet = new THREE.PlaneGeometry(long * grow, slope * grow, 14, 8)
      const p = sheet.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / (long / 2)
        const v = p.getY(i) / (slope / 2)
        p.setZ(
          i,
          -0.13 * (1 - v * v) + 0.05 * Math.sin(p.getX(i) * 7 + v * 5) + lift,
        )
        p.setY(i, p.getY(i) - 0.06 * Math.sin(u * 17) * (v < -0.9 ? 1 : 0))
      }
      sheet.computeVertexNormals()
      scaled(sheet, long / 2.6, 1.5)
      put(
        'thatch',
        sheet,
        [0, eave + rise / 2, (side * reach) / 2],
        [-Math.atan2(reach, rise) * side, side < 0 ? Math.PI : 0, 0],
      )
    }
  const ridge = new THREE.CylinderGeometry(0.16, 0.16, long, 8)
  put('thatch', scaled(ridge, 1, 2), [0, eave + rise, 0], [0, 0, Math.PI / 2])
}

/** What they left: jars, a bicycle, washing, a lantern, a stool. */
function belongings(pile: HutPile, random: () => number, length: number) {
  const put = (
    kind: keyof HutPile,
    geometry: THREE.BufferGeometry,
    matrix: THREE.Matrix4,
  ) => {
    const piece = geometry.index ? geometry.toNonIndexed() : geometry
    piece.applyMatrix4(matrix)
    pile[kind].push(piece)
  }
  const at = (
    x: number,
    y: number,
    z: number,
    turn: readonly [number, number, number] = [0, 0, 0],
    size = 1,
  ) =>
    new THREE.Matrix4().compose(
      V(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      V(size, size, size),
    )
  const jar = [
    [0.001, 0],
    [0.2, 0.01],
    [0.33, 0.25],
    [0.31, 0.5],
    [0.19, 0.66],
    [0.22, 0.74],
    [0.17, 0.74],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1
    put(
      'clay',
      new THREE.LatheGeometry(jar, 18),
      at(
        side * (2.5 + random() * 0.7),
        0,
        -random() * length,
        [i === 4 ? 1.5 : 0, random() * 6, 0],
        0.7 + random() * 0.5,
      ),
    )
  }
  // The bicycle leans where it was left.
  const bike = at(2.55, 0.36, -length * 0.42, [0, 0.4, 0.22])
  const add = (
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    turn: number,
  ) => {
    geometry.applyMatrix4(at(x, y, 0, [0, 0, turn]))
    put('void', geometry, bike)
  }
  for (const x of [-0.52, 0.52]) {
    add(new THREE.TorusGeometry(0.34, 0.018, 6, 30), x, 0, 0)
    for (let i = 0; i < 6; i++)
      add(new THREE.CylinderGeometry(0.004, 0.004, 0.66, 4), x, 0, i * 0.52)
  }
  const bar = (l: number) => new THREE.CylinderGeometry(0.016, 0.016, l, 7)
  add(bar(0.62), -0.27, 0.25, -0.42 - Math.PI / 2 + 1.2)
  add(bar(0.66), 0.14, 0.42, Math.PI / 2)
  add(bar(0.6), -0.1, 0.18, 0.18)
  add(bar(0.62), 0.24, 0.17, -0.72)
  add(bar(0.6), 0.48, 0.28, 0.18)
  add(new THREE.BoxGeometry(0.22, 0.05, 0.1), -0.17, 0.53, 0)
  // Washing, still on the line.
  const line = -length * 0.72
  for (const x of [-4.8, -2.4])
    put(
      'wood',
      new THREE.CylinderGeometry(0.03, 0.04, 1.9, 7),
      at(x, 0.95, line),
    )
  for (let i = 0; i < 4; i++) {
    const wide = 0.32 + random() * 0.2
    const tall = 0.5 + random() * 0.4
    const cloth = new THREE.PlaneGeometry(wide, tall, 5, 5)
    const p = cloth.getAttribute('position')
    for (let k = 0; k < p.count; k++)
      p.setZ(k, 0.05 * Math.sin(p.getX(k) * 17 + i) * (0.5 - p.getY(k) / tall))
    cloth.computeVertexNormals()
    put('cloth', cloth, at(-4.4 + i * 0.52, 1.72 - tall / 2, line))
  }
  put('wood', new THREE.BoxGeometry(2.5, 0.012, 0.012), at(-3.6, 1.74, line))
}

const VILLAGE_LENGTH = 44

class Village extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x1d0a05,
    dense: 0.019,
    eye: 1.6,
    pitch: 0.05,
    speed: 5.2,
    exposure: 0.95,
    bloom: 0.42,
    low: new THREE.Color(0, 0.01, 0.018),
    high: new THREE.Color(1.06, 0.99, 0.9),
    rain: 0,
    heat: 1,
  }
  private readonly belt: Belt
  private readonly sky: Sky
  private readonly flames: Flames
  private readonly embers: Motes
  private readonly ash: Motes
  private readonly lamps: { light: THREE.PointLight; x: number; z: number }[] =
    []
  private readonly fill: THREE.HemisphereLight
  private readonly moon: THREE.DirectionalLight
  private readonly walls: THREE.MeshBasicMaterial[] = []
  private readonly burning = { value: 0 }
  private fall = 0

  constructor(kit: Kit, flora: Flora, sheet: SheetTexture) {
    super()
    const random = seeded(61)
    const pile: HutPile = {
      thatch: [],
      weave: [],
      wood: [],
      clay: [],
      void: [],
      cloth: [],
    }
    const homes = [
      [-6.1, -6, 1.35, 4.2],
      [6.3, -13, -1.4, 4.6],
      [-6.8, -21, 1.2, 4.8],
      [6, -29, -1.25, 4],
      [-6.2, -37, 1.5, 4.4],
      [12.5, -21, -1.2, 4.4],
      [-13, -30, 1, 4.4],
    ] as const
    for (const [x, z, turn, wide] of homes) hut(pile, x, z, turn, wide)
    belongings(pile, random, VILLAGE_LENGTH)

    const wrap = (texture: THREE.Texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      return this.keep(texture)
    }
    const straw = this.keep(
      new THREE.MeshStandardMaterial({
        map: wrap(canvasTexture(512, 512, thatchPaint)),
        roughness: 0.95,
        side: THREE.DoubleSide,
      }),
    )
    this.char(straw, 1)
    const weave = this.keep(
      new THREE.MeshStandardMaterial({
        map: wrap(canvasTexture(256, 256, weavePaint)),
        roughness: 0.85,
      }),
    )
    this.char(weave, 0.45)
    const materials: Record<keyof HutPile, THREE.Material> = {
      thatch: straw,
      weave,
      wood: this.keep(
        new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 }),
      ),
      clay: this.keep(
        new THREE.MeshStandardMaterial({ color: 0x7d4a2c, roughness: 0.6 }),
      ),
      void: this.keep(
        new THREE.MeshStandardMaterial({ color: 0x0d0a08, roughness: 0.7 }),
      ),
      cloth: this.keep(
        new THREE.MeshStandardMaterial({
          color: 0xc9c2b4,
          roughness: 0.9,
          side: THREE.DoubleSide,
        }),
      ),
    }
    const fires: FlameSpot[] = []
    for (const [x, z, , wide] of homes) {
      for (let i = 0; i < 6; i++)
        fires.push({
          x: x + (random() - 0.5) * wide * 0.8,
          y: 2.2 + random() * 1.7,
          z: z + (random() - 0.5) * wide * 1.1,
          size: 2.3 + random() * 3,
          smoke: 0.75,
        })
      fires.push({
        x: x * 0.86,
        y: 0.4,
        z: z + (random() - 0.5) * 3,
        size: 1.7 + random() * 1.3,
        smoke: 0.4,
      })
    }
    for (let i = 0; i < 12; i++)
      fires.push({
        x: (i % 2 ? 1 : -1) * (3 + random() * 13),
        y: 0,
        z: -random() * VILLAGE_LENGTH,
        size: 0.7 + random() * 1.5,
        smoke: 0.4,
      })
    this.flames = this.keep(new Flames(sheet, fires))
    const mud = this.keep(
      new THREE.MeshStandardMaterial({
        map: this.keep(groundTexture('mud')),
        roughness: 0.62,
      }),
    )
    const edge = (count: number, from: number, to: number): Spot[] =>
      Array.from({ length: count }, (_, i) => ({
        x: (i % 2 ? 1 : -1) * (from + random() * (to - from)),
        z: -random() * VILLAGE_LENGTH,
        size: 0.8 + random() * 0.5,
      }))
    this.belt = new Belt(VILLAGE_LENGTH, 3, () => {
      const piece = new THREE.Group()
      const floor = new THREE.Mesh(
        this.keep(groundGeometry(70, VILLAGE_LENGTH, 0.25)),
        mud,
      )
      floor.position.z = -VILLAGE_LENGTH / 2
      floor.receiveShadow = true
      piece.add(floor)
      for (const kind of Object.keys(pile) as (keyof HutPile)[]) {
        const merged = this.keep(mergeGeometries(pile[kind])!)
        for (const part of pile[kind]) part.dispose()
        const mesh = new THREE.Mesh(merged, materials[kind])
        mesh.castShadow = mesh.receiveShadow = true
        mesh.frustumCulled = false
        piece.add(mesh)
      }
      piece.add(
        flora.plant('palm', edge(13, 8.5, 22), { shadow: true }),
        flora.plant('banana', edge(16, 7.5, 16)),
        flora.plant('grass', edge(70, 2.7, 15)),
        flora.plant('brush', edge(26, 9, 20)),
        this.flames.mesh,
      )
      const page = this.keep(scorePage())
      const stand = musicStand(kit, page)
      stand.position.set(-2.3, 0, -26)
      stand.rotation.y = 0.5
      piece.add(stand)
      return piece
    })
    this.group.add(this.belt.group)

    this.sky = this.keep(
      new Sky({
        top: 0x0a0c12,
        low: 0x2c1009,
        glow: 0xff5a1c,
        glowPower: 0.42,
        cloud: 1,
      }),
    )
    this.group.add(this.sky.mesh)
    for (const [r, h, turn] of [
      [46, 17, 0.2],
      [74, 32, 1],
    ] as const) {
      const wall = treeWall(flora, r, h, 0x7a3c1c, turn)
      this.walls.push(this.keep(wall.material))
      this.keep(wall.mesh.geometry)
      this.group.add(wall.mesh)
    }
    this.fill = new THREE.HemisphereLight(0xff8f55, 0x2a130a, 0.65)
    this.moon = new THREE.DirectionalLight(0xff8a48, 0.75)
    this.moon.position.set(6, 12, -18)
    this.moon.target.position.set(0, 0, -10)
    this.moon.castShadow = true
    this.moon.shadow.mapSize.setScalar(1024)
    const box = this.moon.shadow.camera
    box.left = -18
    box.right = 18
    box.top = 16
    box.bottom = -16
    box.far = 50
    this.moon.shadow.bias = -0.002
    this.group.add(this.fill, this.moon, this.moon.target)
    for (const [x, , z] of [
      [-5.2, 3, -6],
      [5.2, 3, -13],
      [-5.5, 3, -21],
      [5.2, 3, -29],
    ] as const) {
      const light = new THREE.PointLight(0xff7a2a, 70, 17, 1.4)
      light.position.set(x, 2.8, z)
      this.lamps.push({ light, x, z })
      this.group.add(light)
    }
    this.embers = this.keep(new Motes(620, [22, 9, 30], 0xff8a2a, 1.7))
    this.ash = this.keep(new Motes(260, [20, 8, 26], 0x5a4a42, -0.5))
    this.ash.material.uniforms.scale!.value = 90
    this.group.add(this.embers.points, this.ash.points)
  }

  /** Straw and cane with fire working through them. */
  private char(material: THREE.MeshStandardMaterial, amount: number) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.burning = this.burning
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvSpot = position;',
        )
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSpot;
          uniform float burning;
          float cinder(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float s = 0.0;
            for (int k = 0; k < 8; k++) {
              vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float((k >> 2) & 1));
              vec3 w = mix(1.0 - f, f, o);
              s += fract(sin(dot(i + o, vec3(127.1, 311.7, 74.7))) * 43758.5453) * w.x * w.y * w.z;
            }
            return s;
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float grain = cinder(vSpot * 13.0);
          float ash = cinder(vSpot * 1.1) * 0.5 + cinder(vSpot * 3.7) * 0.28 + grain * 0.22;
          float line = smoothstep(0.38, 0.6, ash + (vSpot.y - 2.6) * 0.07);
          diffuseColor.rgb *= mix(1.0, 0.07, line * ${amount.toFixed(2)});
          float rim = line * (1.0 - line) * 4.0;
          float breath = 0.55 + 0.45 * cinder(vSpot * 1.7 + vec3(0.0, burning * 0.7, burning * 0.3));
          float vein = pow(cinder(vSpot * 21.0 + vec3(0.0, burning * 0.4, 0.0)), 4.0);
          totalEmissiveRadiance += ${amount.toFixed(2)} * breath * (vec3(2.1, 0.42, 0.045) * rim * grain * grain * 1.7 + vec3(3.2, 0.6, 0.06) * line * vein * 1.6);`,
        )
    }
  }
  enter() {
    this.fall = 0
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  update(frame: PlaceFrame) {
    this.belt.run(frame.travel)
    this.fall *= Math.exp(-frame.delta * 2.6)
    const lit = this.fall * frame.soft
    this.burning.value = frame.clock
    const f = this.flames.material.uniforms
    f.time!.value = frame.clock
    f.power!.value = 0.8 + 0.3 * frame.energy
    f.fogDense!.value = this.look.dense
    for (const [motes, power] of [
      [this.embers, 1.5 + frame.energy * 1.4],
      [this.ash, 0.5],
    ] as const) {
      motes.material.uniforms.time!.value = frame.clock
      motes.material.uniforms.travel!.value = frame.travel
      motes.material.uniforms.power!.value = power
    }
    this.sky.material.uniforms.time!.value = frame.still ? 0 : frame.clock
    this.sky.material.uniforms.flash!.value = lit * 1.4
    const flick = frame.clock * (frame.still ? 1 : 1)
    this.lamps.forEach(({ light, z }, i) => {
      light.position.z =
        ((((z + frame.travel) % VILLAGE_LENGTH) + VILLAGE_LENGTH) %
          VILLAGE_LENGTH) -
        VILLAGE_LENGTH +
        4
      const licks =
        0.86 +
        0.1 * Math.sin(flick * 11 + i * 2) +
        0.07 * Math.sin(flick * 23 + i)
      light.intensity = 74 * licks * (0.8 + 0.4 * frame.energy)
    })
    this.fill.intensity = 0.34 + 0.12 * frame.energy + lit * 0.8
    this.walls.forEach((wall, i) =>
      wall.color
        .setRGB(0.8, 0.27, 0.09)
        .multiplyScalar(0.2 + i * 0.26 + lit * 0.7),
    )
  }
  landing(side: number, near: number) {
    return {
      at: V(side * (4.6 + near * 3.6), 0.3, -8.5 - (1 - near) * 20),
      size: 6 + near * 4,
    }
  }
}

// ------------------------------------------------------ the edge of the light

class Perimeter extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x040807,
    dense: 0.021,
    eye: 1.42,
    pitch: 0.05,
    speed: 0,
    exposure: 1.05,
    bloom: 0.46,
    low: new THREE.Color(0, 0.01, 0.008),
    high: new THREE.Color(0.98, 1.02, 0.94),
    rain: 0.35,
    heat: 0,
  }
  private readonly sky: Sky
  private readonly fill: THREE.HemisphereLight
  private readonly muzzle: THREE.PointLight
  private readonly far: THREE.PointLight
  private readonly flares: {
    light: THREE.PointLight
    star: THREE.Sprite
    age: number
    x: number
    z: number
    glow: boolean
  }[] = []
  private readonly walls: THREE.MeshBasicMaterial[] = []
  private readonly rounds: THREE.InstancedMesh
  private readonly shots: {
    age: number
    from: THREE.Vector3
    way: THREE.Vector3
  }[] = []
  private shotNext = 0
  private fall = 0
  private flash = 0
  private readonly dummy = new THREE.Object3D()
  private readonly random = seeded(71)

  constructor(kit: Kit, flora: Flora) {
    super()
    const { random } = this
    const floor = new THREE.Mesh(
      this.keep(groundGeometry(120, 90, 0.5)),
      this.keep(
        new THREE.MeshStandardMaterial({
          map: this.keep(groundTexture('mud')),
          color: 0x9a9a88,
          roughness: 0.7,
        }),
      ),
    )
    floor.position.z = -40
    this.group.add(floor)
    // Sandbags, up to the chin.
    const bag = this.keep(new THREE.SphereGeometry(0.33, 14, 10))
    const p = bag.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 0.33
      const y = p.getY(i) / 0.33
      const z = p.getZ(i) / 0.33
      const square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62
      p.setXYZ(i, square(x) * 0.34, square(y) * 0.13, square(z) * 0.2)
    }
    bag.computeVertexNormals()
    const sack = this.keep(
      new THREE.MeshStandardMaterial({ color: 0x74694c, roughness: 0.95 }),
    )
    const bags = this.keep(new THREE.InstancedMesh(bag, sack, 66))
    for (let i = 0; i < 66; i++) {
      const row = Math.floor(i / 22)
      const x = ((i % 22) - 10.5 + (row % 2) * 0.5) * 0.64
      this.dummy.position.set(
        x + (random() - 0.5) * 0.05,
        0.12 + row * 0.23 + (random() - 0.5) * 0.03,
        -1.75 - x * x * 0.012 + (random() - 0.5) * 0.06,
      )
      this.dummy.rotation.set(
        (random() - 0.5) * 0.1,
        (random() - 0.5) * 0.22,
        (random() - 0.5) * 0.14,
      )
      this.dummy.scale.setScalar(1)
      this.dummy.updateMatrix()
      bags.setMatrixAt(i, this.dummy.matrix)
    }
    this.group.add(bags)
    const page = this.keep(scorePage())
    const stand = musicStand(kit, page)
    stand.position.set(-1.05, 0, -1.4)
    stand.rotation.y = 0.45
    this.group.add(stand)
    const field = (count: number, near: number, deep: number): Spot[] =>
      Array.from({ length: count }, () => ({
        x: (random() - 0.5) * 46,
        z: -near - random() * deep,
        size: 0.7 + random() * 0.7,
      }))
    this.group.add(
      flora.plant('grass', field(300, 3.4, 26)),
      flora.plant('brush', field(50, 12, 16)),
      flora.plant(
        'palm',
        Array.from({ length: 30 }, (_, i) => ({
          x: (i - 14.5) * 2.5 + random() * 1.6,
          z: -20 - random() * 13,
          size: 0.9 + random() * 0.6,
        })),
      ),
      flora.plant(
        'banana',
        field(26, 15, 10).map((s) => ({ ...s, size: 1.3 })),
      ),
    )
    this.sky = this.keep(
      new Sky({
        top: 0x020405,
        low: 0x0a1413,
        glow: 0xc9ffd6,
        glowPower: 0.02,
        cloud: 0.9,
      }),
    )
    this.group.add(this.sky.mesh)
    for (const [r, h, turn] of [
      [40, 16, 2.4],
      [64, 30, 0.7],
    ] as const) {
      const wall = treeWall(flora, r, h, 0x101c18, turn)
      this.walls.push(this.keep(wall.material))
      this.keep(wall.mesh.geometry)
      this.group.add(wall.mesh)
    }
    this.fill = new THREE.HemisphereLight(0x44665c, 0x0a0f0a, 0.22)
    this.muzzle = new THREE.PointLight(0xffb45a, 0, 16, 1.5)
    this.muzzle.position.set(0, 1.4, -2.6)
    this.far = new THREE.PointLight(0xff9a4a, 0, 30, 1.2)
    this.group.add(this.fill, this.muzzle, this.far)
    const dot = this.keep(softDot())
    for (let i = 0; i < 2; i++) {
      const light = new THREE.PointLight(0xe9ffdf, 0, 70, 1.1)
      const star = new THREE.Sprite(
        this.keep(
          new THREE.SpriteMaterial({
            map: dot,
            color: new THREE.Color(2.4, 2.8, 2.1),
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            fog: false,
          }),
        ),
      )
      this.group.add(light, star)
      this.flares.push({ light, star, age: 99, x: 0, z: -20, glow: false })
    }
    const round = this.keep(new THREE.CylinderGeometry(0.012, 0.035, 2.6, 6))
    round.rotateX(-Math.PI / 2)
    this.rounds = this.keep(
      new THREE.InstancedMesh(
        round,
        this.keep(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(5, 1.7, 0.5),
            fog: false,
          }),
        ),
        36,
      ),
    )
    this.rounds.frustumCulled = false
    for (let i = 0; i < 36; i++)
      this.shots.push({ age: 9, from: V(0, 0, 0), way: V(0, 0, -1) })
    this.group.add(this.rounds)
  }
  enter() {
    this.fall = 0
    for (const flare of this.flares) flare.age = 99
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  sendUp(glow: boolean) {
    const flare = this.flares.reduce((a, b) => (b.age > a.age ? b : a))
    flare.age = 0
    flare.glow = glow
    flare.x = (this.random() - 0.5) * 24
    flare.z = -17 - this.random() * 8
  }
  /** Every ting goes off into the dark and finds nobody. */
  struck(lane: number, strength: number, glow: boolean) {
    this.flash = Math.max(this.flash, strength * (glow ? 0.15 : 1))
    const aim = (this.random() - 0.5) * 0.7 + (lane - 1) * 0.22
    for (let i = 0; i < 3; i++) {
      const shot = this.shots[this.shotNext]!
      this.shotNext = (this.shotNext + 1) % this.shots.length
      shot.age = -i * 0.045
      shot.from.set((lane - 1) * 0.35, 1.05, -2.4)
      shot.way
        .set(
          aim + (this.random() - 0.5) * 0.05,
          0.03 + this.random() * 0.05,
          -1,
        )
        .normalize()
    }
    this.far.position.set(aim * 22, 2.4, -23)
  }
  update(frame: PlaceFrame) {
    this.fall *= Math.exp(-frame.delta * 2)
    this.flash *= Math.exp(-frame.delta * (frame.soft < 0.6 ? 5 : 11))
    const flash = this.flash * frame.soft
    this.muzzle.intensity = flash * 16
    this.far.intensity = flash * 60
    let lit = 0
    for (const flare of this.flares) {
      flare.age += frame.delta
      const up = Math.min(1, flare.age * (flare.glow ? 0.5 : 1.4))
      const out = Math.max(0, 1 - Math.max(0, flare.age - 9) / 3)
      const power = up * out * (flare.glow ? 0.6 : 1)
      lit += power
      const swing = frame.still ? 0 : Math.sin(flare.age * 1.6) * 1.1
      const y = 13.5 - flare.age * 0.7
      flare.light.position.set(flare.x + swing, y, flare.z)
      flare.light.intensity =
        power * 74 * (0.92 + 0.08 * Math.sin(flare.age * 31))
      flare.star.position.copy(flare.light.position)
      flare.star.scale.setScalar(Math.max(0.001, power * 2.2))
    }
    this.fill.intensity = 0.13 + lit * 0.16 + flash * 0.1 + this.fall * 0.5
    this.sky.material.uniforms.time!.value = frame.still ? 0 : frame.clock
    this.sky.material.uniforms.flash!.value =
      lit * 3 + this.fall * 8 * frame.soft
    this.walls.forEach((wall, i) =>
      wall.color
        .setRGB(
          0.12 + lit * 0.32 + flash * 0.55,
          0.17 + lit * 0.4 + flash * 0.3,
          0.15 + lit * 0.32 + flash * 0.12,
        )
        .multiplyScalar(0.6 + i * 0.25 + this.fall * frame.soft),
    )
    this.shots.forEach((shot, i) => {
      shot.age += frame.delta
      const seen = shot.age > 0 && shot.age < 0.62
      this.dummy.position
        .copy(shot.from)
        .addScaledVector(shot.way, seen ? 1.4 + shot.age * 75 : 0)
      if (!seen) this.dummy.position.y = -50
      this.dummy.lookAt(
        this.dummy.position.x - shot.way.x,
        this.dummy.position.y - shot.way.y,
        this.dummy.position.z - shot.way.z,
      )
      this.dummy.scale.set(1, 1, 1 + Math.max(0, shot.age) * 2)
      this.dummy.updateMatrix()
      this.rounds.setMatrixAt(i, this.dummy.matrix)
    })
    this.rounds.instanceMatrix.needsUpdate = true
  }
  landing(side: number, near: number) {
    return { at: V(side * 15, 0.3, -30 + near * 8), size: 8 }
  }
}

export type PlaceId = 'hall' | 'jungle' | 'marsh' | 'village' | 'perimeter'
const SET_FOR: Partial<Record<NamPlace, PlaceId>> = {
  hall: 'hall',
  finale: 'hall',
  quiet: 'jungle',
  treeline: 'jungle',
  marsh: 'marsh',
  village: 'village',
  dark: 'perimeter',
}
/** Backstage and the empty hall afterwards are the same hall. */
export const setFor = (place: NamPlace): PlaceId => SET_FOR[place] ?? 'hall'
export function buildPlace(
  id: PlaceId,
  kit: Kit,
  flora: Flora,
  flame: SheetTexture,
): Place {
  switch (id) {
    case 'hall':
      return new Hall(kit, flora, flame)
    case 'jungle':
      return new Jungle(kit, flora, flame)
    case 'marsh':
      return new Marsh(kit, flora)
    case 'village':
      return new Village(kit, flora, flame)
    case 'perimeter':
      return new Perimeter(kit, flora)
  }
}
