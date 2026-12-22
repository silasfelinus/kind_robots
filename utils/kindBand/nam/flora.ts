// Everything that grows: palms, banana, bamboo, elephant grass, reeds and the
// wall of forest behind them. Leaves are painted once and cut out; each kind
// is one instanced mesh a material, bent by one shared wind.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { canvasTexture, seeded } from '../stage/kit'

type Paint = CanvasRenderingContext2D

const shade = (random: () => number, dark: string, light: string) =>
  random() > 0.5 ? dark : light

function frondPaint(g: Paint, w: number, h: number) {
  const random = seeded(3)
  g.clearRect(0, 0, w, h)
  g.lineCap = 'round'
  // A spine up the middle, with leaflets hanging off both sides.
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < 70; i++) {
      const t = i / 70
      const y = h * (0.985 - t * 0.95)
      const reach =
        w *
        0.49 *
        Math.sin(Math.min(1, t * 1.5 + 0.16) * 1.5708) *
        (1 - t ** 3 * 0.75)
      for (const side of [-1, 1]) {
        const drop = h * (0.075 - t * 0.12) + (random() - 0.5) * h * 0.022
        g.strokeStyle = shade(
          random,
          ['#1d3417', '#2c4a1e', '#3d6428'][pass]!,
          ['#26421b', '#375a23', '#5b8436'][pass]!,
        )
        g.lineWidth = w * (0.024 - pass * 0.006) * (1 - t * 0.4)
        g.beginPath()
        g.moveTo(w / 2, y)
        g.quadraticCurveTo(
          w / 2 + side * reach * 0.55,
          y - h * 0.022,
          w / 2 + side * reach * (0.86 + random() * 0.14),
          y + drop,
        )
        g.stroke()
      }
    }
  g.strokeStyle = '#7c8a4a'
  g.lineWidth = w * 0.022
  g.beginPath()
  g.moveTo(w / 2, h)
  g.lineTo(w / 2, h * 0.04)
  g.stroke()
}

function bananaPaint(g: Paint, w: number, h: number) {
  const random = seeded(9)
  g.clearRect(0, 0, w, h)
  const half = (t: number) =>
    w * 0.46 * Math.sin(Math.min(1, t * 1.25 + 0.05) * Math.PI * 0.94) ** 0.6
  for (let i = 0; i < 150; i++) {
    const t = i / 150
    const y = h * (0.97 - t * 0.94)
    // Torn along the veins, as every banana leaf in the wind is.
    for (const side of [-1, 1]) {
      if (random() < 0.09) continue
      const reach = half(t) * (0.93 + random() * 0.07)
      const tone = g.createLinearGradient(w / 2, 0, w / 2 + side * reach, 0)
      tone.addColorStop(0, '#7fa04a')
      tone.addColorStop(0.2, shade(random, '#4c7a2c', '#588a34'))
      tone.addColorStop(1, shade(random, '#2f5520', '#3f6a28'))
      g.strokeStyle = tone
      g.lineWidth = h * 0.0088
      g.beginPath()
      g.moveTo(w / 2, y)
      g.lineTo(w / 2 + side * reach, y - h * 0.035)
      g.stroke()
    }
  }
  g.strokeStyle = '#b9c77a'
  g.lineWidth = w * 0.035
  g.beginPath()
  g.moveTo(w / 2, h)
  g.lineTo(w / 2, h * 0.04)
  g.stroke()
}

function bladesPaint(tones: readonly string[], count: number, seed: number) {
  return (g: Paint, w: number, h: number) => {
    const random = seeded(seed)
    g.clearRect(0, 0, w, h)
    for (let i = 0; i < count; i++) {
      const x = w * (0.12 + random() * 0.76)
      const tall = h * (0.45 + random() * 0.53)
      const lean = (random() - 0.5) * w * 0.5
      const wide = w * (0.008 + random() * 0.012)
      g.fillStyle = tones[Math.floor(random() * tones.length)]!
      g.beginPath()
      g.moveTo(x - wide, h)
      g.quadraticCurveTo(x - wide * 0.7, h - tall * 0.55, x + lean, h - tall)
      g.quadraticCurveTo(x + wide * 0.7, h - tall * 0.5, x + wide, h)
      g.fill()
    }
  }
}

