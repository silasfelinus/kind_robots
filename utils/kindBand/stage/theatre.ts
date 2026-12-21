// The house: a gilded opera theatre with an arena crew's rig in its roof.
// Everything that never moves is cast into one mesh per material; the
// backdrop, the marquee bulbs and the hanging monument are what play along.
import * as THREE from 'three'
import type { HeroInstrumentId } from '../hero/instruments'
import { Sculptor, cowbellGeometry, seeded, triangleGeometry } from './kit'
import type { Kit } from './kit'
import type { ShowPalette } from './palette'
import { banquet, spoonGeometry } from './spoons'

export const STAGE_Z = -16
export const STAGE_Y = 0.35
const ARCH = { half: 11.5, spring: 8.2, z: -20.5 }
const FLOOR_Y = -1.9

/** The arch's outline from the left foot, over the top, to the right foot. */
function archPoint(t: number, grow = 0): readonly [number, number] {
  const half = ARCH.half + grow
  const rise = 5.2 + grow
  const legs = ARCH.spring + 2
  const curve = Math.PI * Math.sqrt((half * half + rise * rise) / 2)
  const along = t * (legs * 2 + curve)
  if (along < legs) return [-half, along - 2]
  if (along > legs + curve) return [half, legs - (along - legs - curve) - 2]
  const angle = Math.PI * (1 - (along - legs) / curve)
  return [Math.cos(angle) * half, ARCH.spring + Math.sin(angle) * rise]
}

function curtainGeometry(
  width: number,
  height: number,
  folds: number,
  gather: number,
) {
  const geometry = new THREE.PlaneGeometry(width, height, folds * 8, 24)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / width + 0.5
    const v = p.getY(i) / height + 0.5
    // Tied back a third of the way up, falling free below.
    const waist = 1 - gather * Math.exp(-(((v - 0.34) / 0.2) ** 2))
    const x = u * width * waist
    const fold = Math.sin(u * folds * Math.PI * 2 + Math.sin(v * 5) * 0.5)
    p.setXYZ(
      i,
      x,
      p.getY(i),
      fold * 0.28 * (0.5 + 0.5 * waist) + Math.cos(u * 23) * 0.06,
    )
  }
  geometry.computeVertexNormals()
  return geometry
}

const BACKDROP = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragment: /* glsl */ `
    varying vec2 vUv;
    uniform vec3 inner;
    uniform vec3 outer;
    uniform float time;
    uniform float beat;
    uniform float energy;
    uniform float glory;
    uniform float moon;
    float ray(float angle, float count, float soft) {
      float s = abs(fract(angle / 6.2831853 * count) - 0.5) * 2.0;
      return smoothstep(0.5 - soft, 0.5 + soft, s);
    }
    void main() {
      vec2 p = (vUv - vec2(0.5, 0.36)) * vec2(2.0, 1.25);
      float r = length(p);
      float a = atan(p.y, p.x);
      float slow = time * (0.05 + 0.1 * glory);
      float rays = ray(a + slow, 24.0, 0.04 + 0.05 * r);
      float fine = ray(a - slow * 0.6, 72.0, 0.16);
      // Deco scallops, ring on ring, breathing with the beat.
      float ring = r * 9.0 - beat * 0.35 * energy;
      float cell = floor(ring);
      float scallop = fract(ring);
      float arcs = abs(sin(a * (18.0 + cell * 6.0) + cell * 1.5707));
      float edge = smoothstep(0.75, 0.92, scallop + arcs * 0.22) * (1.0 - smoothstep(0.92, 1.1, scallop + arcs * 0.22));
      vec3 deep = outer * (0.35 + 0.35 * energy);
      vec3 color = mix(deep, inner * 0.34, rays * (1.0 - smoothstep(0.2, 1.25, r)) * (0.4 + 0.6 * energy));
      color += inner * fine * 0.035 * (1.0 - r * 0.6);
      color += (inner * 0.8 + vec3(0.3, 0.2, 0.06)) * edge * (0.08 + 0.17 * energy + 0.12 * beat * energy) * (1.0 - smoothstep(0.5, 1.4, r));
      float heart = exp(-r * r * 5.0);
      color += inner * heart * (0.06 + 0.13 * energy + 0.12 * beat * energy + 0.22 * glory);
      // Some nights there is a moon instead of a sun.
      vec2 m = (vUv - vec2(0.5, 0.6)) * vec2(2.0, 1.235);
      float disc = length(m) / 0.42;
      float seas = sin(m.x * 17.0 + sin(m.y * 13.0) * 1.7) * sin(m.y * 15.0 - m.x * 6.0);
      vec3 silver = vec3(0.62, 0.7, 0.86) * (0.62 + 0.16 * smoothstep(-0.2, 0.8, seas)) * (1.0 - 0.45 * disc * disc);
      vec3 night = color * 0.34 + vec3(0.3, 0.42, 0.75) * (exp(-max(0.0, disc - 1.0) * 2.6) * 0.3 + 0.03);
      color = mix(color, mix(silver * (0.75 + 0.35 * energy + 0.2 * beat * energy), night, smoothstep(0.985, 1.015, disc)), moon);
      color *= 1.0 - 0.6 * smoothstep(0.5, 1.3, r);
      gl_FragColor = vec4(color, 1.0);
    }`,
}

