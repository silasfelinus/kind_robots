// Materials and small building tools for the theatre: carved gilding, velvet,
// lacquer and brass, the room they reflect, and a sculptor that gathers many
// small pieces into one mesh for each material.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function canvasTexture(
  width: number,
  height: number,
  paint: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  color = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!, width, height)
  const texture = new THREE.CanvasTexture(canvas)
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

/** Scrollwork, light where it stands proud: a bump map for carved gilding. */
function filigree(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#4a4a4a'
  g.fillRect(0, 0, w, h)
  g.lineCap = 'round'
  const curl = (
    x: number,
    y: number,
    r: number,
    turn: number,
    flip: number,
  ) => {
    for (const [width, tone] of [
      [r * 0.34, '#8a8a8a'],
      [r * 0.18, '#f2f2f2'],
    ] as const) {
      g.lineWidth = width
      g.strokeStyle = tone
      g.beginPath()
      for (let i = 0; i <= 40; i++) {
        const t = i / 40
        const angle = turn + flip * t * Math.PI * 2.6
        const reach = r * (1 - t * 0.82)
        const px = x + Math.cos(angle) * reach
        const py = y + Math.sin(angle) * reach
        if (i) g.lineTo(px, py)
        else g.moveTo(px, py)
      }
      g.stroke()
    }
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(x, y, r * 0.16, 0, Math.PI * 2)
    g.fill()
  }
  const cell = w / 4
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < Math.round(h / cell); j++) {
      const x = (i + 0.5) * cell
      const y = (j + 0.5) * cell
      const flip = (i + j) % 2 ? 1 : -1
      curl(x - cell * 0.2, y, cell * 0.24, 0, flip)
      curl(x + cell * 0.24, y + cell * 0.1, cell * 0.17, Math.PI, -flip)
      g.fillStyle = '#d8d8d8'
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2
        g.beginPath()
        g.ellipse(
          x + Math.cos(a) * cell * 0.07 + cell * 0.02,
          y - cell * 0.34 + Math.sin(a) * cell * 0.07,
          cell * 0.06,
          cell * 0.035,
          a,
          0,
          Math.PI * 2,
        )
        g.fill()
      }
    }
}

export type Kit = ReturnType<typeof createKit>

/** The room the brass reflects: dark, with warm lamps above and colour at the sides. */
export function buildReflections(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene()
  const add = (
    color: number,
    strength: number,
    size: readonly [number, number],
    at: readonly [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(strength),
        side: THREE.DoubleSide,
      }),
    )
    mesh.position.set(at[0], at[1], at[2])
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 12),
    new THREE.MeshBasicMaterial({ color: 0x140b12, side: THREE.BackSide }),
  )
  room.add(shell)
  add(0xffdca0, 7, [5, 1.2], [0, 8, 3])
  add(0xffe9c8, 5, [1, 5], [-7, 4, 3])
  add(0xffc27a, 5, [1, 5], [7, 4, 3])
  add(0xff5a7a, 2.4, [5, 2], [-7, 1, -5])
  add(0x5ab4ff, 2, [5, 2], [7, 1, -5])
  add(0xffa94d, 2.6, [9, 2.5], [0, 3, -9])
  add(0x3a2030, 1, [14, 14], [0, -6, 0])
  const pmrem = new THREE.PMREMGenerator(renderer)
  const texture = pmrem.fromScene(room, 0.025).texture
  room.traverse((node) => {
    const mesh = node as THREE.Mesh
    mesh.geometry?.dispose()
    ;(mesh.material as THREE.Material | undefined)?.dispose()
  })
  pmrem.dispose()
  return texture
}

export function createKit() {
  const carving = canvasTexture(512, 512, filigree, false)
  carving.wrapS = carving.wrapT = THREE.RepeatWrapping
  const materials = {
    gold: new THREE.MeshStandardMaterial({
      color: 0xd99a35,
      metalness: 1,
      roughness: 0.34,
    }),
    carved: new THREE.MeshStandardMaterial({
      color: 0xd29130,
      metalness: 1,
      roughness: 0.4,
      bumpMap: carving,
      bumpScale: 5,
    }),
    velvet: new THREE.MeshPhysicalMaterial({
      color: 0x7a0a1c,
      roughness: 0.85,
      sheen: 1,
      sheenColor: new THREE.Color(0xff5a5a),
      sheenRoughness: 0.4,
      side: THREE.DoubleSide,
    }),
    lacquer: new THREE.MeshPhysicalMaterial({
      color: 0x0b0a10,
      roughness: 0.28,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
    plaster: new THREE.MeshStandardMaterial({
      color: 0x4b1a26,
      roughness: 0.8,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x5b6070,
      metalness: 0.9,
      roughness: 0.42,
    }),
    ivory: new THREE.MeshPhysicalMaterial({
      color: 0xcfc2a8,
      roughness: 0.42,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xc3cad6,
      metalness: 1,
      roughness: 0.24,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xe9edf4,
      metalness: 1,
      roughness: 0.15,
    }),
    lamp: new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffc777).multiplyScalar(2.2),
    }),
  }
  return {
    materials,
    dispose() {
      carving.dispose()
      for (const material of Object.values(materials)) material.dispose()
    },
  }
}