/** Broad leaves on short stems, fanned up out of one root, back ones first. */
function brushPaint(g: Paint, w: number, h: number) {
  const random = seeded(17)
  g.clearRect(0, 0, w, h)
  for (let i = 0; i < 74; i++) {
    const depth = i / 74
    const a = Math.PI * (0.08 + random() * 0.84)
    const far = (0.95 - depth * 0.62) * (0.72 + random() * 0.28)
    const x = w / 2 + Math.cos(a) * far * w * 0.36
    const y = h * 0.99 - Math.sin(a) * far * h * 0.74
    const long = w * (0.075 + random() * 0.06)
    const lit = 10 + depth * 13 + random() * 7
    const hue = 74 + random() * 34
    g.strokeStyle = `hsl(${hue} 22% ${lit * 0.6}%)`
    g.lineWidth = w * 0.006
    g.beginPath()
    g.moveTo(w / 2, h)
    g.quadraticCurveTo(w / 2 + (x - w / 2) * 0.3, y + (h - y) * 0.3, x, y)
    g.stroke()
    g.save()
    g.translate(x, y)
    g.rotate(-a + (random() - 0.5) * 1.1)
    for (const [grow, tone] of [
      [1.12, `hsl(${hue} 30% ${lit * 0.36}%)`],
      [1, `hsl(${hue} ${26 + random() * 16}% ${lit}%)`],
    ] as const) {
      g.fillStyle = tone
      g.beginPath()
      g.moveTo(-long * 0.5 * grow, 0)
      g.quadraticCurveTo(long * 0.1, -long * 0.46 * grow, long * 1.15 * grow, 0)
      g.quadraticCurveTo(long * 0.1, long * 0.46 * grow, -long * 0.5 * grow, 0)
      g.fill()
    }
    g.strokeStyle = `hsl(${hue} 26% ${lit * 1.5}%)`
    g.lineWidth = w * 0.0035
    g.beginPath()
    g.moveTo(-long * 0.4, 0)
    g.lineTo(long, 0)
    g.stroke()
    g.restore()
  }
}

/** A far wall of trees: crowns piled on crowns, ragged at the top. */
function wallPaint(g: Paint, w: number, h: number) {
  const random = seeded(29)
  g.clearRect(0, 0, w, h)
  const crown = (x: number, y: number, r: number, tone: string) => {
    g.fillStyle = tone
    for (let i = 0; i < 46; i++) {
      const a = random() * Math.PI * 2
      const d = Math.sqrt(random()) * r
      for (const wrap of [-w, 0, w]) {
        g.beginPath()
        g.ellipse(
          x + wrap + Math.cos(a) * d,
          y + Math.sin(a) * d * 0.72,
          r * (0.1 + random() * 0.17),
          r * (0.07 + random() * 0.1),
          random() * 3,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
  }
  for (let layer = 0; layer < 4; layer++) {
    const tone = ['#151f1a', '#1a2a1e', '#223522', '#2b4227'][layer]!
    for (let i = 0; i < 26; i++)
      crown(
        ((i + random()) / 26) * w,
        h * (0.24 + layer * 0.17 + random() * 0.14),
        h * (0.1 + random() * 0.09),
        tone,
      )
    g.fillStyle = tone
    g.fillRect(0, h * (0.42 + layer * 0.16), w, h)
  }
  // Palms standing out of it.
  for (let i = 0; i < 9; i++) {
    const x = ((i + random() * 0.8) / 9) * w
    const y = h * (0.07 + random() * 0.16)
    g.strokeStyle = '#131c17'
    g.lineWidth = h * 0.012
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + h * 0.02, h * 0.4, x - h * 0.03, h * 0.7)
    g.stroke()
    g.lineWidth = h * 0.009
    for (let f = 0; f < 11; f++) {
      const a = Math.PI + (f / 10) * Math.PI
      const r = h * (0.1 + random() * 0.05)
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(
        x + Math.cos(a) * r * 0.7,
        y + Math.sin(a) * r * 0.8,
        x + Math.cos(a) * r * 1.2,
        y + Math.sin(a) * r * 0.2 + r * 0.35,
      )
      g.stroke()
    }
  }
}

/** A leaf that arches out and down from its foot. Length 1 along the arc. */
function archedLeaf(
  width: number,
  length: number,
  rise: number,
  fall: number,
): THREE.BufferGeometry {
  const steps = 6
  const geometry = new THREE.PlaneGeometry(width, length, 2, steps)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / length + 0.5
    const side = p.getX(i) / width
    const out = Math.sin(t * 1.35) * length * 0.8
    const up = rise * Math.sin(t * Math.PI * 0.62) - fall * t * t
    p.setXYZ(i, p.getX(i), up - Math.abs(side) * width * 0.22, out)
  }
  geometry.computeVertexNormals()
  return geometry
}

const lay = (
  geometry: THREE.BufferGeometry,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0],
  scale = 1,
) =>
  geometry.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')),
      new THREE.Vector3(scale, scale, scale),
    ),
  )

