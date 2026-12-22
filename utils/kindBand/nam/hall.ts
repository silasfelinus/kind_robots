// Carnegie Hall as it was built and lit in tools/nam-set (Holodeck): Herman at
// the back of the stage with the percussion, an empty orchestra, the arch, the
// house. The light on every wall was worked out beforehand, one group of lamps
// at a time, so here each group only has to be turned up or down.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { HALL_DEPTH, RISE_GLSL, hallState } from '../hero/nam/hall'
import type { HallCues, HallPlace, HallState } from '../hero/nam/hall'
import type { NamPlace } from '../hero/nam/night'
import { STUFF } from '../hero/nam/pieces'
import type { SetFiles } from '../hero/nam/pieces'
import { canvasTexture, seeded } from '../stage/kit'
import type { Kit } from '../stage/kit'
import { Flames, Motes } from './fire'
import type { FlameSpot, SheetTexture } from './fire'
import type { Flora, Spot } from './flora'
import { Owned, V, lightBeam, musicStand, scorePage, treeWall } from './places'
import type { Look, Place, PlaceFrame } from './places'

type Row = readonly number[]
type Layout = {
  /** x, y, z, yaw, size, then the light that falls there, by group. */
  places: Record<string, Row[]>
  /** x, y, z, yaw, then light. */
  seats: Row[]
  tiers: Row[][]
}
export type HallFiles = {
  nodes: Map<string, THREE.Mesh[]>
  pictures: Map<string, { color: THREE.Texture; relief: THREE.Texture }>
  layout: Layout
}

const NEAR_SEATS = 54

/** Unpacks what arrived. Anything that will not open is left out, like a file that never came. */
export async function openHall(files: SetFiles): Promise<HallFiles | null> {
  const loader = new GLTFLoader()
  const nodes: HallFiles['nodes'] = new Map()
  const pictures: HallFiles['pictures'] = new Map()
  const picture = async (name: string, color: boolean) => {
    const image = await createImageBitmap(
      new Blob([files.get(name)!], { type: 'image/webp' }),
      { imageOrientation: 'flipY', colorSpaceConversion: 'none' },
    )
    const texture = new THREE.Texture(image)
    texture.flipY = false
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.anisotropy = 4
    if (color) texture.colorSpace = THREE.SRGBColorSpace
    texture.needsUpdate = true
    return texture
  }
  const skip = () => undefined
  await Promise.all(
    [...files]
      .map(async ([name, data]) => {
        if (name.endsWith('.glb')) {
          const { scene } = await loader.parseAsync(data, '')
          for (const node of scene.children) {
            const meshes: THREE.Mesh[] = []
            node.traverse((one) => {
              if ((one as THREE.Mesh).isMesh) meshes.push(one as THREE.Mesh)
            })
            nodes.set(`${name.slice(0, -4)}/${node.name}`, meshes)
          }
        } else if (name.endsWith('-color.webp')) {
          const stuff = name.slice(0, -11)
          const [color, relief] = await Promise.all([
            picture(name, true),
            picture(`${stuff}-relief.webp`, false),
          ])
          pictures.set(stuff, { color, relief })
        }
      })
      .map((work) => work.catch(skip)),
  )
  try {
    const layout = JSON.parse(
      new TextDecoder().decode(files.get('hall-layout.json')),
    ) as Layout
    const core = ['hall-house/house', 'hall-tier/tiers', 'hall-arch/arch']
    return core.every((key) => nodes.get(key)?.length) &&
      nodes.has('hall-seat/far')
      ? { nodes, pictures, layout }
      : null
  } catch {
    return null
  }
}