export class Theatre {
  readonly group = new THREE.Group()
  private readonly backdrop: THREE.ShaderMaterial
  private readonly bulbs: THREE.InstancedMesh
  private readonly bulbCount: number
  private readonly monuments = new Map<HeroInstrumentId, Monument>()
  private readonly kit: Kit
  private monument: Monument | null = null
  private tables: THREE.Group | null = null
  private readonly color = new THREE.Color()

  constructor(kit: Kit) {
    this.kit = kit
    this.group.add(this.buildHouse())
    this.backdrop = new THREE.ShaderMaterial({
      vertexShader: BACKDROP.vertex,
      fragmentShader: BACKDROP.fragment,
      uniforms: {
        inner: { value: new THREE.Color() },
        outer: { value: new THREE.Color() },
        time: { value: 0 },
        beat: { value: 0 },
        energy: { value: 0.3 },
        glory: { value: 0 },
        moon: { value: 0 },
      },
    })
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(34, 21), this.backdrop)
    sky.position.set(0, 7.4, -27)
    this.group.add(sky)

    // Marquee bulbs chase round the arch.
    this.bulbCount = 116
    this.bulbs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      this.bulbCount,
    )
    const matrix = new THREE.Matrix4()
    for (let i = 0; i < this.bulbCount; i++) {
      const [x, y] = archPoint((i + 0.5) / this.bulbCount, 0.62)
      matrix.makeTranslation(x, y, ARCH.z + 0.95)
      this.bulbs.setMatrixAt(i, matrix)
      this.bulbs.setColorAt(i, this.color.set(0xffc36b))
    }
    this.group.add(this.bulbs)
  }

  setInstrument(id: HeroInstrumentId) {
    let next = this.monuments.get(id)
    if (!next) {
      next = new Monument(id, this.kit)
      this.monuments.set(id, next)
      this.group.add(next.group)
    }
    for (const monument of this.monuments.values())
      monument.group.visible = monument === next
    this.monument = next
    if (id === 'spoons' && !this.tables) {
      this.tables = banquet(this.kit)
      this.tables.position.set(0, STAGE_Y, STAGE_Z)
      this.group.add(this.tables)
    }
    if (this.tables) this.tables.visible = id === 'spoons'
  }
  setPalette(palette: ShowPalette, lanes: readonly string[]) {
    this.backdrop.uniforms.inner!.value.set(palette.inner)
    this.backdrop.uniforms.outer!.value.set(palette.outer)
    this.backdrop.uniforms.moon!.value = palette.moon ? 1 : 0
    this.monument?.setColors(lanes)
  }
  hit(lane: number, strength: number) {
    this.monument?.hit(lane, strength)
  }

  update(show: {
    time: number
    delta: number
    beat: number
    pulse: number
    energy: number
    glory: number
    still: boolean
  }) {
    const u = this.backdrop.uniforms
    u.time!.value = show.still ? 0 : show.time
    u.beat!.value = show.pulse
    u.energy!.value = show.energy
    u.glory!.value = show.glory
    const step = Math.floor(show.beat * 2)
    for (let i = 0; i < this.bulbCount; i++) {
      const lit = show.still ? 1 : (i + step) % 4 === 0 ? 1 : 0.24
      const level = lit * (1.1 + 2.6 * show.energy + 2.5 * show.glory)
      this.bulbs.setColorAt(
        i,
        this.color.setRGB(1 * level, 0.66 * level, 0.27 * level),
      )
    }
    this.bulbs.instanceColor!.needsUpdate = true
    this.monument?.update(show)
  }

  private buildHouse(): THREE.Group {
    const s = new Sculptor()
    const random = seeded(4)
    // ---- the stage and its steps
    s.add('lacquer', new THREE.BoxGeometry(23, 0.5, 11), {
      at: [0, STAGE_Y - 0.25, STAGE_Z - 5],
    })
    s.add('gold', new THREE.CylinderGeometry(0.09, 0.09, 23, 10), {
      at: [0, STAGE_Y, STAGE_Z + 0.5],
      turn: [0, 0, Math.PI / 2],
    })
    for (let i = 0; i < 10; i++) {
      // Carved panels, each with its own scrollwork.
      s.add('carved', new THREE.PlaneGeometry(2.1, 1.5), {
        at: [(i - 4.5) * 2.3, -0.85, STAGE_Z + 0.56],
      })
      s.add('gold', new THREE.BoxGeometry(0.12, 1.9, 0.16), {
        at: [(i - 5) * 2.3, -0.9, STAGE_Z + 0.55],
      })
    }
    s.add('lacquer', new THREE.BoxGeometry(23, 1.9, 0.3), {
      at: [0, -0.9, STAGE_Z + 0.38],
    })
    for (let i = 0; i < 24; i++) {
      const x = -11 + (i + 0.5) * (22 / 24)
      if (Math.abs(x) < 2.2) continue
      s.add('lamp', new THREE.SphereGeometry(0.1, 10, 8), {
        at: [x, STAGE_Y + 0.02, STAGE_Z + 0.52],
      })
      s.add(
        'gold',
        new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        {
          at: [x, STAGE_Y - 0.05, STAGE_Z + 0.62],
          turn: [Math.PI / 2.4, 0, 0],
        },
      )
    }
    // ---- the proscenium: three carved bands and a crest
    for (const [grow, width, material, depth] of [
      [0, 0.32, 'gold', 0.95],
      [0.62, 0.62, 'carved', 0.62],
      [1.35, 0.34, 'gold', 1],
      [2.3, 1.2, 'carved', 0.3],
      [3.2, 0.3, 'gold', 0.7],
    ] as const) {
      const points: THREE.Vector3[] = []
      for (let i = 0; i <= 90; i++) {
        const [x, y] = archPoint(i / 90, grow)
        points.push(new THREE.Vector3(x, y, ARCH.z + depth - 0.6))
      }
      const path = new THREE.CatmullRomCurve3(points)
      const profile = new THREE.Shape()
      profile.absellipse(
        0,
        0,
        width * 0.5,
        width * 0.62,
        0,
        Math.PI * 2,
        false,
        0,
      )
      const band = new THREE.TubeGeometry(path, 160, width * 0.55, 10, false)
      const uv = band.getAttribute('uv')
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * 44, uv.getY(i) * 1.5)
      s.add(material, band)
    }
    s.add('carved', new THREE.SphereGeometry(1.5, 24, 16), {
      at: [0, ARCH.spring + 7, ARCH.z + 0.6],
      scale: [1.5, 1, 0.45],
    })
    s.add('gold', triangleGeometry(2, 0.13, 90), {
      at: [0, ARCH.spring + 6.95, ARCH.z + 1.35],
    })
    // The wall around the arch.
    const wall = new THREE.Shape()
    wall.moveTo(-24, -4)
    wall.lineTo(24, -4)
    wall.lineTo(24, 24)
    wall.lineTo(-24, 24)
    const hole = new THREE.Path()
    for (let i = 0; i <= 60; i++) {
      const [x, y] = archPoint(i / 60, 0.2)
      if (i) hole.lineTo(x, y)
      else hole.moveTo(x, y)
    }
    wall.holes.push(hole)
    s.add('plaster', new THREE.ShapeGeometry(wall, 8), { at: [0, 0, ARCH.z] })

    // ---- the house curtain, tied back
    for (const side of [-1, 1]) {
      const curtain = curtainGeometry(6.4, 15, 11, 0.42)
      s.add('velvet', curtain, {
        at: [side * 11.9, 5.6, ARCH.z - 0.9],
        scale: [-side, 1, 1],
      })
      s.add('gold', new THREE.TorusGeometry(1, 0.13, 10, 30), {
        at: [side * 10.2, 3.2, ARCH.z - 0.7],
        turn: [Math.PI / 2.2, 0, side * 0.3],
        scale: [1.35, 0.9, 1],
      })
      const inner = curtainGeometry(4.6, 14, 9, 0.2)
      s.add('velvet', inner, {
        at: [side * 12.2, 5.6, ARCH.z - 3.2],
        scale: [-side, 1, 1],
      })
    }
    // The valance across the top, scalloped and fringed.
    const valance = new THREE.PlaneGeometry(24, 1, 336, 14)
    const v = valance.getAttribute('position')
    const fringe: [number, number, number][] = []
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i)
      const down = 0.5 - v.getY(i)
      const swag = Math.abs(Math.sin((x / 24) * Math.PI * 7))
      const drop = 2.1 + swag * 1.35 - (Math.abs(x) / 12) ** 2 * -1.6
      const gather = Math.sin(x * 9 + down * 3) * 0.13 + Math.sin(x * 21) * 0.05
      v.setXYZ(
        i,
        x,
        14 - down * drop,
        gather * (0.4 + down) + swag * down * 0.5,
      )
      if (down > 0.99 && i % 4 === 0) fringe.push([x, 14 - drop, swag * 0.5])
    }
    valance.computeVertexNormals()
    s.add('velvet', valance, { at: [0, 0, ARCH.z - 0.3] })
    for (const [x, y, z] of fringe)
      s.add('gold', new THREE.CylinderGeometry(0.05, 0.075, 0.34, 6), {
        at: [x, y - 0.12, ARCH.z - 0.28 + z],
      })

    // ---- boxes: two tiers up each side
    for (const side of [-1, 1])
      for (let tier = 0; tier < 3; tier++)
        for (let i = 0; i < 5; i++) {
          const t = i / 4
          const x = side * (13.6 - t * 1.4)
          const z = -1.5 - t * 15.5
          const y = 1.6 + tier * 4
          const yaw = side * (-Math.PI / 2 + 0.16 + t * 0.22)
          this.box(s, x, y, z, yaw, random)
        }
    // Side walls behind them.
    for (const side of [-1, 1])
      s.add('plaster', new THREE.PlaneGeometry(26, 22), {
        at: [side * 15.4, 7, -8],
        turn: [0, (-side * Math.PI) / 2 + side * 0.09, 0],
      })

    // ---- the crew's rig in the roof
    for (const z of [-14.5, -9])
      for (const [y, dz] of [
        [14.4, 0],
        [15.1, 0.35],
        [15.1, -0.35],
      ] as const)
        s.add('steel', new THREE.CylinderGeometry(0.07, 0.07, 24, 8), {
          at: [0, y, z + dz],
          turn: [0, 0, Math.PI / 2],
        })
    for (const z of [-14.5, -9])
      for (let i = 0; i < 40; i++)
        s.add('steel', new THREE.CylinderGeometry(0.035, 0.035, 0.95, 5), {
          at: [-11.7 + i * 0.6, 14.75, z + (i % 2 ? 0.17 : -0.17)],
          turn: [i % 2 ? 0.42 : -0.42, 0, i % 2 ? 0.62 : -0.62],
        })

    // ---- stacks of amplifiers either side, tolex and brass
    for (const side of [-1, 1])
      for (let column = 0; column < 2; column++)
        for (let row = 0; row < 3; row++) {
          const x = side * (6.3 + column * 1.95)
          const y = STAGE_Y + 0.85 + row * 1.62
          const z = STAGE_Z - 4.2 - column * 0.35
          s.add('lacquer', new THREE.BoxGeometry(1.86, 1.55, 1), {
            at: [x, y, z],
          })
          s.add('gold', new THREE.TorusGeometry(0.93, 0.03, 4, 4), {
            at: [x, y, z + 0.52],
            turn: [0, 0, Math.PI / 4],
            scale: [1.18, 0.96, 1],
          })
          for (const [dx, dy] of [
            [-0.42, 0.33],
            [0.42, 0.33],
            [-0.42, -0.36],
            [0.42, -0.36],
          ] as const) {
            s.add('steel', new THREE.TorusGeometry(0.29, 0.03, 6, 22), {
              at: [x + dx, y + dy, z + 0.52],
            })
            s.add('steel', new THREE.ConeGeometry(0.27, 0.16, 20, 1, true), {
              at: [x + dx, y + dy, z + 0.47],
              turn: [-Math.PI / 2, 0, 0],
            })
          }
        }
    // ---- the floor under the crowd
    s.add('plaster', new THREE.PlaneGeometry(34, 30), {
      at: [0, FLOOR_Y, -4],
      turn: [-Math.PI / 2, 0, 0],
    })
    return s.cast(this.kit, { shadow: false })
  }

  private box(
    s: Sculptor,
    x: number,
    y: number,
    z: number,
    yaw: number,
    random: () => number,
  ) {
    const place = (
      dx: number,
      dy: number,
      dz: number,
    ): readonly [number, number, number] => [
      x + Math.cos(yaw) * dx + Math.sin(yaw) * dz,
      y + dy,
      z - Math.sin(yaw) * dx + Math.cos(yaw) * dz,
    ]
    const front = new THREE.CylinderGeometry(
      1.75,
      1.45,
      1.15,
      28,
      1,
      true,
      -Math.PI / 2,
      Math.PI,
    )
    const uv = front.getAttribute('uv')
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 0.8)
    s.add('carved', front, {
      at: place(0, 0, 0),
      turn: [0, yaw, 0],
      scale: [1, 1, 0.75],
    })
    for (const [dy, r] of [
      [0.6, 1.8],
      [-0.58, 1.5],
    ] as const)
      s.add('gold', new THREE.TorusGeometry(r, 0.09, 8, 28, Math.PI), {
        at: place(0, dy, 0),
        turn: [Math.PI / 2, 0, -yaw],
        scale: [1, 0.75, 1],
      })
    // The rail is padded in velvet, the back glows with a shaded lamp.
    s.add('velvet', new THREE.TorusGeometry(1.76, 0.12, 8, 28, Math.PI), {
      at: place(0, 0.74, 0),
      turn: [Math.PI / 2, 0, -yaw],
      scale: [1, 0.75, 1],
    })
    s.add('lamp', new THREE.SphereGeometry(0.12, 10, 8), {
      at: place(0, 0.1, 1.42),
    })
    s.add('gold', new THREE.ConeGeometry(0.2, 0.26, 12, 1, true), {
      at: place(0, 0.29, 1.42),
    })
    for (const dx of [-1.85, 1.85]) {
      s.add('carved', new THREE.CylinderGeometry(0.2, 0.24, 4, 12), {
        at: place(dx, 1.2, -0.1),
      })
      s.add('gold', new THREE.SphereGeometry(0.32, 14, 10), {
        at: place(dx, 2.95, -0.1),
        scale: [1, 0.5, 1],
      })
    }
    s.add('velvet', curtainGeometry(1.5, 2.9, 4, 0.35), {
      at: place(random() > 0.5 ? 1.25 : -1.25, 1.75, -0.6),
      turn: [0, yaw, 0],
    })
  }

  dispose() {
    this.group.traverse((node) => (node as THREE.Mesh).geometry?.dispose())
    this.backdrop.dispose()
    ;(this.bulbs.material as THREE.Material).dispose()
    this.bulbs.dispose()
    for (const monument of this.monuments.values()) monument.dispose()
  }
}