/** Rounds the light over a plant, so flat cards read as one full shape. */
function roundNormals(geometry: THREE.BufferGeometry, centre: THREE.Vector3) {
  const p = geometry.getAttribute('position')
  const n = geometry.getAttribute('normal')
  const out = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    out.fromBufferAttribute(p, i).sub(centre).normalize()
    out.y += 0.35
    out.normalize()
    n.setXYZ(i, out.x, out.y, out.z)
  }
  return geometry
}

/** Bakes the dark at the heart of a plant and the light at its tips. */
function shaded(
  geometry: THREE.BufferGeometry,
  light: (x: number, y: number, z: number) => number,
) {
  const p = geometry.getAttribute('position')
  const tones = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const v = Math.min(1, Math.max(0, light(p.getX(i), p.getY(i), p.getZ(i))))
    tones.set([v, v, v * 0.94], i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3))
  return geometry
}

const PALM_TALL = 8

function palm() {
  const random = seeded(31)
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.3, 0),
    new THREE.Vector3(0.22, 2.4, 0.05),
    new THREE.Vector3(0.75, 5.2, 0.1),
    new THREE.Vector3(1.5, PALM_TALL, 0.1),
  ])
  const trunk = new THREE.TubeGeometry(path, 22, 0.17, 8, false)
  const p = trunk.getAttribute('position')
  const uv = trunk.getAttribute('uv')
  const middle = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i)
    path.getPointAt(Math.min(1, t), middle)
    // Fat at the foot, and ringed where old leaves came away.
    const girth = 1.5 - t * 0.75 + 0.1 * (1 - ((t * 24) % 1))
    p.setXYZ(
      i,
      middle.x + (p.getX(i) - middle.x) * girth,
      p.getY(i),
      middle.z + (p.getZ(i) - middle.z) * girth,
    )
  }
  trunk.computeVertexNormals()
  const top = path.getPoint(1)
  const leaves: THREE.BufferGeometry[] = []
  for (let i = 0; i < 17; i++) {
    const low = i / 17
    leaves.push(
      lay(
        archedLeaf(1.5, 3.7, 1.7 - low * 1.5, 1.7 + low * 1.5),
        [top.x, top.y, top.z],
        [0, i * 2.4 + random() * 0.4, 0],
        0.85 + random() * 0.3,
      ),
    )
  }
  return {
    trunk,
    leaves: shaded(
      roundNormals(
        mergeGeometries(leaves)!,
        new THREE.Vector3(top.x, top.y - 0.6, top.z),
      ),
      (x, y, z) =>
        0.22 + Math.hypot(x - top.x, z - top.z) * 0.24 + (y - top.y) * 0.12,
    ),
  }
}

