// The runway: a sheet of black glass from the soloist's feet to the player's,
// with the notes sliding down it. Three-sided gems for a triangle, small
// brass bells for a cowbell, soup spoons for spoons; golden passages burn white. The notes hang a
// little above the glass and are drawn again beneath it, so it reflects.
import * as THREE from 'three'
import type { HeroInstrumentId } from '../hero/instruments'
import type { HeroRun } from '../hero/run'
import { cowbellGeometry } from './kit'
import type { Kit } from './kit'
import { spoonGeometry } from './spoons'

export const LANE_WIDTH = 1.16
export const RUNWAY_LENGTH = 14.6
export const HIT_Z = 0
const HALF = LANE_WIDTH * 1.5
const MAX_NOTES = 72
const MAX_BARS = 20
const MAX_ROLLS = 6
const GOLDEN = new THREE.Color(1.5, 1.02, 0.36)

export const laneX = (lane: number) => (lane - 1) * LANE_WIDTH

const GLASS = {
  vertex: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = uv;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorld = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragment: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vWorld;
    uniform vec3 lanes[3];
    uniform vec3 press;
    uniform vec3 inPlay;
    uniform vec3 glow;
    uniform float travel;
    uniform float energy;
    uniform float pulse;
    uniform float glory;
    void main() {
      float x = vUv.x * 3.0;
      int lane = int(clamp(floor(x), 0.0, 2.0));
      float inLane = fract(x);
      vec3 tint = lane == 0 ? lanes[0] : lane == 1 ? lanes[1] : lanes[2];
      float pressed = lane == 0 ? press.x : lane == 1 ? press.y : press.z;
      float open = lane == 0 ? inPlay.x : lane == 1 ? inPlay.y : inPlay.z;
      float away = clamp(-vWorld.z / ${RUNWAY_LENGTH.toFixed(1)}, 0.0, 1.0);
      float near = 1.0 - away;
      // Black glass with a deep blue heart.
      vec3 color = vec3(0.006, 0.006, 0.013) + vec3(0.012, 0.008, 0.03) * near;
      // Deco chevrons etched under the surface, sliding with the music.
      float chevron = abs(fract((vWorld.z + travel) * 0.5 + abs(inLane - 0.5) * 0.55) - 0.5);
      color += tint * open * smoothstep(0.035, 0.0, chevron) * 0.05 * near;
      // The lane lights from the strike line up while it is held.
      color += tint * pressed * pow(near, 2.4) * (0.55 + 0.45 * (1.0 - abs(inLane - 0.5) * 2.0));
      color += tint * open * 0.022 * (1.0 + pulse * energy) * near;
      // The stage mirrored in the far end.
      float mirror = pow(away, 2.6);
      color += glow * mirror * (0.18 + 0.5 * energy + 0.2 * glory) * (0.75 + 0.25 * sin(vWorld.x * 3.0));
      color += vec3(1.0, 0.78, 0.35) * glory * 0.05 * (0.6 + 0.4 * sin(vWorld.z * 2.0 + travel * 4.0));
      // Brass inlay between the lanes.
      float inlay = min(abs(x - 1.0), abs(x - 2.0));
      color += vec3(1.0, 0.68, 0.28) * smoothstep(0.022, 0.008, inlay) * (0.34 + 0.3 * pulse * energy);
      gl_FragColor = vec4(color, 0.86 - 0.1 * near);
    }`,
}

/** A cut stone with three sides, point toward the player. */
function gemGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.62, 1, 0.42, 3, 1)
  geometry.rotateY(Math.PI)
  const flat = geometry.toNonIndexed()
  flat.computeVertexNormals()
  geometry.dispose()
  return flat
}
/** The gold setting around it. */
function settingGeometry(): THREE.BufferGeometry {
  const outer = new THREE.Shape()
  const inner = new THREE.Path()
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3
    const o = [Math.cos(a) * 1.26, Math.sin(a) * 1.26] as const
    const n = [Math.cos(a) * 0.94, Math.sin(a) * 0.94] as const
    if (i) {
      outer.lineTo(...o)
      inner.lineTo(...n)
    } else {
      outer.moveTo(...o)
      inner.moveTo(...n)
    }
  }
  outer.holes.push(inner)
  const geometry = new THREE.ExtrudeGeometry(outer, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.06,
    bevelSegments: 2,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.rotateY(Math.PI)
  geometry.translate(0, -0.16, 0)
  return geometry
}

/** A spoon lying on the glass, bowl to the player: bigger in the bowl than any real one. */
function spoonNote(part: 'bowl' | 'handle'): THREE.BufferGeometry {
  const geometry = spoonGeometry(part, 0.6)
  if (part === 'bowl') {
    geometry.translate(0, 0.31, 0.02)
    geometry.scale(7.4, 5.4, 6)
  } else {
    geometry.translate(0, 0.15, 0)
    geometry.scale(8.5, 2.3, 5)
    geometry.translate(0, 0.98, 0.1)
  }
  geometry.rotateX(-Math.PI / 2 + 0.3)
  geometry.computeVertexNormals()
  return geometry
}

const ROLL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const ROLL_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 color;
  uniform float span;
  uniform float time;
  uniform float live;
  void main() {
    float zig = abs(fract(vUv.y * span * 1.6) - 0.5) * 2.0;
    float line = abs(vUv.x - (0.18 + 0.64 * zig));
    float bright = smoothstep(0.17, 0.03, line);
    float edge = smoothstep(0.08, 0.0, min(vUv.x, 1.0 - vUv.x));
    float run = 0.6 + 0.4 * sin(vUv.y * span * 6.0 - time * 14.0);
    vec3 lit = color * (bright * (0.9 + live * 2.6 * run) + edge * (0.6 + live) + 0.09);
    gl_FragColor = vec4(lit, 0.2 + bright * 0.7 + edge * 0.5);
  }`

export class Runway {
  readonly group = new THREE.Group()
  private readonly glass: THREE.ShaderMaterial
  private readonly gems = new Map<
    HeroInstrumentId,
    {
      core: THREE.InstancedMesh
      frame: THREE.InstancedMesh
      mirror: THREE.InstancedMesh
    }
  >()
  private gem: {
    core: THREE.InstancedMesh
    frame: THREE.InstancedMesh
    mirror: THREE.InstancedMesh
  }
  private readonly coreMaterial: THREE.MeshStandardMaterial
  private readonly mirrorMaterial: THREE.MeshBasicMaterial
  private readonly bars: THREE.InstancedMesh
  private readonly rolls: {
    mesh: THREE.Mesh
    material: THREE.ShaderMaterial
  }[] = []
  private readonly pads: {
    ring: THREE.Mesh
    light: THREE.MeshBasicMaterial
    disc: THREE.MeshBasicMaterial
    group: THREE.Group
  }[] = []
  private readonly rails: THREE.MeshBasicMaterial
  private readonly kit: Kit
  private readonly dummy = new THREE.Object3D()
  private readonly color = new THREE.Color()
  private readonly laneColors = [
    new THREE.Color(),
    new THREE.Color(),
    new THREE.Color(),
  ]
  private readonly press = [0, 0, 0]
  private readonly flash = [0, 0, 0]
  private lanes: readonly number[] = [0, 1, 2]
  private readonly owned: { dispose(): void }[] = []

  constructor(kit: Kit) {
    this.kit = kit
    this.glass = new THREE.ShaderMaterial({
      vertexShader: GLASS.vertex,
      fragmentShader: GLASS.fragment,
      transparent: true,
      uniforms: {
        lanes: { value: this.laneColors },
        press: { value: new THREE.Vector3() },
        inPlay: { value: new THREE.Vector3(1, 1, 1) },
        glow: { value: new THREE.Color() },
        travel: { value: 0 },
        energy: { value: 0 },
        pulse: { value: 0 },
        glory: { value: 0 },
      },
    })
    const length = RUNWAY_LENGTH + 3.4
    const plane = new THREE.PlaneGeometry(HALF * 2, length)
    plane.rotateX(-Math.PI / 2)
    const surface = new THREE.Mesh(plane, this.glass)
    surface.position.set(0, 0, 3.4 - length / 2)
    surface.renderOrder = 2
    // Something dark and solid under the glass for the reflections to sit in.
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(HALF * 2 + 0.5, 1.5, length),
      new THREE.MeshBasicMaterial({ color: 0x020205 }),
    )
    bed.position.set(0, -1.95, surface.position.z)
    this.group.add(bed, surface)
    this.owned.push(plane, bed.geometry, bed.material as THREE.Material)

    this.rails = new THREE.MeshBasicMaterial()
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.22, length),
        kit.materials.carved,
      )
      const uv = rail.geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * 26, uv.getY(i) * 0.35)
      rail.position.set(side * (HALF + 0.12), -0.02, surface.position.z)
      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 1.9, length),
        kit.materials.lacquer,
      )
      skirt.position.set(side * (HALF + 0.14), -1.05, surface.position.z)
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, length, 8),
        this.rails,
      )
      tube.rotation.x = Math.PI / 2
      tube.position.set(side * (HALF + 0.02), 0.115, surface.position.z)
      this.group.add(rail, skirt, tube)
      this.owned.push(rail.geometry, skirt.geometry, tube.geometry)
    }
    this.owned.push(this.rails)

    const barMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
    this.bars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(HALF * 2, 0.004, 0.035),
      barMaterial,
      MAX_BARS,
    )
    this.bars.frustumCulled = false
    this.bars.renderOrder = 3
    this.group.add(this.bars)
    this.owned.push(this.bars.geometry, barMaterial, this.bars)

    this.coreMaterial = new THREE.MeshStandardMaterial({
      roughness: 0.12,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveIntensity: 1,
    })
    // The instance colour drives the glow as well as the glass.
    this.coreMaterial.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance = vColor.rgb * (0.35 + 0.65 * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.5));',
      )
    }
    this.mirrorMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.6,
    })
    this.owned.push(this.coreMaterial, this.mirrorMaterial)
    this.gem = this.gemsFor('triangle')

    for (let i = 0; i < MAX_ROLLS; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader: ROLL_VERTEX,
        fragmentShader: ROLL_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          color: { value: new THREE.Color() },
          span: { value: 1 },
          time: { value: 0 },
          live: { value: 0 },
        },
      })
      const strip = new THREE.PlaneGeometry(LANE_WIDTH * 0.62, 1)
      strip.rotateX(-Math.PI / 2)
      const mesh = new THREE.Mesh(strip, material)
      mesh.visible = false
      mesh.renderOrder = 4
      this.group.add(mesh)
      this.rolls.push({ mesh, material })
      this.owned.push(strip, material)
    }

    // Where the notes land: a brass seat with a lit rim in each lane.
    for (let lane = 0; lane < 3; lane++) {
      const group = new THREE.Group()
      group.position.set(laneX(lane), 0.02, HIT_Z)
      const seat = new THREE.Mesh(
        new THREE.TorusGeometry(0.47, 0.06, 12, 48),
        kit.materials.gold,
      )
      seat.rotation.x = Math.PI / 2
      const light = new THREE.MeshBasicMaterial()
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.37, 0.028, 8, 48),
        light,
      )
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.03
      const disc = new THREE.MeshBasicMaterial({
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), disc)
      face.rotation.x = -Math.PI / 2
      face.position.y = 0.012
      face.renderOrder = 3
      group.add(seat, ring, face)
      group.renderOrder = 3
      this.group.add(group)
      this.pads.push({ ring, light, disc, group })
      this.owned.push(seat.geometry, ring.geometry, face.geometry, light, disc)
    }
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(HALF * 2, 0.012, 0.05),
      kit.materials.gold,
    )
    line.position.set(0, 0.008, HIT_Z)
    line.renderOrder = 3
    this.group.add(line)
    this.owned.push(line.geometry)
  }

  private gemsFor(id: HeroInstrumentId) {
    let set = this.gems.get(id)
    if (!set) {
      const bell = id === 'cowbell'
      const spoons = id === 'spoons'
      const core = bell
        ? cowbellGeometry(false)
        : spoons
          ? spoonNote('bowl')
          : gemGeometry()
      const frame = bell
        ? new THREE.TorusGeometry(0.3, 0.09, 8, 24, Math.PI)
        : spoons
          ? spoonNote('handle')
          : settingGeometry()
      if (bell) {
        // Lying back on the glass, mouth toward the player.
        core.scale(1.75, 1.5, 1.5)
        core.rotateX(-1.05)
        core.translate(0, 0.2, 0)
        frame.translate(0, 0.78, 0)
        frame.rotateX(-1.05)
        frame.translate(0, 0.2, 0)
      }
      const make = (
        geometry: THREE.BufferGeometry,
        material: THREE.Material,
      ) => {
        const mesh = new THREE.InstancedMesh(geometry, material, MAX_NOTES)
        mesh.frustumCulled = false
        mesh.count = 0
        mesh.setColorAt(0, this.color.set(0xffffff))
        this.group.add(mesh)
        this.owned.push(geometry, mesh)
        return mesh
      }
      set = {
        core: make(core, this.coreMaterial),
        frame: make(frame, this.kit.materials.gold),
        mirror: make(core, this.mirrorMaterial),
      }
      set.mirror.renderOrder = 1
      this.gems.set(id, set)
    }
    return set
  }

  setInstrument(id: HeroInstrumentId) {
    for (const set of this.gems.values())
      set.core.count = set.frame.count = set.mirror.count = 0
    this.gem = this.gemsFor(id)
  }
  setColors(colors: readonly string[], glow: number) {
    colors.forEach((hex, i) => this.laneColors[i]?.set(hex))
    this.glass.uniforms.glow!.value.set(glow)
  }
  setLanes(lanes: readonly number[]) {
    this.lanes = lanes
    this.glass.uniforms.inPlay!.value.set(
      ...([0, 1, 2].map((lane) => (lanes.includes(lane) ? 1 : 0)) as [
        number,
        number,
        number,
      ]),
    )
  }
  strike(lane: number, good: boolean) {
    // With one lane in play every strike lands there.
    const landed = this.lanes.includes(lane) ? lane : (this.lanes[0] ?? 1)
    this.press[landed] = 1
    if (good) this.flash[landed] = 1
  }

  update(show: {
    run: HeroRun | null
    time: number
    delta: number
    clock: number
    lead: number
    bars: readonly number[]
    energy: number
    pulse: number
    glory: number
  }) {
    const { run, time, lead, delta } = show
    const speed = RUNWAY_LENGTH / lead
    const u = this.glass.uniforms
    u.travel!.value = (time * speed) % 200
    u.energy!.value = show.energy
    u.pulse!.value = show.pulse
    u.glory!.value = show.glory
    for (let lane = 0; lane < 3; lane++) {
      this.press[lane]! *= Math.exp(-delta * 9)
      this.flash[lane]! *= Math.exp(-delta * 7)
      const pad = this.pads[lane]!
      const open = this.lanes.includes(lane)
      pad.group.visible = open
      const flash = this.flash[lane]!
      const press = this.press[lane]!
      const base = this.laneColors[lane]!
      pad.light.color
        .copy(base)
        .multiplyScalar(0.9 + show.pulse * 0.5 + press * 2 + flash * 4)
      pad.disc.color.copy(base).multiplyScalar(0.1 + press * 0.5 + flash * 1.7)
      pad.group.position.y = 0.02 - press * 0.05
      pad.group.scale.setScalar(1 + flash * 0.12)
    }
    u.press!.value.set(
      this.press[0]! * 0.5,
      this.press[1]! * 0.5,
      this.press[2]! * 0.5,
    )
    this.rails.color
      .setRGB(1, 0.6 + show.glory * 0.2, 0.22 + show.glory * 0.25)
      .multiplyScalar(0.7 + show.pulse * show.energy + show.glory * 1.2)

    let bar = 0
    for (const at of show.bars) {
      const ahead = at - time
      if (ahead < -0.4 || ahead > lead || bar >= MAX_BARS) continue
      this.dummy.position.set(0, 0.004, HIT_Z - ahead * speed)
      this.dummy.rotation.set(0, 0, 0)
      this.dummy.scale.setScalar(1)
      this.dummy.updateMatrix()
      this.bars.setMatrixAt(bar++, this.dummy.matrix)
    }
    this.bars.count = bar
    this.bars.instanceMatrix.needsUpdate = true

    let shown = 0
    let rolls = 0
    const { core, frame, mirror } = this.gem
    if (run)
      for (let i = 0; i < run.chart.notes.length && shown < MAX_NOTES; i++) {
        const note = run.chart.notes[i]!
        const ahead = note.time - time
        if (ahead > lead) break
        const tail = note.roll > 0 ? ahead + note.roll : ahead
        if (tail < -0.35) continue
        const judged = run.judged[i]
        const golden = run.isGoldenAlive(note.golden)
        const base = this.color.copy(this.laneColors[note.lane]!)
        if (judged === 'miss') base.multiplyScalar(0.13)
        else if (golden)
          base
            .lerp(GOLDEN, 0.8)
            .multiplyScalar(1.05 + 0.25 * Math.sin(show.clock * 9 + i))
        const x = laneX(note.lane)
        if (note.roll > 0 && rolls < MAX_ROLLS && judged !== 'miss') {
          const live = run.rollingNote(time) === i
          const head = judged ? Math.max(0, ahead) : ahead
          const near = HIT_Z - Math.max(-0.5, head) * speed
          const far = HIT_Z - Math.min(lead, tail) * speed
          if (near - far > 0.05 && (live || !judged)) {
            const roll = this.rolls[rolls++]!
            roll.mesh.visible = true
            roll.mesh.position.set(x, 0.05, (near + far) / 2)
            roll.mesh.scale.set(1, 1, near - far)
            roll.material.uniforms.color!.value.copy(base)
            roll.material.uniforms.span!.value = near - far
            roll.material.uniforms.time!.value = show.clock
            roll.material.uniforms.live!.value = live ? 1 : 0
          }
        }
        if (judged && judged !== 'miss') continue
        if (ahead < -0.35) continue
        const z = HIT_Z - ahead * speed
        // They rise out of the glass at the far end instead of appearing.
        const arrive = Math.min(1, (lead - ahead) / 0.22)
        const float = 0.2 + Math.sin(show.clock * 3 + i) * 0.025
        const size = 0.41 * arrive * (golden ? 1.08 : 1)
        const spin = golden ? Math.sin(show.clock * 5 + i) * 0.12 : 0
        this.dummy.rotation.set(0, spin, 0)
        this.dummy.scale.setScalar(size)
        this.dummy.position.set(x, float, z)
        this.dummy.updateMatrix()
        core.setMatrixAt(shown, this.dummy.matrix)
        frame.setMatrixAt(shown, this.dummy.matrix)
        core.setColorAt(shown, base)
        this.dummy.position.y = -float
        this.dummy.scale.set(size, -size, size)
        this.dummy.updateMatrix()
        mirror.setMatrixAt(shown, this.dummy.matrix)
        mirror.setColorAt(shown, base.multiplyScalar(0.55))
        shown++
      }
    for (let i = rolls; i < MAX_ROLLS; i++) this.rolls[i]!.mesh.visible = false
    for (const mesh of [core, frame, mirror]) {
      mesh.count = shown
      mesh.instanceMatrix.needsUpdate = true
    }
    if (core.instanceColor) core.instanceColor.needsUpdate = true
    if (mirror.instanceColor) mirror.instanceColor.needsUpdate = true
  }

  dispose() {
    this.glass.dispose()
    for (const thing of this.owned) thing.dispose()
  }
}
