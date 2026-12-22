// Plays the simulated fire back: standing flames, shells landing, and the
// embers and smoke that go with them. Heat is turned into colour the way hot
// soot glows, and smoke hides what is behind it.
import * as THREE from 'three'
import type { FireSheet } from '../hero/nam/fire'
import { canvasTexture, seeded } from '../stage/kit'

function sheetTexture(sheet: FireSheet) {
  const texture = new THREE.DataTexture(
    sheet.data,
    sheet.width,
    sheet.height,
    THREE.RGFormat,
    THREE.UnsignedByteType,
  )
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}

const LOOK = /* glsl */ `
  uniform sampler2D sheet;
  uniform vec3 grid;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec2 cell(vec2 uv, float n) {
    n = mod(n, grid.z);
    vec2 at = vec2(mod(n, grid.x), floor(n / grid.x));
    return texture2D(sheet, (at + clamp(uv, 0.012, 0.988)) / grid.xy).rg;
  }
  vec2 burn(vec2 uv, float frame) {
    float n = floor(frame);
    return mix(cell(uv, n), cell(uv, n + 1.0), frame - n);
  }
  // Soot glowing: dull red, orange, and only the heart near white.
  vec3 glow(float heat) {
    vec3 c = vec3(1.0, 0.13, 0.012) * smoothstep(0.03, 0.4, heat);
    c += vec3(0.95, 0.42, 0.055) * smoothstep(0.26, 0.72, heat) * 1.5;
    c += vec3(0.9, 0.8, 0.5) * smoothstep(0.62, 1.05, heat) * 2.4;
    return c;
  }`

const FLAME_VERTEX = /* glsl */ `
  attribute vec4 place;
  attribute vec4 habit;
  varying vec2 vUv;
  varying vec4 vHabit;
  varying float vDeep;
  void main() {
    vUv = uv;
    vHabit = habit;
    vec4 foot = modelViewMatrix * vec4(place.xyz, 1.0);
    // Stands upright and turns to face whoever is running past.
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 side = normalize(cross(up, -normalize(foot.xyz)));
    float wide = place.w * 0.62;
    foot.xyz += side * position.x * wide * habit.z + up * (position.y - 0.03) * place.w;
    vDeep = -foot.z;
    gl_Position = projectionMatrix * foot;
  }`
const FLAME_FRAGMENT = /* glsl */ `
  ${LOOK}
  varying vec2 vUv;
  varying vec4 vHabit;
  varying float vDeep;
  uniform float time;
  uniform float power;
  uniform vec3 smokeTone;
  uniform float fogDense;
  void main() {
    float t = time * vHabit.y + vHabit.x;
    vec2 lick = vec2(noise(vec2(vUv.x * 7.0 + vHabit.x, vUv.y * 9.0 - t * 0.32)), noise(vec2(vUv.x * 8.0, vUv.y * 10.0 - t * 0.27 + vHabit.x))) - 0.5;
    vec2 uv = vUv + lick * vec2(0.055, 0.03) * vUv.y;
    vec2 fire = burn(uv, t);
    float fine = noise(vec2(uv.x * 26.0, uv.y * 30.0 - t * 1.1));
    float heat = fire.r * (0.82 + 0.36 * fine) * 1.25;
    heat *= smoothstep(1.0, 0.62, vUv.y + (fine - 0.5) * 0.2);
    float haze = exp(-pow(vDeep * fogDense, 2.0));
    float smoke = smoothstep(0.1, 0.95, fire.g) * 0.42 * vHabit.w * smoothstep(0.98, 0.5, vUv.y);
    vec3 lit = smokeTone * (0.4 + 2.4 * heat);
    vec3 color = glow(heat) * power * 1.15 * (0.35 + 0.65 * haze) + lit * smoke;
    gl_FragColor = vec4(color, smoke * min(1.0, power));
  }`

export type FlameSpot = {
  x: number
  y: number
  z: number
  size: number
  /** 0 is all flame, 1 is as much smoke again. */
  smoke?: number
}