function exitPaint(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#04140a'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#d8ffe4'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `700 ${h * 0.72}px Arial, sans-serif`
  g.fillText('EXIT', w / 2, h * 0.54, w * 0.86)
}
function programmePaint(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#f1e6cc'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = '#8f6a2c'
  g.lineWidth = w * 0.02
  g.strokeRect(w * 0.07, h * 0.05, w * 0.86, h * 0.9)
  g.beginPath()
  g.moveTo(w * 0.37, h * 0.56)
  g.lineTo(w * 0.69, h * 0.56)
  g.lineTo(w * 0.5, h * 0.33)
  g.lineTo(w * 0.34, h * 0.52)
  g.stroke()
  g.fillStyle = '#3a2a1a'
  g.textAlign = 'center'
  g.font = `600 ${h * 0.07}px Georgia, serif`
  g.fillText('CARNEGIE HALL', w / 2, h * 0.2)
  g.font = `italic ${h * 0.055}px Georgia, serif`
  g.fillText('tonight', w / 2, h * 0.7)
}

/** A lamp too bright to look at: a small heart and a long, faint falling off. */
function glarePaint(g: CanvasRenderingContext2D) {
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  glow.addColorStop(0, 'rgba(255,255,255,1)')
  glow.addColorStop(0.07, 'rgba(255,246,226,0.9)')
  glow.addColorStop(0.15, 'rgba(255,214,150,0.22)')
  glow.addColorStop(0.4, 'rgba(255,200,130,0.045)')
  glow.addColorStop(1, 'rgba(255,190,110,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, 128, 128)
}

const VERTEX_HEAD = /* glsl */ `
  attribute vec4 lit;
  #ifdef LIT_EACH
    attribute vec4 litHere;
  #endif
  uniform float uRise;
  uniform float uWind;
  uniform float uClock;
  varying vec4 vLit;
  varying float vDeep;
  ${RISE_GLSL}`
const VERTEX_PLACE = /* glsl */ `
  #include <begin_vertex>
  vLit = lit * lit;
  vec4 stands = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    stands = instanceMatrix * stands;
  #endif
  #ifdef LIT_EACH
    vLit *= litHere * litHere;
  #endif
  vDeep = stands.z;
  #ifdef RISES
    transformed.y -= stillToRise(stands.y, uRise);
  #endif
  #ifdef HANGS
    transformed.z += uWind * 0.09 * sin(stands.x * 1.7 + stands.y * 0.6 + uClock * 1.3) * (0.4 + 0.6 * sin(stands.x * 0.4 + uClock * 0.5));
  #endif`
const LIGHT_HEAD = /* glsl */ `
  uniform vec4 uPower;
  uniform vec3 uTone[4];
  uniform float uBank;
  varying vec4 vLit;
  varying float vDeep;
  vec3 lampLight() {
    vec4 on = vLit * uPower;
    on.z *= smoothstep(uBank - 1.5, uBank + 1.5, vDeep);
    return uTone[0] * on.x + uTone[1] * on.y + uTone[2] * on.z + uTone[3] * on.w;
  }`

class CarnegieHall extends Owned implements Place {
  readonly group = new THREE.Group()
  readonly look: Look = {
    fog: 0x0b0605,
    dense: 0.009,
    eye: 1.62,
    pitch: 0.075,
    speed: 0,
    exposure: 1,
    bloom: 0.4,
    low: new THREE.Color(0.016, 0.006, 0.002),
    high: new THREE.Color(1.03, 1, 0.95),
    rain: 0,
    heat: 0,
  }
  private readonly shared = {
    uPower: { value: new THREE.Vector4() },
    uTone: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uBank: { value: -99 },
    uRise: { value: 1 },
    uWind: { value: 0 },
    uClock: { value: 0 },
  }
  private readonly made = new Map<string, THREE.Material>()
  private readonly rings: { value: number }[] = [0, 1, 2].map(() => ({
    value: 1,
  }))
  private readonly drop = new THREE.Group()
  private readonly wing = new THREE.Group()
  private readonly band = new THREE.Group()
  private readonly after = new THREE.Group()
  private readonly thrown: {
    mesh: THREE.InstancedMesh
    home: THREE.Matrix4
  }[][] = []
  private readonly gifts = new THREE.Group()
  private landed = -1
  private readonly key: THREE.SpotLight
  private readonly fill: THREE.HemisphereLight
  private readonly lamp: THREE.PointLight
  private readonly gapTone: THREE.MeshBasicMaterial
  private readonly glare: { sprite: THREE.Sprite; base: number }[] = []
  private readonly cones: THREE.ShaderMaterial[] = []
  private readonly mist: THREE.ShaderMaterial
  private readonly mistMesh: THREE.Mesh
  private readonly glints: Motes
  private readonly wild = new THREE.Group()
  private readonly flames: Flames
  private readonly embers: Motes
  private readonly wallTone: THREE.MeshBasicMaterial
  private readonly fireLights: THREE.PointLight[] = []
  private place: HallPlace = 'hall'
  private cues: HallCues = {}
  private now: HallState = hallState('hall')
  private fall = 0
  private gleam = 0

  constructor(
    private readonly files: HallFiles,
    kit: Kit,
    flora: Flora,
    sheet: SheetTexture,
  ) {
    super()
    const { group } = this
    const { layout } = files
    for (const { color, relief } of files.pictures.values()) {
      this.keep(color)
      this.keep(relief)
    }
    const standing = (key: string, define: string, ring = -1) => {
      for (const mesh of files.nodes.get(key) ?? []) {
        const one = new THREE.Mesh(
          this.keep(this.ready(mesh)),
          this.surface(this.stuffOf(mesh), define, ring),
        )
        one.matrixAutoUpdate = false
        one.frustumCulled = false
        group.add(one)
      }
    }
    standing('hall-house/house', '')
    standing('hall-tier/tiers', 'RISES')
    standing('hall-tier/lamps', 'RISES')
    standing('hall-arch/arch', '')
    standing('hall-curtain/dress', 'HANGS')
    for (let ring = 0; ring < 3; ring++)
      standing(`hall-chandelier/ring-${ring + 1}`, 'RISES', ring)

    // ---- what stands on the stage
    const orchestra = ['strings', 'stand', 'timpani', 'bass', 'brass', 'harp']
    for (const [key, rows] of Object.entries(layout.places)) {
      const piece = key.split('/')[0]!.slice(5)
      const into =
        piece === 'curtain'
          ? this.drop
          : piece === 'wing'
            ? this.wing
            : piece === 'roses'
              ? this.gifts
              : piece === 'bulb' || piece === 'row-f'
                ? this.after
                : orchestra.includes(piece) || piece === 'podium'
                  ? this.band
                  : group
      const meshes = (files.nodes.get(key) ?? []).map((mesh) =>
        this.many(mesh, rows, into, piece === 'curtain' ? 'HANGS' : ''),
      )
      if (piece === 'roses')
        rows.forEach((_, i) =>
          this.thrown.push(
            meshes.map((mesh) => {
              const home = new THREE.Matrix4()
              mesh.getMatrixAt(i, home)
              return { mesh, home }
            }),
          ),
        )
    }
    // Row by row they were read; thrown, they land here and there.
    const toss = seeded(5)
    this.thrown.sort(() => toss() - 0.5)
    if (!files.nodes.has('hall-stand/his')) {
      const stand = musicStand(kit, this.keep(scorePage()))
      stand.position.set(-1.02, 0, -1.5)
      stand.rotation.y = 0.42
      this.band.add(stand)
    }
    group.add(this.drop, this.wing, this.band, this.after, this.gifts)

    // ---- the seats, the nearest of them upholstered in full
    const close = files.nodes.get('hall-seat/near')
    const seats = [...layout.seats].sort(
      (a, b) => Math.hypot(a[0]!, a[2]!) - Math.hypot(b[0]!, b[2]!),
    )
    const cut = close ? NEAR_SEATS : 0
    const lay = (meshes: readonly THREE.Mesh[], some: readonly Row[]) => {
      const rows = some.map((s) => [...s.slice(0, 4), 1, ...s.slice(4)])
      for (const mesh of meshes) this.many(mesh, rows, group, 'RISES')
    }
    if (close) lay(close, seats.slice(0, cut))
    lay(files.nodes.get('hall-seat/far')!, seats.slice(cut))

    // ---- light that has to move, or fall on things that do
    this.fill = new THREE.HemisphereLight(0xffe2ba, 0x3a1210, 0.2)
    const heart = new THREE.Object3D()
    heart.position.set(0, 0.6, -2.4)
    this.key = new THREE.SpotLight(0xffefd2, 260, 48, 0.2, 0.7, 1.4)
    this.key.position.set(1.8, 11.4, -30)
    this.key.target = heart
    this.lamp = new THREE.PointLight(0xffd9a0, 0, 26, 1.7)
    group.add(heart, this.key, this.fill, this.lamp)
    const star = this.keep(canvasTexture(128, 128, glarePaint))
    for (const [x, y, z, size] of [
      [1.8, 11.4, -30, 3.4],
      [-6.5, 9.7, -24.5, 2.4],
      [6.5, 9.7, -24.5, 2.4],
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
      this.glare.push({ sprite, base: size })
      const { mesh, material } = lightBeam(
        V(x, y, z),
        V(x * 0.12, 0.1, -4),
        size * 0.34,
      )
      this.keep(mesh.geometry)
      this.cones.push(this.keep(material))
      group.add(sprite, mesh)
    }
    // Opera glasses, programmes, a watch: the only sign of the house.
    this.glints = this.keep(new Motes(150, [17, 1.6, 20], 0xffe3b0, 0))
    this.glints.points.position.set(0, -1.1, -13)
    this.glints.material.uniforms.scale!.value = 34
    group.add(this.glints.points)

    // ---- the gold line under the curtain, and what it spills on the boards
    this.gapTone = this.keep(
      new THREE.MeshBasicMaterial({
        map: this.keep(
          canvasTexture(64, 128, (g, w, h) => {
            const spill = g.createLinearGradient(0, 0, 0, h)
            spill.addColorStop(0, '#fff')
            spill.addColorStop(0.06, 'rgba(255,255,255,0.5)')
            spill.addColorStop(0.4, 'rgba(255,255,255,0.12)')
            spill.addColorStop(1, 'rgba(255,255,255,0)')
            g.fillStyle = '#000'
            g.fillRect(0, 0, w, h)
            g.fillStyle = spill
            g.fillRect(0, 0, w, h)
          }),
        ),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    const spill = this.keep(new THREE.PlaneGeometry(14.4, 1.9))
    spill.rotateX(-Math.PI / 2)
    const gap = new THREE.Mesh(spill, this.gapTone)
    gap.position.set(0, 0.012, -1.5)
    gap.renderOrder = 3
    this.wing.add(gap)

    // ---- a breath of the marsh at the foot of the stage
    this.mist = this.keep(
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vAt;
          void main() {
            vUv = uv;
            vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vAt = at.xyz;
            gl_Position = projectionMatrix * viewMatrix * at;
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vAt;
          uniform float time;
          uniform float power;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
          }
          void main() {
            vec2 p = vec2(vAt.x * 0.5 + time * 0.12 + vAt.z, vUv.y * 1.6 - time * 0.05 + vAt.z * 3.0);
            float cloud = noise(p) * 0.6 + noise(p * 2.7 + 4.0) * 0.4;
            float edge = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
            gl_FragColor = vec4(vec3(0.5, 0.6, 0.62), smoothstep(0.3, 0.85, cloud) * edge * power);
          }`,
        uniforms: { time: { value: 0 }, power: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    )
    const card = this.keep(new THREE.PlaneGeometry(18, 1.5))
    const mist = this.keep(new THREE.InstancedMesh(card, this.mist, 4))
    for (let i = 0; i < 4; i++)
      mist.setMatrixAt(
        i,
        new THREE.Matrix4().makeTranslation(0, -0.25, -11 + i * 1.7),
      )
    mist.frustumCulled = false
    mist.renderOrder = 4
    this.mistMesh = mist
    group.add(mist)

    // ---- and what comes in with the last piece
    const random = seeded(8)
    const fires: FlameSpot[] = layout.tiers.flatMap((tier, k) =>
      tier
        .filter((_, i) => (i + k) % 2 === 1)
        .map(([x, y, z]) => ({
          x: x! * 1.04,
          y: y! + 0.8,
          z: z! - 0.3,
          size: 2.8 + random() * 2.4,
          smoke: 0.5,
        })),
    )
    for (let i = 0; i < 8; i++)
      fires.push({
        x: (random() < 0.5 ? -1 : 1) * (2.6 + random() * 5.5),
        y: -1.7,
        z: -15 - random() * 15,
        size: 2 + random() * 2.2,
        smoke: 0.8,
      })
    this.flames = this.keep(new Flames(sheet, fires))
    const palms: Spot[] = []
    const low: Spot[] = []
    for (let i = 0; i < 8; i++)
      palms.push({
        x: (i % 2 ? 1 : -1) * (3.6 + random() * 3.2),
        y: -1.9,
        z: -16.5 - random() * 14,
        size: 0.85 + random() * 0.45,
      })
    for (let i = 0; i < 100; i++)
      low.push({
        x: (random() - 0.5) * 17,
        y: -1.7,
        z: -13 - random() * 17,
        size: 0.8 + random() * 0.7,
      })
    // Water stands between the rows, and has the fires in it.
    const pool = this.keep(new THREE.PlaneGeometry(22, 17))
    pool.rotateX(-Math.PI / 2)
    const water = new THREE.Mesh(
      pool,
      this.keep(
        new THREE.MeshStandardMaterial({
          color: 0x2a1a10,
          roughness: 0.12,
          metalness: 0.75,
          envMapIntensity: 2.2,
        }),
      ),
    )
    water.position.set(0, -1.62, -20)
    this.wild.add(
      this.flames.mesh,
      water,
      flora.plant('palm', palms),
      flora.plant('grass', low),
      flora.plant(
        'banana',
        low.slice(0, 16).map((s) => ({ ...s, size: 0.9 })),
      ),
    )
    const wall = treeWall(flora, 25, 14, 0x6b3a1c)
    wall.mesh.position.set(0, -1.6, -18)
    this.wallTone = this.keep(wall.material)
    this.keep(wall.mesh.geometry)
    this.wild.add(wall.mesh)
    this.embers = this.keep(new Motes(420, [20, 13, 26], 0xffa030, 1.5))
    this.embers.points.position.set(0, -1, -6)
    this.wild.add(this.embers.points)
    for (const [x, z] of [
      [-7, -16],
      [7, -16],
    ] as const) {
      const fire = new THREE.PointLight(0xff6a22, 0, 26, 1.4)
      fire.position.set(x, 3.2, z)
      this.fireLights.push(fire)
      group.add(fire)
    }
    group.add(this.wild)
    this.enter('hall')
  }

  // ------------------------------------------------------------ building
  private stuffOf(mesh: THREE.Mesh) {
    return (mesh.material as THREE.Material).name
  }
  /** Light is kept where other files keep colour. */
  private ready(mesh: THREE.Mesh) {
    const geometry = mesh.geometry.clone()
    geometry.setAttribute('lit', geometry.getAttribute('color'))
    geometry.deleteAttribute('color')
    return geometry
  }
  private many(
    source: THREE.Mesh,
    rows: readonly Row[],
    into: THREE.Group,
    define: string,
  ) {
    const geometry = this.keep(this.ready(source))
    const mesh = this.keep(
      new THREE.InstancedMesh(
        geometry,
        this.surface(this.stuffOf(source), `LIT_EACH ${define}`.trim()),
        rows.length,
      ),
    )
    const lit = new Float32Array(rows.length * 4)
    const dummy = new THREE.Object3D()
    rows.forEach((row, i) => {
      dummy.position.set(row[0]!, row[1]!, row[2]!)
      dummy.rotation.y = row[3]!
      dummy.scale.setScalar(row[4]!)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      lit.set(row.slice(5, 9), i * 4)
    })
    geometry.setAttribute('litHere', new THREE.InstancedBufferAttribute(lit, 4))
    mesh.computeBoundingSphere()
    mesh.frustumCulled = !define.includes('RISES')
    into.add(mesh)
    return mesh
  }

  private surface(name: string, defines: string, ring = -1): THREE.Material {
    const key = `${name}|${defines}|${ring}`
    const known = this.made.get(key)
    if (known) return known
    const stuff = STUFF[name] ?? STUFF.dark!
    const flags = Object.fromEntries(
      defines
        .split(' ')
        .filter(Boolean)
        .map((flag) => [flag, '']),
    )
    const ringPower = this.rings[ring] ?? { value: 1 }
    let material: THREE.Material
    if (stuff.glow || name === 'page' || name === 'programme') {
      const glowing = !!stuff.glow && name !== 'page' && name !== 'programme'
      const map =
        name === 'exit'
          ? this.keep(canvasTexture(256, 112, exitPaint))
          : name === 'programme'
            ? this.keep(canvasTexture(256, 360, programmePaint))
            : null
      if (name === 'page') material = scorePage()
      else if (name === 'programme')
        material = new THREE.MeshStandardMaterial({ map, roughness: 0.9 })
      else
        material = new THREE.MeshBasicMaterial({
          color: stuff.color,
          map,
          fog: false,
        })
      if (name === 'lamp' || !glowing)
        this.wire(material, flags, ringPower, name === 'lamp' ? 'lamp' : 'page')
    } else {
      const pictures = stuff.map ? this.files.pictures.get(stuff.map) : null
      const plain = STUFF[name]!
      const standard = new THREE.MeshStandardMaterial({
        color: pictures || !stuff.map ? plain.color : FLAT[stuff.map],
        roughness: pictures || !stuff.map ? plain.rough : 0.5,
        metalness: plain.metal,
        map: pictures?.color ?? null,
        normalMap: pictures?.relief ?? null,
        side: name === 'velvet' || name === 'petal' ? THREE.DoubleSide : 0,
      })
      if (pictures) {
        flags.RELIEF = ''
        if (stuff.gilded) flags.GILDED = ''
      }
      if (stuff.nap) flags.NAP = stuff.nap.toFixed(2)
      this.wire(standard, flags, ringPower, 'wall')
      material = standard
    }
    this.made.set(key, this.keep(material))
    return material
  }

  /** Adds the lamps to one of three's own materials. */
  private wire(
    material: THREE.Material,
    defines: Record<string, string>,
    ring: { value: number },
    kind: 'wall' | 'lamp' | 'page',
  ) {
    material.defines = { ...material.defines, ...defines }
    material.customProgramCacheKey = () => kind + JSON.stringify(defines)
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.shared, { uRing: ring })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
        .replace('#include <begin_vertex>', VERTEX_PLACE)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <common>',
        `#include <common>\nuniform float uRing;\n${LIGHT_HEAD}`,
      )
      if (kind === 'lamp') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          /* glsl */ `
          vec4 on = vLit * uPower * vec4(1.0, uRing, smoothstep(uBank - 1.5, uBank + 1.5, vDeep), 1.0);
          diffuseColor.rgb *= 0.06 + 2.3 * (on.x + on.y + on.z);`,
        )
        return
      }
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
          #include <roughnessmap_fragment>
          #ifdef RELIEF
            float worked = texture2D(normalMap, vNormalMapUv).b;
            roughnessFactor *= worked;
          #endif`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          /* glsl */ `
          #include <metalnessmap_fragment>
          #ifdef GILDED
            metalnessFactor *= smoothstep(0.62, 0.5, worked);
          #endif`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #ifdef RELIEF
            vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
            mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy)));
            normal = normalize(tbn * mapN);
          #endif`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          /* glsl */ `
          #include <lights_fragment_maps>
          vec3 here = lampLight();
          float turn = 1.0;
          #ifdef LIT_EACH
            turn = 0.5 + 0.7 * max(0.0, dot(geometryNormal, normalize((viewMatrix * vec4(0.15, 0.85, 0.5, 0.0)).xyz)));
          #else
            turn = 0.72 + 0.4 * dot(geometryNormal, normalize(vNormal)) - 0.12;
          #endif
          irradiance += here * turn;
          #ifdef NAP
            irradiance += here * NAP * 3.0 * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0);
          #endif
          iblIrradiance *= 0.0;
          // The walls it mirrors are lit by the same lamps, whatever colour they are.
          radiance = here * (0.26 + 1.1 * dot(radiance, vec3(0.2126, 0.7152, 0.0722)));`,
        )
    }
  }

  // ---------------------------------------------------------- the evening
  enter(place: NamPlace) {
    const at = place as string
    this.place =
      at === 'finale' || at === 'backstage' || at === 'afterwards' ? at : 'hall'
    this.cues = {}
    this.fall = 0
    const wild = this.place === 'finale'
    this.look.fog = wild ? 0x240d05 : 0x0b0605
    this.look.dense = wild ? 0.012 : 0.009
    this.look.bloom = wild ? 0.34 : 0.4
    this.look.heat = wild ? 0.5 : 0
    this.landed = -1
    this.dress(hallState(this.place, this.cues))
  }
  stage(cues: HallCues) {
    this.cues = cues
  }
  lightUp(strength: number) {
    this.fall = Math.max(this.fall, strength)
  }
  struck(_lane: number, strength: number) {
    this.gleam = Math.max(this.gleam, strength)
  }

  /** Puts out or takes away whatever this moment needs. */
  private dress(state: HallState) {
    this.now = state
    const behind = this.place === 'backstage'
    this.drop.visible = behind && state.curtain < 0.995
    this.drop.position.y = state.curtain * 6.6
    this.wing.visible = behind
    // He walks past the ropes and the lamp, and they stay behind him.
    this.wing.position.z = behind ? state.curtain * 2.6 : 0
    this.band.visible = !state.swept
    this.after.visible = this.place === 'afterwards'
    this.wild.visible = this.place === 'finale' && state.fire > 0.02
    this.gifts.visible = state.roses > 0
    this.mistMesh.visible = state.mist > 0.01
    this.group.position.z = (state.walk - 1) * 2.4
  }
  private throwGifts(amount: number, still: boolean) {
    const at = amount * (this.thrown.length + 3)
    if (at === this.landed) return
    this.landed = at
    const lift = new THREE.Matrix4()
    const turn = new THREE.Matrix4()
    this.thrown.forEach((parts, i) => {
      const t = Math.min(1, Math.max(0, (at - i) / 3))
      const up = still ? (t > 0 ? 0 : 60) : t <= 0 ? 60 : 4.2 * (1 - t * t)
      for (const { mesh, home } of parts) {
        lift.makeTranslation(0, up, up > 50 ? 0 : -up * 0.8)
        turn.makeRotationX(up > 50 ? 0 : -up * 1.6)
        mesh.setMatrixAt(i % mesh.count, lift.multiply(home).multiply(turn))
        mesh.instanceMatrix.needsUpdate = true
      }
    })
  }

  update(frame: PlaceFrame) {
    const state = hallState(this.place, this.cues)
    this.dress(state)
    const { shared } = this
    const t = frame.still ? 0 : frame.clock
    this.fall *= Math.exp(-frame.delta * 2.4)
    this.gleam *= Math.exp(-frame.delta * 5)
    const e = frame.energy
    const flick = frame.still
      ? 1
      : 1 + 0.08 * Math.sin(t * 13) * Math.sin(t * 7.3)
    const flash = this.fall * frame.soft
    const mean = (state.rings[0] + state.rings[1] + state.rings[2]) / 3
    const warm = 0.88 + 0.24 * e
    const behind = this.place === 'backstage' ? 0.06 + 0.94 * state.curtain : 1
    const wild = this.place === 'finale'
    shared.uPower.value.set(
      state.stage * warm,
      mean * warm,
      state.house * warm * (state.fire ? flick : 1) + flash,
      state.bulb,
    )
    this.rings.forEach((ring, i) => {
      ring.value = state.rings[i]! / Math.max(0.01, mean)
    })
    const [stage, rings, house, bulb] = shared.uTone.value
    stage!
      .set(1, 0.82 - 0.06 * +wild, 0.58 - 0.14 * +wild)
      .multiplyScalar(2.7 * behind)
    rings!.set(1, 0.76, 0.46).multiplyScalar(3.6)
    house!
      .set(1, 0.7 - 0.2 * state.fire, 0.4 - 0.22 * state.fire)
      .multiplyScalar(3.2 + 1.2 * state.fire)
    bulb!.set(1, 0.76, 0.46).multiplyScalar(1.15)
    shared.uBank.value =
      state.bank >= 1
        ? -99
        : HALL_DEPTH.arch +
          2 +
          (HALL_DEPTH.back - HALL_DEPTH.arch - 4) * state.bank
    shared.uRise.value = state.rise
    shared.uWind.value = frame.still ? 0 : 0.12 + state.mist
    shared.uClock.value = t

    const lit = state.stage * behind
    this.key.intensity = lit * (60 + 40 * e) * (1 - 0.6 * state.fire)
    this.fill.intensity =
      0.05 + 0.16 * lit + (wild ? 2.4 - 1.7 * state.fire : 0) + 0.1 * state.bulb
    if (this.place === 'afterwards') {
      this.lamp.color.setHex(0xffd9a0)
      this.lamp.position.set(1, 1.8, -3.1)
      this.lamp.intensity = 5 * state.bulb
    } else {
      this.lamp.color.setHex(0xff2a12)
      this.lamp.position.set(-0.8, 1.42, -1.02)
      this.lamp.intensity = 0.9 * state.lamp
    }
    this.gapTone.color.setRGB(2.6, 1.55, 0.6).multiplyScalar(state.gap)
    for (const { sprite, base } of this.glare) {
      sprite.visible = lit > 0.05 && !state.swept
      sprite.scale.setScalar(
        base * lit * (0.9 + 0.1 * e + 0.03 * Math.sin(t * 2)),
      )
    }
    for (const cone of this.cones)
      cone.uniforms.power!.value = (0.03 + 0.03 * e) * lit * (1 - state.fire)
    this.mist.uniforms.time!.value = t
    this.mist.uniforms.power!.value = state.mist * 0.42
    this.glints.points.visible = this.place === 'hall' || state.fire < 0.5
    this.glints.material.uniforms.time!.value = t * 0.35
    this.glints.material.uniforms.power!.value =
      state.swept || state.curtain < 1 ? 0 : 0.55 * state.stage + this.gleam
    this.throwGifts(state.roses, frame.still)

    for (const light of this.fireLights)
      light.intensity = state.fire * (24 + 32 * e) * flick * (1 + flash * 0.8)
    if (!this.wild.visible) return
    this.flames.material.uniforms.time!.value = frame.clock
    this.flames.material.uniforms.power!.value = (0.42 + 0.34 * e) * state.fire
    this.embers.material.uniforms.time!.value = frame.clock
    this.embers.material.uniforms.power!.value = (1.6 + e) * state.fire
    this.wallTone.color
      .setRGB(0.5, 0.2, 0.07)
      .multiplyScalar(
        (0.35 + 0.4 * e + flash) * state.fire * (1.6 - state.rise),
      )
  }
  landing(side: number, near: number) {
    // In the boxes, and up where the gods sit.
    return {
      at: V(side * 9, 3.4 + near * 3.2, -17 - (1 - near) * 9),
      size: 4.6 + near * 3,
    }
  }
}

/** What stands in for a picture that did not arrive. */
const FLAT: Record<string, number> = {
  velvet: 0x7a0c1c,
  gilt: 0xd99a35,
  frieze: 0xd8b26a,
  plaster: 0xdccaa4,
  parquet: 0x8a4f1d,
  varnish: 0x7c3210,
  fringe: 0xc98a2e,
}

export const buildHall = (
  files: HallFiles,
  kit: Kit,
  flora: Flora,
  sheet: SheetTexture,
): Place => new CarnegieHall(files, kit, flora, sheet)