function banana() {
  const random = seeded(37)
  const leaves: THREE.BufferGeometry[] = []
  for (let i = 0; i < 9; i++)
    leaves.push(
      lay(
        archedLeaf(0.72, 2.7, 2.1 - i * 0.12, 1 + i * 0.13),
        [0, 1.1 - i * 0.03, 0],
        [0, i * 2.4 + random() * 0.5, 0],
        0.8 + random() * 0.35,
      ),
    )
  const trunk = new THREE.CylinderGeometry(0.1, 0.17, 1.4, 9)
  trunk.translate(0, 0.6, 0)
  return {
    trunk,
    leaves: shaded(
      roundNormals(mergeGeometries(leaves)!, new THREE.Vector3(0, 0.9, 0)),
      (x, y, z) => 0.16 + Math.hypot(x, z) * 0.3 + (y - 1) * 0.26,
    ),
  }
}

/** Cards crossed at the foot. */
function tuft(width: number, height: number, cards: number, lean = 0) {
  const pieces: THREE.BufferGeometry[] = []
  for (let i = 0; i < cards; i++) {
    const card = new THREE.PlaneGeometry(width, height, 1, 3)
    card.translate(0, height / 2, 0)
    pieces.push(lay(card, [0, 0, 0], [lean, (i / cards) * Math.PI + 0.3, 0]))
  }
  return shaded(
    roundNormals(
      mergeGeometries(pieces)!,
      new THREE.Vector3(0, -height * 0.4, 0),
    ),
    (_, y) => 0.08 + (y / height) * 0.98,
  )
}

function bamboo() {
  const random = seeded(43)
  const canes: THREE.BufferGeometry[] = []
  const leaves: THREE.BufferGeometry[] = []
  for (let i = 0; i < 9; i++) {
    const a = random() * Math.PI * 2
    const r = random() * 0.5
    const tall = 5 + random() * 2.6
    const lean = 0.05 + random() * 0.13
    const cane = new THREE.CylinderGeometry(0.03, 0.05, tall, 6, 12)
    const p = cane.getAttribute('position')
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) / tall + 0.5
      const ring = 1 + 0.18 * (Math.abs(((t * 12) % 1) - 0.5) > 0.42 ? 1 : 0)
      p.setX(k, p.getX(k) * ring + t * t * lean * tall)
      p.setZ(k, p.getZ(k) * ring)
    }
    cane.translate(0, tall / 2, 0)
    canes.push(lay(cane, [Math.cos(a) * r, 0, Math.sin(a) * r], [0, a, 0]))
    for (let k = 0; k < 4; k++) {
      const t = 0.5 + k * 0.15
      const card = new THREE.PlaneGeometry(1.7, 1.1)
      leaves.push(
        lay(
          card,
          [
            Math.cos(a) * r + Math.cos(a) * t * t * lean * tall,
            t * tall,
            Math.sin(a) * r - Math.sin(a) * t * t * lean * tall,
          ],
          [random() * 0.5 - 0.7, random() * 6.3, 0],
        ),
      )
    }
  }
  return {
    canes: mergeGeometries(canes)!,
    leaves: shaded(
      roundNormals(mergeGeometries(leaves)!, new THREE.Vector3(0, 3.6, 0)),
      (_, y) => 0.1 + y * 0.12,
    ),
  }
}

export type Plant = 'palm' | 'banana' | 'grass' | 'reed' | 'brush' | 'bamboo'

export type Spot = {
  x: number
  z: number
  y?: number
  size?: number
  turn?: number
}

export class Flora {
  /** Seconds, and how hard it blows. */
  readonly wind = { value: 0 }
  readonly gust = { value: 1 }
  readonly wall: THREE.Texture
  private readonly parts: Record<
    Plant,
    { geometry: THREE.BufferGeometry; material: THREE.Material }[]
  >
  private readonly owned: { dispose(): void }[] = []

