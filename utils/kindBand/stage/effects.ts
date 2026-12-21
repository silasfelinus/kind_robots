// What a strike throws into the air: rings, sparks, confetti, flames, and the
// beams from the roof. All pooled; nothing is created while a song plays.
import * as THREE from 'three'
import { canvasTexture, seeded } from './kit'
import type { ShowPalette } from './palette'
import { ARCH_TOP, laneSpot } from './spots'

const BEAM_VERTEX = /* glsl */ `
  varying float vAlong;
  varying vec3 vNormalV;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vAlong = 1.0 - uv.y;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vNormalV = normalize(normalMatrix * normal);
    vView = normalize(-view.xyz);
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * view;
  }`
const BEAM_FRAGMENT = /* glsl */ `
  varying float vAlong;
  varying vec3 vNormalV;
  varying vec3 vView;
  varying vec3 vWorld;
  uniform vec3 color;
  uniform float power;
  uniform float time;
  void main() {
    float body = pow(abs(dot(normalize(vNormalV), normalize(vView))), 2.6);
    float fall = pow(1.0 - vAlong, 1.7);
    float smoke = 0.72 + 0.28 * sin(vWorld.x * 1.3 + vWorld.y * 0.9 + time * 0.5) * sin(vWorld.y * 1.7 - time * 0.35 + vWorld.z);
    gl_FragColor = vec4(color * body * fall * smoke * power, 1.0);
  }`