export class Flames {
  readonly mesh: THREE.Mesh
  readonly material: THREE.ShaderMaterial
  private readonly geometry: THREE.InstancedBufferGeometry
  constructor(sheet: SheetTexture, spots: readonly FlameSpot[]) {
    const random = seeded(spots.length + 3)
    const card = new THREE.PlaneGeometry(1, 1)
    card.translate(0, 0.5, 0)
    this.geometry = new THREE.InstancedBufferGeometry()
    this.geometry.index = card.index
    this.geometry.setAttribute('position', card.getAttribute('position'))
    this.geometry.setAttribute('uv', card.getAttribute('uv'))
    const place = new Float32Array(spots.length * 4)
    const habit = new Float32Array(spots.length * 4)
    spots.forEach((spot, i) => {
      place.set([spot.x, spot.y, spot.z, spot.size], i * 4)
      habit.set(
        [
          random() * 40,
          17 + random() * 8,
          (random() > 0.5 ? 1 : -1) * (0.85 + random() * 0.4),
          spot.smoke ?? 0.6,
        ],
        i * 4,
      )
    })
    this.geometry.setAttribute(
      'place',
      new THREE.InstancedBufferAttribute(place, 4),
    )
    this.geometry.setAttribute(
      'habit',
      new THREE.InstancedBufferAttribute(habit, 4),
    )
    this.geometry.instanceCount = spots.length
    this.material = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERTEX,
      fragmentShader: FLAME_FRAGMENT,
      uniforms: {
        sheet: { value: sheet.texture },
        grid: { value: sheet.grid },
        time: { value: 0 },
        power: { value: 1 },
        smokeTone: { value: new THREE.Color(0x1a1512) },
        fogDense: { value: 0.02 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      side: THREE.DoubleSide,
    })
    this.mesh = new THREE.Mesh(this.geometry, this.material)
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 4
  }
  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}

export type SheetTexture = {
  texture: THREE.Texture
  grid: THREE.Vector3
  frames: number
}
export const loadSheet = (sheet: FireSheet): SheetTexture => ({
  texture: sheetTexture(sheet),
  grid: new THREE.Vector3(sheet.columns, sheet.rows, sheet.frames),
  frames: sheet.frames,
})

const BLAST_VERTEX = /* glsl */ `
  uniform float size;
  uniform float roll;
  varying vec2 vUv;
  varying float vDeep;
  void main() {
    vUv = uv;
    vec4 middle = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float c = cos(roll), s = sin(roll);
    vec2 p = position.xy;
    middle.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c) * size;
    vDeep = -middle.z;
    gl_Position = projectionMatrix * middle;
  }`
const BLAST_FRAGMENT = /* glsl */ `
  ${LOOK}
  varying vec2 vUv;
  varying float vDeep;
  uniform float frame;
  uniform float seed;
  uniform float flip;
  uniform float fade;
  uniform vec3 smokeTone;
  uniform vec3 gild;
  uniform float golden;
  void main() {
    vec2 at = vec2(flip > 0.0 ? vUv.x : 1.0 - vUv.x, vUv.y);
    vec2 roll = vec2(noise(at * 7.0 + seed), noise(at * 7.0 + seed + 9.0)) - 0.5;
    vec2 rill = vec2(noise(at * 19.0 - seed), noise(at * 19.0 + seed)) - 0.5;
    vec2 uv = at + roll * 0.05 + rill * 0.022;
    vec2 fire = burn(uv, frame);
    float fine = noise(uv * 34.0 + seed) * 0.6 + noise(uv * 71.0 - seed) * 0.4;
    float age = frame / grid.z;
    float heat = fire.r * (0.5 + 0.86 * fine) * (1.12 - age * 0.45);
    vec2 rim = 0.5 - abs(vUv - 0.5) + (fine - 0.5) * 0.09;
    float inside = smoothstep(0.02, 0.17, rim.x) * smoothstep(0.02, 0.15, rim.y);
    heat *= inside;
    float smoke = smoothstep(0.06, 0.8, fire.g * (0.72 + 0.5 * fine)) * inside;
    // Lit from its own heart, and from above by whatever the sky has.
    vec3 lit = smokeTone * (0.5 + 0.7 * fine) + vec3(0.5, 0.13, 0.03) * heat * 0.8;
    vec3 color = glow(heat) * mix(1.5, 0.95, smoothstep(0.0, 0.25, age));
    color = mix(color, dot(color, vec3(0.4)) * gild * 0.55, golden);
    gl_FragColor = vec4((color + lit * smoke * 0.9) * fade, smoke * 0.88 * fade * (1.0 - golden * 0.6));
  }`