/** How long the hanging spoons are, and how far each leans from upright. */
const SPOON_SIZE = 9.4
const SPOON_LEAN = 0.76

/** The instrument itself, eight metres tall, hung in the arch like a planet. */
class Monument {
  readonly group = new THREE.Group()
  private readonly glow: THREE.MeshBasicMaterial[] = []
  private readonly colors = [
    new THREE.Color(),
    new THREE.Color(),
    new THREE.Color(),
  ]
  private readonly heat = [0, 0, 0]
  private readonly body = new THREE.Group()
  private readonly owned: THREE.BufferGeometry[] = []
  private plate: THREE.Material | null = null
  private swing = 0
  private swingSpeed = 0

  constructor(id: HeroInstrumentId, kit: Kit) {
    const bell = id === 'cowbell'
    const spoons = id === 'spoons'
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.Mesh(geometry, material)
      this.owned.push(geometry)
      this.body.add(mesh)
      return mesh
    }
    if (bell) {
      const shell = add(cowbellGeometry(), kit.materials.gold)
      this.body.scale.setScalar(0.8)
      shell.scale.set(6.6, 6.4, 6.6)
      const handle = add(
        new THREE.TorusGeometry(0.95, 0.2, 12, 40, Math.PI),
        kit.materials.gold,
      )
      handle.position.y = 3.15
      const seam = add(
        new THREE.TorusGeometry(1, 0.05, 8, 80),
        kit.materials.carved,
      )
      seam.position.y = -2.7
      seam.rotation.x = Math.PI / 2
      seam.scale.set(3.2, 1.85, 2)
    } else if (spoons) {
      // Hung facing a dark house, silver needs a little light of its own.
      const plate = kit.materials.silver.clone()
      plate.roughness = 0.3
      plate.envMapIntensity = 2.4
      plate.emissive.set(0x4a5368)
      plate.emissiveIntensity = 0.85
      plate.metalness = 0.82
      this.plate = plate
      for (const side of [-1, 1]) {
        const spoon = add(spoonGeometry('whole', 1.7), plate)
        spoon.scale.setScalar(SPOON_SIZE)
        spoon.rotation.set(0, 0, Math.PI + side * SPOON_LEAN)
        spoon.position.z = side * 0.22
      }
      const clasp = add(
        new THREE.TorusGeometry(0.62, 0.17, 12, 40),
        kit.materials.gold,
      )
      clasp.position.set(0, -0.35, 0.3)
    } else {
      this.body.scale.setScalar(0.86)
      add(triangleGeometry(7.6, 0.3, 220), kit.materials.gold)
    }
    // A line of light along each playable part.
    for (let lane = 0; lane < 3; lane++) {
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
      this.glow.push(material)
      if (bell) {
        const y = [2.35, 0.1, -2.75][lane]!
        const wide = [2.1, 2.62, 3.24][lane]!
        const ring = add(new THREE.TorusGeometry(1, 0.045, 8, 90), material)
        ring.rotation.x = Math.PI / 2
        ring.scale.set(wide, wide * 0.6, 2.2)
        ring.position.y = y
      } else if (spoons) {
        if (lane === 1) {
          const jewel = add(
            new THREE.TorusGeometry(0.62, 0.06, 8, 60),
            material,
          )
          jewel.position.set(0, -0.35, 0.52)
        } else {
          // A line of light round each bowl.
          const side = lane - 1
          const rim = add(new THREE.TorusGeometry(1, 0.05, 8, 90), material)
          rim.scale.set(0.147 * SPOON_SIZE, 0.21 * SPOON_SIZE, 1.4)
          rim.position
            .set(0, 0.315 * SPOON_SIZE, 0)
            .applyAxisAngle(new THREE.Vector3(0, 0, 1), -side * SPOON_LEAN)
          rim.position.z = 0.5
          rim.rotation.z = -side * SPOON_LEAN
        }
      } else {
        const r = 7.6 / Math.sqrt(3)
        const corners = [Math.PI / 2, -Math.PI / 6, (-Math.PI * 5) / 6].map(
          (angle) =>
            new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0.36),
        )
        const [a, b] =
          lane === 0
            ? [corners[2]!, corners[0]!]
            : lane === 1
              ? [corners[2]!, corners[1]!]
              : [corners[1]!, corners[0]!]
        const from = a.clone().lerp(b, 0.16)
        const to = a.clone().lerp(b, 0.84)
        const line = add(
          new THREE.CapsuleGeometry(0.1, from.distanceTo(to), 4, 10),
          material,
        )
        line.position.copy(from.clone().add(to).multiplyScalar(0.5))
        line.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          to.clone().sub(from).normalize(),
        )
      }
    }
    const cable = add(
      new THREE.CylinderGeometry(0.035, 0.035, 8, 6),
      kit.materials.steel,
    )
    cable.position.y = bell ? 8 : 8.4
    this.body.position.y = -7
    this.group.add(this.body)
    this.group.position.set(0, bell ? 16.6 : spoons ? 15.2 : 15.6, -23.4)
  }
  setColors(lanes: readonly string[]) {
    lanes.forEach((hex, i) => this.colors[i]?.set(hex))
  }
  hit(lane: number, strength: number) {
    this.heat[lane] = Math.min(1.6, this.heat[lane]! + strength)
    this.swingSpeed += (lane - 1 || 0.35) * 0.05 * strength
  }
  update(show: {
    delta: number
    pulse: number
    energy: number
    glory: number
    still: boolean
  }) {
    const { delta } = show
    this.swingSpeed += (-this.swing * 7 - this.swingSpeed * 0.9) * delta
    this.swing += this.swingSpeed * delta
    this.group.rotation.set(
      0,
      show.still ? 0 : this.swing * 1.2,
      show.still ? 0 : this.swing * 0.4,
    )
    for (let lane = 0; lane < 3; lane++) {
      this.heat[lane] = this.heat[lane]! * Math.exp(-delta * 5)
      const level =
        0.16 +
        0.12 * show.pulse * show.energy +
        this.heat[lane]! * 3.6 +
        show.glory * 0.8
      this.glow[lane]!.color.copy(this.colors[lane]!).multiplyScalar(level)
    }
  }
  dispose() {
    for (const geometry of this.owned) geometry.dispose()
    for (const material of this.glow) material.dispose()
    this.plate?.dispose()
  }
}