const FLAME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const FLAME_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float time;
  uniform float power;
  uniform float seed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float n = noise(vec2(p.x * 2.2 + seed, p.y * 3.0 - time * 5.0)) * 0.65 + noise(vec2(p.x * 5.0 - seed, p.y * 7.0 - time * 8.0)) * 0.35;
    float width = 0.55 * (1.0 - p.y) + 0.06;
    float shape = smoothstep(width, width * 0.2, abs(p.x + (n - 0.5) * 0.7 * p.y));
    float height = smoothstep(power * 1.05, power * 0.25, p.y + (n - 0.5) * 0.5);
    float heat = shape * height;
    vec3 color = mix(vec3(0.9, 0.08, 0.005), vec3(1.0, 0.42, 0.06), smoothstep(0.2, 0.75, heat)) + vec3(0.5, 0.42, 0.2) * smoothstep(0.7, 1.0, heat);
    gl_FragColor = vec4(color * heat * 1.25 * smoothstep(0.0, 0.08, power), 1.0);
  }`

type Ring = {
  mesh: THREE.Mesh
  material: THREE.MeshBasicMaterial
  age: number
  life: number
  grow: number
  strength: number
}

export class Effects {
  readonly group = new THREE.Group()
  private readonly rings: Ring[] = []
  private readonly triangle: THREE.BufferGeometry
  private readonly circle: THREE.BufferGeometry
  private ringNext = 0
  private round = false
  private readonly sparks: THREE.Points
  private readonly spark: {
    x: Float32Array
    v: Float32Array
    c: Float32Array
    life: Float32Array
    next: number
    count: number
  }
  private readonly confetti: THREE.InstancedMesh
  private readonly flakes: {
    x: THREE.Vector3
    v: THREE.Vector3
    spin: THREE.Vector3
    turn: THREE.Euler
    life: number
  }[] = []
  private flakeNext = 0
  private readonly beams: {
    mesh: THREE.Mesh
    material: THREE.ShaderMaterial
    base: number
    phase: number
    side: number
  }[] = []
  private readonly flames: {
    material: THREE.ShaderMaterial
    power: number
    mesh: THREE.Mesh
  }[] = []
  private readonly dust: THREE.Points
  private readonly random = seeded(5)
  private readonly dummy = new THREE.Object3D()
  private readonly owned: { dispose(): void }[] = []

  constructor(size: { sparks: number; confetti: number; beams: number }) {
    this.triangle = new THREE.RingGeometry(0.8, 0.94, 3, 1, Math.PI / 2)
    this.circle = new THREE.RingGeometry(0.84, 0.95, 56, 1)
    this.owned.push(this.triangle, this.circle)
    for (let i = 0; i < 18; i++) {
      const material = new THREE.MeshBasicMaterial({
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
      const mesh = new THREE.Mesh(this.triangle, material)
      mesh.visible = false
      mesh.renderOrder = 6
      this.group.add(mesh)
      this.rings.push({ mesh, material, age: 1, life: 1, grow: 1, strength: 0 })
      this.owned.push(material)
    }

    const n = size.sparks
    this.spark = {
      x: new Float32Array(n * 3).fill(-99),
      v: new Float32Array(n * 3),
      c: new Float32Array(n * 3),
      life: new Float32Array(n),
      next: 0,
      count: n,
    }
    const points = new THREE.BufferGeometry()
    points.setAttribute('position', new THREE.BufferAttribute(this.spark.x, 3))
    points.setAttribute('color', new THREE.BufferAttribute(this.spark.c, 3))
    const dot = canvasTexture(64, 64, (g) => {
      const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      glow.addColorStop(0, 'rgba(255,255,255,1)')
      glow.addColorStop(0.25, 'rgba(255,255,255,0.65)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = glow
      g.fillRect(0, 0, 64, 64)
    })
    const sparkMaterial = new THREE.PointsMaterial({
      size: 0.13,
      map: dot,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this.sparks = new THREE.Points(points, sparkMaterial)
    this.sparks.frustumCulled = false
    this.sparks.renderOrder = 7
    this.group.add(this.sparks)
    this.owned.push(points, dot, sparkMaterial)

    const flake = new THREE.BufferGeometry()
    flake.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0.1, 0, -0.087, -0.05, 0, 0.087, -0.05, 0],
        3,
      ),
    )
    flake.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3),
    )
    const flakeMaterial = new THREE.MeshStandardMaterial({
      metalness: 0.7,
      roughness: 0.3,
      side: THREE.DoubleSide,
      emissive: 0x2a1c08,
    })
    this.confetti = new THREE.InstancedMesh(flake, flakeMaterial, size.confetti)
    this.confetti.frustumCulled = false
    for (let i = 0; i < size.confetti; i++) {
      this.flakes.push({
        x: new THREE.Vector3(0, -50, 0),
        v: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        turn: new THREE.Euler(),
        life: 0,
      })
      this.confetti.setColorAt(
        i,
        new THREE.Color([0xffc648, 0xff5f8f, 0x59d6ff, 0xfff1c9][i % 4]),
      )
    }
    this.confetti.visible = false
    this.group.add(this.confetti)
    this.owned.push(flake, flakeMaterial, this.confetti)

    const cone = new THREE.CylinderGeometry(0.09, 1.7, 1, 26, 1, true)
    cone.translate(0, -0.5, 0)
    this.owned.push(cone)
    for (let i = 0; i < size.beams; i++) {
      const material = new THREE.ShaderMaterial({
        vertexShader: BEAM_VERTEX,
        fragmentShader: BEAM_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          color: { value: new THREE.Color() },
          power: { value: 0 },
          time: { value: 0 },
        },
      })
      const mesh = new THREE.Mesh(cone, material)
      const back = i % 2 === 0
      const across = size.beams > 1 ? (i / (size.beams - 1)) * 2 - 1 : 0
      mesh.position.set(across * 9.4, ARCH_TOP, back ? -14.5 : -9)
      mesh.scale.set(1, 17, 1)
      mesh.renderOrder = 5
      this.group.add(mesh)
      this.beams.push({
        mesh,
        material,
        base: across,
        phase: this.random() * 6,
        side: i % 2,
      })
      this.owned.push(material)
    }

    const sheet = new THREE.PlaneGeometry(2.4, 5)
    sheet.translate(0, 2.5, 0)
    this.owned.push(sheet)
    for (const x of [-9.4, -7.2, -5, 5, 7.2, 9.4]) {
      const material = new THREE.ShaderMaterial({
        vertexShader: FLAME_VERTEX,
        fragmentShader: FLAME_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          time: { value: 0 },
          power: { value: 0 },
          seed: { value: x },
        },
      })
      const mesh = new THREE.Mesh(sheet, material)
      mesh.position.set(x, 0.35, -16.6)
      mesh.visible = false
      mesh.renderOrder = 5
      this.group.add(mesh)
      this.flames.push({ material, power: 0, mesh })
      this.owned.push(material)
    }

    const motes = new Float32Array(240 * 3)
    for (let i = 0; i < 240; i++)
      motes.set(
        [
          (this.random() - 0.5) * 20,
          this.random() * 11 - 1,
          3 - this.random() * 21,
        ],
        i * 3,
      )
    const dustGeometry = new THREE.BufferGeometry()
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(motes, 3))
    const dustMaterial = new THREE.PointsMaterial({
      size: 0.045,
      map: dot,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    this.dust = new THREE.Points(dustGeometry, dustMaterial)
    this.group.add(this.dust)
    this.owned.push(dustGeometry, dustMaterial)
  }

  setShape(round: boolean) {
    this.round = round
  }
  setPalette(palette: ShowPalette) {
    this.beams.forEach((beam, i) =>
      beam.material.uniforms.color!.value.set(
        i % 3 === 1 ? palette.key : i % 2 ? palette.b : palette.a,
      ),
    )
  }

  private ring(
    at: THREE.Vector3,
    color: THREE.ColorRepresentation,
    options: { flat?: boolean; grow: number; life: number; strength: number },
  ) {
    const ring = this.rings[this.ringNext]!
    this.ringNext = (this.ringNext + 1) % this.rings.length
    ring.mesh.geometry = this.round ? this.circle : this.triangle
    ring.mesh.position.copy(at)
    ring.mesh.rotation.set(
      options.flat ? -Math.PI / 2 : 0,
      0,
      options.flat && !this.round ? Math.PI : 0,
    )
    ring.material.color.set(color)
    ring.mesh.userData.color = new THREE.Color(color)
    Object.assign(ring, {
      age: 0,
      life: options.life,
      grow: options.grow,
      strength: options.strength,
    })
    ring.mesh.visible = true
  }
  private burst(
    at: THREE.Vector3,
    color: THREE.Color,
    count: number,
    speed: number,
    up: number,
  ) {
    const s = this.spark
    for (let i = 0; i < count; i++) {
      const k = s.next
      s.next = (s.next + 1) % s.count
      const a = this.random() * Math.PI * 2
      const out = speed * (0.25 + this.random() * 0.75)
      s.x.set(
        [at.x + Math.cos(a) * 0.1, at.y + 0.05, at.z + Math.sin(a) * 0.1],
        k * 3,
      )
      s.v.set(
        [
          Math.cos(a) * out,
          up * (0.4 + this.random() * 0.9),
          Math.sin(a) * out * 0.7,
        ],
        k * 3,
      )
      const white = this.random() * 0.6
      s.c.set(
        [color.r + white, color.g + white * 0.9, color.b + white * 0.7].map(
          (v) => v * 2.4,
        ),
        k * 3,
      )
      s.life[k] = 0.4 + this.random() * 0.5
    }
  }

  /** A strike landed: `strength` 1 for perfect, less for good. */
  hit(lane: number, hex: string, strength: number, glory: number) {
    const at = laneSpot(lane)
    const color = new THREE.Color(hex)
    if (glory > 0.4) color.lerp(new THREE.Color(1.4, 1, 0.45), 0.6)
    this.ring(at, color, {
      flat: true,
      grow: 1 + strength * 0.6,
      life: 0.36,
      strength: 0.9 * strength,
    })
    if (strength > 0.8)
      this.ring(at.clone().setY(0.3), color, {
        grow: 0.8,
        life: 0.26,
        strength: 0.5,
      })
    this.burst(
      at,
      color,
      Math.round(9 + 15 * strength + 14 * glory),
      2.4,
      3.2 + glory * 1.6,
    )
  }
  /** The monument sings back. */
  toll(hex: string, strength: number) {
    this.ring(new THREE.Vector3(0, 8.1, -21.4), new THREE.Color(hex), {
      grow: 7 + strength * 6,
      life: 0.95,
      strength: 0.6 * strength,
    })
  }
  shower(amount: number) {
    const n = Math.round(this.flakes.length * amount)
    for (let i = 0; i < n; i++) {
      const flake = this.flakes[this.flakeNext]!
      this.flakeNext = (this.flakeNext + 1) % this.flakes.length
      flake.x.set(
        (this.random() - 0.5) * 15,
        9 + this.random() * 6,
        -1 - this.random() * 15,
      )
      flake.v.set(
        (this.random() - 0.5) * 1.4,
        -1 - this.random(),
        (this.random() - 0.5) * 1.2,
      )
      flake.spin.set(this.random() * 7, this.random() * 7, this.random() * 4)
      flake.life = 7 + this.random() * 3
    }
    this.confetti.visible = true
  }
  flare(strength: number) {
    for (const flame of this.flames)
      flame.power = Math.max(
        flame.power,
        strength * (0.75 + this.random() * 0.35),
      )
  }

  update(show: {
    time: number
    delta: number
    beat: number
    pulse: number
    energy: number
    glory: number
    still: boolean
    dark: number
  }) {
    const { delta, time } = show
    for (const ring of this.rings) {
      if (!ring.mesh.visible) continue
      ring.age += delta
      const t = ring.age / ring.life
      if (t >= 1) {
        ring.mesh.visible = false
        continue
      }
      ring.mesh.scale.setScalar(0.35 + (1 - (1 - t) ** 2.4) * ring.grow)
      ring.material.color
        .copy(ring.mesh.userData.color as THREE.Color)
        .multiplyScalar(ring.strength * (1 - t) ** 1.6 * 2.2)
    }
    const s = this.spark
    for (let i = 0; i < s.count; i++) {
      if (s.life[i]! <= 0) continue
      s.life[i]! -= delta
      if (s.life[i]! <= 0) {
        s.x[i * 3 + 1] = -99
        continue
      }
      s.v[i * 3 + 1]! -= 9 * delta
      for (let axis = 0; axis < 3; axis++)
        s.x[i * 3 + axis]! += s.v[i * 3 + axis]! * delta
      const fade = Math.exp(-delta * 3.4)
      for (let axis = 0; axis < 3; axis++) s.c[i * 3 + axis]! *= fade
    }
    this.sparks.geometry.getAttribute('position').needsUpdate = true
    this.sparks.geometry.getAttribute('color').needsUpdate = true

    if (this.confetti.visible) {
      let alive = 0
      this.flakes.forEach((flake, i) => {
        if (flake.life > 0) {
          alive++
          flake.life -= delta
          flake.x.addScaledVector(flake.v, delta)
          flake.x.x += Math.sin(time * 1.7 + i) * delta * 0.6
          flake.turn.x += flake.spin.x * delta
          flake.turn.y += flake.spin.y * delta
          flake.turn.z += flake.spin.z * delta
          if (flake.x.y < -2) flake.life = 0
        }
        this.dummy.position.copy(
          flake.life > 0 ? flake.x : this.dummy.position.set(0, -50, 0),
        )
        this.dummy.rotation.copy(flake.turn)
        this.dummy.updateMatrix()
        this.confetti.setMatrixAt(i, this.dummy.matrix)
      })
      this.confetti.instanceMatrix.needsUpdate = true
      this.confetti.visible = alive > 0
    }

    const swing = show.still ? 0 : show.beat * (Math.PI / 8)
    this.beams.forEach((beam, i) => {
      const spread = 0.24 + show.energy * 0.3
      // Beams cross and open with the bars; Grandeur gathers them on the soloist.
      const free =
        beam.base * -0.36 +
        Math.sin(swing + beam.phase * 0.15 + (i % 2) * Math.PI) * spread
      const gather = Math.atan2(-beam.mesh.position.x, 13)
      beam.mesh.rotation.z = -(free + (gather - free) * show.glory * 0.85) * -1
      beam.mesh.rotation.x =
        (beam.side ? 0.52 : 0.12) +
        Math.cos(swing * 0.7 + beam.phase) * 0.1 * (show.still ? 0 : 1)
      const power =
        (0.09 +
          0.2 * show.energy +
          0.13 * show.pulse * show.energy +
          0.2 * show.glory) *
        (1 - show.dark)
      beam.material.uniforms.power!.value = power
      beam.material.uniforms.time!.value = show.still ? 0 : time
    })
    for (const flame of this.flames) {
      flame.power *= Math.exp(-delta * 2.6)
      flame.mesh.visible = flame.power > 0.05
      flame.material.uniforms.power!.value = flame.power
      flame.material.uniforms.time!.value = time
    }
    if (!show.still) {
      this.dust.position.y = Math.sin(time * 0.1) * 0.5
      this.dust.position.x = Math.sin(time * 0.07) * 0.8
    }
  }
  dispose() {
    for (const thing of this.owned) thing.dispose()
  }
}