type Puff = {
  mesh: THREE.Mesh
  material: THREE.ShaderMaterial
  age: number
  life: number
  delay: number
  grow: number
  faint: number
}

/** A pool of explosions, with sparks and thrown earth. */
export class Blasts {
  readonly group = new THREE.Group()
  readonly light: THREE.PointLight
  private readonly puffs: Puff[] = []
  private next = 0
  private readonly card: THREE.PlaneGeometry
  private readonly random = seeded(77)
  private readonly bits: {
    points: THREE.Points
    x: Float32Array
    v: Float32Array
    c: Float32Array
    life: Float32Array
    next: number
  }
  private readonly dot: THREE.Texture
  private readonly rings: {
    mesh: THREE.Mesh
    material: THREE.MeshBasicMaterial
    age: number
    size: number
  }[] = []
  private ringNext = 0
  private readonly sheet: SheetTexture

  constructor(sheet: SheetTexture, count = 24, sparks = 500) {
    this.sheet = sheet
    this.card = new THREE.PlaneGeometry(1, 1)
    this.card.translate(0, 0.2, 0)
    for (let i = 0; i < count; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader: BLAST_VERTEX,
        fragmentShader: BLAST_FRAGMENT,
        uniforms: {
          sheet: { value: sheet.texture },
          grid: { value: sheet.grid },
          size: { value: 1 },
          roll: { value: 0 },
          frame: { value: 0 },
          seed: { value: 0 },
          flip: { value: 1 },
          fade: { value: 1 },
          golden: { value: 0 },
          gild: { value: new THREE.Color(1.5, 1.02, 0.4) },
          smokeTone: { value: new THREE.Color(0x15110f) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      })
      const mesh = new THREE.Mesh(this.card, material)
      mesh.visible = false
      mesh.frustumCulled = false
      mesh.renderOrder = 5
      this.group.add(mesh)
      this.puffs.push({
        mesh,
        material,
        age: 0,
        life: 1,
        delay: 0,
        grow: 1,
        faint: 1,
      })
    }
    this.light = new THREE.PointLight(0xff8a3a, 0, 60, 1.5)
    this.group.add(this.light)

    this.dot = canvasTexture(32, 32, (g) => {
      const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16)
      glow.addColorStop(0, 'rgba(255,255,255,1)')
      glow.addColorStop(0.35, 'rgba(255,255,255,0.7)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = glow
      g.fillRect(0, 0, 32, 32)
    })
    const geometry = new THREE.BufferGeometry()
    const x = new Float32Array(sparks * 3).fill(-999)
    const c = new Float32Array(sparks * 3)
    geometry.setAttribute('position', new THREE.BufferAttribute(x, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(c, 3))
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: 0.16,
        map: this.dot,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    points.frustumCulled = false
    points.renderOrder = 6
    this.group.add(points)
    this.bits = {
      points,
      x,
      c,
      v: new Float32Array(sparks * 3),
      life: new Float32Array(sparks),
      next: 0,
    }
    for (let i = 0; i < 4; i++) {
      const material = new THREE.MeshBasicMaterial({
        map: this.dot,
        color: 0x000000,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
      mesh.rotation.x = -Math.PI / 2
      mesh.visible = false
      mesh.renderOrder = 3
      this.group.add(mesh)
      this.rings.push({ mesh, material, age: 9, size: 1 })
    }
  }

  /**
   * `golden` 1 is what a cannon looks like once it is only music. A `glow` is
   * seen from further off: no white heart, and no light thrown on anything.
   */
  go(at: THREE.Vector3, size: number, golden = 0, strength = 1, glow = false) {
    for (let i = 0; i < 4; i++) {
      const puff = this.puffs[this.next]!
      this.next = (this.next + 1) % this.puffs.length
      const spread = i ? size * 0.2 : 0
      puff.mesh.position.set(
        at.x + (this.random() - 0.5) * spread * 1.6,
        at.y + (i ? this.random() * spread * 1.2 : 0),
        at.z + (this.random() - 0.5) * spread,
      )
      puff.age = 0
      puff.faint = glow ? 0.4 : 1
      puff.delay = i * 0.045
      puff.life = 1.7 + this.random() * 0.6 + size * 0.05
      puff.grow = size * (i ? 0.5 + this.random() * 0.35 : 1)
      const u = puff.material.uniforms
      u.seed!.value = this.random() * 60
      u.flip!.value = this.random() > 0.5 ? 1 : -1
      u.roll!.value = (this.random() - 0.5) * (i ? 0.9 : 0.25)
      u.golden!.value = golden
      puff.mesh.visible = false
    }
    this.light.position.copy(at).add(new THREE.Vector3(0, size * 0.3, 2))
    this.light.color.set(golden > 0.5 ? 0xffc35a : 0xff8038)
    // Indoors there is plenty of gilt to catch it.
    this.light.userData.kick =
      size * size * 5 * strength * (1 - golden * 0.74) * (glow ? 0.1 : 1)
    const ring = this.rings[this.ringNext]!
    this.ringNext = (this.ringNext + 1) % this.rings.length
    ring.age = glow ? 9 : 0
    ring.size = size * 2.4
    ring.mesh.position.set(at.x, Math.max(0.06, at.y + 0.05), at.z)
    const { bits } = this
    const total = bits.life.length
    const count = Math.min(Math.round(total * 0.24), Math.round(16 * size))
    for (let i = 0; i < count; i++) {
      const k = bits.next
      bits.next = (bits.next + 1) % total
      const a = this.random() * Math.PI * 2
      const out = size * (0.3 + this.random() * 1.1)
      bits.x.set([at.x, at.y + 0.3, at.z], k * 3)
      bits.v.set(
        [
          Math.cos(a) * out,
          size * (0.5 + this.random() * 1.5),
          Math.sin(a) * out,
        ],
        k * 3,
      )
      const hot = 1.4 + this.random() * 2.6
      bits.c.set([hot, hot * (0.42 + golden * 0.32), hot * 0.1], k * 3)
      bits.life[k] = 0.7 + this.random() * 1.5
    }
  }

  /** `drift` is how far the ground has slid toward us this frame. */
  update(delta: number, drift: number, soft: number) {
    const { light } = this
    light.userData.kick =
      ((light.userData.kick as number | undefined) ?? 0) * Math.exp(-delta * 5)
    light.intensity = (light.userData.kick as number) * soft
    light.position.z += drift
    for (const puff of this.puffs) {
      if (puff.age >= puff.life) continue
      puff.age += delta
      puff.mesh.position.z += drift
      const t = (puff.age - puff.delay) / puff.life
      puff.mesh.visible = t > 0 && t < 1
      if (!puff.mesh.visible) continue
      const u = puff.material.uniforms
      // Everything happens in the first tenth, then it takes its time.
      u.frame!.value = Math.min(
        this.sheet.frames - 1.01,
        t ** 0.72 * (this.sheet.frames - 1),
      )
      u.size!.value = puff.grow * (1.1 + t * 0.7)
      u.fade!.value = Math.min(1, (1 - t) * 2.6) * puff.faint
    }
    for (const ring of this.rings) {
      ring.age += delta
      const t = ring.age / 0.55
      ring.mesh.visible = t < 1
      ring.mesh.position.z += drift
      ring.mesh.scale.setScalar(ring.size * (0.3 + Math.sqrt(Math.min(1, t))))
      ring.material.color
        .setRGB(1.6, 0.62, 0.16)
        .multiplyScalar(Math.max(0, 1 - t) ** 2 * soft)
    }
    const { bits } = this
    const drag = Math.exp(-delta * 0.9)
    const cool = Math.exp(-delta * 1.7)
    for (let i = 0; i < bits.life.length; i++) {
      if (bits.life[i]! <= 0) continue
      bits.life[i]! -= delta
      if (bits.life[i]! <= 0) {
        bits.x[i * 3 + 1] = -999
        continue
      }
      bits.v[i * 3 + 1]! -= 7.5 * delta
      for (let axis = 0; axis < 3; axis++) {
        bits.v[i * 3 + axis]! *= drag
        bits.x[i * 3 + axis]! += bits.v[i * 3 + axis]! * delta
        bits.c[i * 3 + axis]! *= cool
      }
      bits.x[i * 3 + 2]! += drift
      if (bits.x[i * 3 + 1]! < 0.03 && bits.v[i * 3 + 1]! < 0) {
        bits.x[i * 3 + 1] = 0.03
        bits.v[i * 3 + 1]! *= -0.3
      }
    }
    bits.points.geometry.getAttribute('position').needsUpdate = true
    bits.points.geometry.getAttribute('color').needsUpdate = true
  }
  dispose() {
    this.card.dispose()
    this.dot.dispose()
    for (const { material } of this.puffs) material.dispose()
    for (const { mesh, material } of this.rings) {
      mesh.geometry.dispose()
      material.dispose()
    }
    this.bits.points.geometry.dispose()
    ;(this.bits.points.material as THREE.Material).dispose()
  }
}

const EMBER_VERTEX = /* glsl */ `
  attribute vec4 seed;
  uniform float time;
  uniform float travel;
  uniform vec3 room;
  uniform float rise;
  uniform float scale;
  varying float vLit;
  void main() {
    float t = time * (0.35 + seed.w * 0.6);
    vec3 p;
    p.x = (seed.x - 0.5) * room.x + sin(t * 1.9 + seed.y * 40.0) * 0.7 + sin(t * 0.7 + seed.z * 20.0) * 0.9;
    p.y = mod(seed.y * room.y + t * rise, room.y);
    p.z = -mod(seed.z * room.z - travel - t * 0.4, room.z) + 2.0;
    vLit = (0.45 + 0.55 * sin(t * 9.0 + seed.x * 70.0)) * smoothstep(room.y, room.y * 0.5, p.y);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = scale * (0.35 + seed.w) / max(0.4, -view.z);
    gl_Position = projectionMatrix * view;
  }`
const EMBER_FRAGMENT = /* glsl */ `
  uniform vec3 color;
  uniform float power;
  varying float vLit;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(color * power * vLit * pow(max(0.0, 1.0 - d), 1.6), 1.0);
  }`

/** Embers, ash, rain mist or gold leaf: motes that fill the air in front. */
export class Motes {
  readonly points: THREE.Points
  readonly material: THREE.ShaderMaterial
  constructor(
    count: number,
    room: readonly [number, number, number],
    color: THREE.ColorRepresentation,
    rise = 1.2,
  ) {
    const random = seeded(count)
    const geometry = new THREE.BufferGeometry()
    const seeds = Float32Array.from({ length: count * 4 }, () => random())
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(count * 3), 3),
    )
    geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4))
    this.material = new THREE.ShaderMaterial({
      vertexShader: EMBER_VERTEX,
      fragmentShader: EMBER_FRAGMENT,
      uniforms: {
        time: { value: 0 },
        travel: { value: 0 },
        room: { value: new THREE.Vector3(...room) },
        rise: { value: rise },
        scale: { value: 60 },
        color: { value: new THREE.Color(color) },
        power: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(geometry, this.material)
    this.points.frustumCulled = false
    this.points.renderOrder = 6
  }
  dispose() {
    this.points.geometry.dispose()
    this.material.dispose()
  }
}