  constructor() {
    const leaf = (
      texture: THREE.Texture,
      sway: number,
      options: THREE.MeshStandardMaterialParameters = {},
    ) => {
      const material = new THREE.MeshStandardMaterial({
        map: texture,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.62,
        vertexColors: true,
        color: 0xb4b8a6,
        ...options,
      })
      this.blow(material, sway)
      this.owned.push(texture, material)
      return material
    }
    const frond = leaf(canvasTexture(256, 512, frondPaint), 0.05)
    const big = leaf(canvasTexture(256, 512, bananaPaint), 0.06)
    const grass = leaf(
      canvasTexture(
        256,
        256,
        bladesPaint(['#33491f', '#476127', '#5d7a31', '#7c8a45'], 90, 5),
      ),
      0.12,
    )
    const reed = leaf(
      canvasTexture(
        256,
        256,
        bladesPaint(['#2c3b26', '#42522f', '#5e6a3c', '#8a8552'], 46, 7),
      ),
      0.05,
    )
    const brush = leaf(canvasTexture(512, 512, brushPaint), 0.05)
    const bark = new THREE.MeshStandardMaterial({
      color: 0x4d4234,
      roughness: 0.95,
    })
    const green = new THREE.MeshStandardMaterial({
      color: 0x5c6b35,
      roughness: 0.6,
    })
    this.owned.push(bark, green)
    const p = palm()
    const b = banana()
    const c = bamboo()
    this.parts = {
      palm: [
        { geometry: p.trunk, material: bark },
        { geometry: p.leaves, material: frond },
      ],
      banana: [
        { geometry: b.trunk, material: green },
        { geometry: b.leaves, material: big },
      ],
      bamboo: [
        { geometry: c.canes, material: green },
        { geometry: c.leaves, material: brush },
      ],
      grass: [{ geometry: tuft(1.5, 1.35, 3), material: grass }],
      reed: [{ geometry: tuft(1.1, 1.7, 3), material: reed }],
      brush: [{ geometry: tuft(2.1, 1.75, 4, -0.1), material: brush }],
    }
    for (const parts of Object.values(this.parts))
      for (const { geometry } of parts) this.owned.push(geometry)
    this.wall = canvasTexture(2048, 512, wallPaint)
    this.wall.wrapS = THREE.RepeatWrapping
    this.owned.push(this.wall)
  }

  private blow(material: THREE.MeshStandardMaterial, sway: number) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.wind = this.wind
      shader.uniforms.gust = this.gust
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float wind;\nuniform float gust;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 root = instanceMatrix[3].xyz;
          #else
            vec3 root = vec3(0.0);
          #endif
          float high = max(0.0, transformed.y);
          float lean = high * ${sway.toFixed(3)} * gust;
          transformed.x += lean * (sin(wind * 1.3 + root.x * 0.6 + root.z * 0.4) + 0.4 * sin(wind * 3.7 + position.z * 2.0 + root.x));
          transformed.z += lean * 0.6 * sin(wind * 1.7 + root.z * 0.7 + position.x);`,
        )
      // Leaves glow a little when the light is behind them.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        normal = normalize(vNormal);
        nonPerturbedNormal = normal;`,
      )
    }
  }

  plant(
    kind: Plant,
    spots: readonly Spot[],
    options: { shadow?: boolean; tint?: number } = {},
  ): THREE.Group {
    const group = new THREE.Group()
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    const random = seeded(spots.length * 7 + kind.length)
    for (const { geometry, material } of this.parts[kind]) {
      const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
      const again = seeded(5)
      spots.forEach((spot, i) => {
        dummy.position.set(spot.x, spot.y ?? -0.07, spot.z)
        dummy.rotation.set(0, spot.turn ?? again() * Math.PI * 2, 0)
        const size = (spot.size ?? 1) * (0.88 + again() * 0.24)
        dummy.scale.set(size, size * (0.92 + again() * 0.16), size)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        color.set(options.tint ?? 0xffffff)
        mesh.setColorAt(i, color.multiplyScalar(0.72 + random() * 0.42))
      })
      mesh.castShadow = !!options.shadow
      mesh.receiveShadow = false
      mesh.frustumCulled = false
      this.owned.push(mesh)
      group.add(mesh)
    }
    return group
  }

  dispose() {
    for (const thing of this.owned) thing.dispose()
  }
}