export type KitMaterial = keyof Kit['materials']

type Place = {
  at?: readonly [number, number, number]
  turn?: readonly [number, number, number]
  scale?: number | readonly [number, number, number]
}

/** Collects pieces by material and casts each pile as one mesh. */
export class Sculptor {
  private readonly piles = new Map<KitMaterial, THREE.BufferGeometry[]>()

  add(
    material: KitMaterial,
    geometry: THREE.BufferGeometry,
    place: Place = {},
  ) {
    const matrix = new THREE.Matrix4()
    const scale = place.scale ?? 1
    matrix.compose(
      new THREE.Vector3(...(place.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(...(place.turn ?? [0, 0, 0])),
      ),
      typeof scale === 'number'
        ? new THREE.Vector3(scale, scale, scale)
        : new THREE.Vector3(...scale),
    )
    const piece = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    piece.applyMatrix4(matrix)
    for (const name of Object.keys(piece.attributes))
      if (!['position', 'normal', 'uv'].includes(name))
        piece.deleteAttribute(name)
    const pile = this.piles.get(material) ?? []
    pile.push(piece)
    this.piles.set(material, pile)
    geometry.dispose()
    return this
  }

  cast(kit: Kit, options: { shadow?: boolean } = {}): THREE.Group {
    const group = new THREE.Group()
    for (const [material, pile] of this.piles) {
      const merged = mergeGeometries(pile, false)
      for (const piece of pile) piece.dispose()
      const mesh = new THREE.Mesh(merged, kit.materials[material])
      mesh.castShadow = mesh.receiveShadow = !!options.shadow
      group.add(mesh)
    }
    this.piles.clear()
    return group
  }
}

/** A tube bent through points: triangles, moustaches, pipes. */
export function tube(
  points: readonly (readonly [number, number, number])[],
  radius: number,
  closed = false,
  detail = 64,
  tension = 0.5,
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    closed,
    'catmullrom',
    tension,
  )
  return new THREE.TubeGeometry(curve, detail, radius, 10, closed)
}

/** An orchestral triangle: rounded corners, open at the lower left. Side length `size`, centred. */
export function trianglePath(
  size: number,
  bend = 0.12,
): THREE.CurvePath<THREE.Vector3> {
  const r = size / Math.sqrt(3)
  const corner = (angle: number) =>
    new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0)
  const top = corner(Math.PI / 2)
  const right = corner(-Math.PI / 6)
  const left = corner((-Math.PI * 5) / 6)
  const path = new THREE.CurvePath<THREE.Vector3>()
  const toward = (a: THREE.Vector3, b: THREE.Vector3, t: number) =>
    a.clone().lerp(b, t)
  const bendAt = (a: THREE.Vector3, c: THREE.Vector3, b: THREE.Vector3) =>
    path.add(
      new THREE.QuadraticBezierCurve3(
        toward(c, a, bend),
        c,
        toward(c, b, bend),
      ),
    )
  // From the open corner along the base, up the right, down the left.
  const start = toward(left, right, 0.07)
  path.add(new THREE.LineCurve3(start, toward(right, left, bend)))
  bendAt(left, right, top)
  path.add(
    new THREE.LineCurve3(toward(right, top, bend), toward(top, right, bend)),
  )
  bendAt(right, top, left)
  path.add(
    new THREE.LineCurve3(toward(top, left, bend), toward(left, top, 0.035)),
  )
  return path
}

export function triangleGeometry(
  size: number,
  thickness: number,
  detail = 150,
) {
  return new THREE.TubeGeometry(
    trianglePath(size) as unknown as THREE.Curve<THREE.Vector3>,
    detail,
    thickness,
    14,
    false,
  )
}

/** A cowbell: a tapered box with soft edges, open at the mouth. Height 1, mouth down. */
export function cowbellGeometry(open = true): THREE.BufferGeometry {
  const rings = [
    [0.5, 0.29, 0.15],
    [0.47, 0.32, 0.17],
    [-0.44, 0.47, 0.27],
    [-0.5, 0.5, 0.3],
    ...(open
      ? [
          [-0.5, 0.45, 0.25],
          [0.4, 0.27, 0.13],
        ]
      : []),
  ] as const
  const around = 48
  const positions: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  const outline = (angle: number, w: number, d: number) => {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const power = 0.32
    return [
      Math.sign(c) * Math.abs(c) ** power * w,
      Math.sign(s) * Math.abs(s) ** power * d,
    ] as const
  }
  rings.forEach(([y, w, d], ring) => {
    for (let i = 0; i <= around; i++) {
      const [x, z] = outline((i / around) * Math.PI * 2, w!, d!)
      positions.push(x, y!, z)
      uvs.push(i / around, ring / (rings.length - 1))
    }
  })
  const row = around + 1
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let i = 0; i < around; i++) {
      const a = ring * row + i
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
    }
  const top = positions.length / 3
  positions.push(0, 0.52, 0)
  uvs.push(0.5, 0)
  for (let i = 0; i < around; i++) index.push(top, i + 1, i)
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
