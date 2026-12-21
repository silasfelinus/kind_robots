// The house, in silhouette: a few hundred people between the player and the
// stage and in the boxes, lit from behind by the show. They sway, bounce and
// raise their arms as the mood climbs, entirely in the vertex shader.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { seeded } from './kit'

const VERTEX = /* glsl */ `
  attribute float part;
  attribute vec4 who;
  uniform float beat;
  uniform float time;
  uniform float mood;
  uniform float energy;
  uniform float still;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vTone;
  varying float vLight;
  mat2 turn(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
  void main() {
    vec3 p = position;
    vec3 n = normal;
    float seed = who.x;
    float eager = smoothstep(seed * 0.95, seed * 0.95 + 0.25, mood);
    float swing = sin(beat * 3.14159265 + seed * 1.4);
    float move = 1.0 - still * 0.85;
    if (abs(part) > 0.5) {
      // Arms hang, then rise with the mood; the keenest clap over their heads.
      float side = sign(part);
      float raised = eager * (0.65 + 0.35 * step(0.35, who.y));
      float angle = side * mix(0.12, 2.86 + 0.16 * swing * move + (seed - 0.5) * 0.3, raised);
      vec2 pivot = vec2(side * 0.23, 1.28);
      p.xy = turn(angle) * (p.xy - pivot) + pivot;
      n.xy = turn(angle) * n.xy;
    }
    float hop = abs(sin(beat * 3.14159265 + seed * 0.8)) * energy * eager * 0.2 * move;
    p.x += sin(beat * 1.5707963 + seed * 6.0) * 0.06 * p.y * mood * move;
    p.y += hop;
    vec4 world = modelMatrix * instanceMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vNormalW = normalize(mat3(modelMatrix * instanceMatrix) * n);
    vTone = who.z;
    vLight = who.w;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`

const FRAGMENT = /* glsl */ `
  uniform vec3 stage;
  uniform vec3 rimA;
  uniform vec3 rimB;
  uniform vec3 haze;
  uniform float energy;
  uniform float pulse;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vTone;
  varying float vLight;
  void main() {
    vec3 n = normalize(vNormalW);
    vec3 view = normalize(cameraPosition - vWorld);
    // The stage is a wall of light beyond them, so it catches every edge.
    vec3 toStage = normalize(vec3(0.0, 6.0, -19.0) - vWorld);
    float back = max(0.0, dot(n, toStage));
    float edge = pow(1.0 - max(0.0, dot(n, view)), 2.2);
    vec3 cloth = mix(vec3(0.008, 0.005, 0.01), vec3(0.028, 0.013, 0.02), vTone);
    vec3 side = mix(rimA, rimB, step(0.0, vWorld.x));
    vec3 color = cloth * (0.35 + 0.5 * energy);
    float top = smoothstep(-0.2, 1.6, vWorld.y + 1.9);
    color += stage * pow(back, 3.0) * (0.02 + 0.05 * energy) * (0.5 + 0.5 * vTone);
    color += side * edge * pow(back, 1.5) * (0.35 + 1.1 * energy + 0.5 * pulse * energy) * top;
    color += side * edge * max(0.0, n.y) * 0.08 * (0.4 + energy);
    color *= 0.35 + 0.65 * top;
    float far = clamp((length(cameraPosition - vWorld) - 5.0) / 26.0, 0.0, 1.0);
    color = mix(color, haze * (0.5 + 0.6 * energy), far * 0.35);
    gl_FragColor = vec4(color, 1.0);
  }`

function personGeometry(): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = []
  const add = (
    geometry: THREE.BufferGeometry,
    part: number,
    y: number,
    x = 0,
    scale: readonly [number, number, number] = [1, 1, 1],
  ) => {
    const piece = geometry.toNonIndexed()
    piece.scale(...scale)
    piece.translate(x, y, 0)
    piece.deleteAttribute('uv')
    piece.setAttribute(
      'part',
      new THREE.Float32BufferAttribute(
        new Float32Array(piece.getAttribute('position').count).fill(part),
        1,
      ),
    )
    pieces.push(piece)
    geometry.dispose()
  }
  const body = new THREE.LatheGeometry(
    [
      [0.02, 0],
      [0.19, 0.02],
      [0.2, 0.5],
      [0.185, 0.78],
      [0.235, 1.12],
      [0.25, 1.26],
      [0.19, 1.36],
      [0.075, 1.4],
      [0.062, 1.5],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    11,
  )
  add(body, 0, 0, 0, [1.14, 1, 0.68])
  add(new THREE.SphereGeometry(0.115, 11, 8), 0, 1.6, 0, [0.92, 1.18, 1.02])
  // A head of hair, so nobody is an egg.
  const hair = new THREE.SphereGeometry(
    0.128,
    10,
    6,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.62,
  )
  hair.translate(0, 0.012, -0.02)
  add(hair, 0, 1.615, 0, [1, 1.12, 1.08])
  for (const side of [-1, 1]) {
    const arm = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.2, 1.3, 0),
        new THREE.Vector3(side * 0.29, 1.08, 0.01),
        new THREE.Vector3(side * 0.31, 0.88, 0.04),
        new THREE.Vector3(side * 0.24, 0.62, 0.1),
      ]),
      7,
      0.05,
      6,
      false,
    )
    add(arm, side, 0)
    const hand = new THREE.SphereGeometry(0.058, 7, 5)
    hand.translate(side * 0.235, 0.57, 0.11)
    add(hand, side, 0, 0, [1, 1.05, 1])
  }
  const merged = mergeGeometries(pieces, false)
  for (const piece of pieces) piece.dispose()
  return merged
}

export class Crowd {
  readonly group = new THREE.Group()
  private readonly material: THREE.ShaderMaterial
  private readonly people: THREE.InstancedMesh
  private readonly lights: THREE.InstancedMesh
  private readonly lightMaterial: THREE.MeshBasicMaterial
  private readonly total: number
  private lit = 0

  constructor(count: number) {
    const random = seeded(77)
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        beat: { value: 0 },
        time: { value: 0 },
        mood: { value: 0.4 },
        energy: { value: 0.4 },
        pulse: { value: 0 },
        still: { value: 0 },
        stage: { value: new THREE.Color(0xffc27a) },
        rimA: { value: new THREE.Color() },
        rimB: { value: new THREE.Color() },
        haze: { value: new THREE.Color() },
      },
    })
    const spots: {
      x: number
      y: number
      z: number
      yaw: number
      size: number
    }[] = []
    // The floor, in loose rows either side of the runway.
    const rows = 19
    for (let row = 0; row < rows; row++)
      for (const side of [-1, 1])
        for (let i = 0; i < 17; i++) {
          const x = side * (2.6 + i * 0.6 + random() * 0.26 + (row % 2) * 0.3)
          const z = 2 - row * 0.88 + random() * 0.4
          if (Math.abs(x) > 12.4) continue
          spots.push({
            x,
            y: -1.9,
            z,
            yaw: Math.PI + (random() - 0.5) * 0.5 - x * 0.03,
            size: 0.94 + random() * 0.22,
          })
        }
    // The boxes.
    for (const side of [-1, 1])
      for (let tier = 0; tier < 3; tier++)
        for (let i = 0; i < 5; i++)
          for (let seat = 0; seat < 4; seat++) {
            const t = i / 4
            const along = (seat - 1.5) * 0.72
            spots.push({
              x: side * (13.95 - t * 1.4),
              y: 0.45 + tier * 4,
              z: -1.5 - t * 15.5 + along,
              yaw: Math.PI - side * 0.95,
              size: 0.95 + random() * 0.15,
            })
          }
    // A smaller house thins out evenly, not from the back.
    const chosen = spots
      .map((spot) => ({ spot, order: random() }))
      .sort((a, b) => a.order - b.order)
      .slice(0, count)
      .map((entry) => entry.spot)
    this.total = chosen.length
    const geometry = personGeometry()
    const who = new Float32Array(this.total * 4)
    this.people = new THREE.InstancedMesh(geometry, this.material, this.total)
    this.people.frustumCulled = false
    const dummy = new THREE.Object3D()
    this.lightMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 })
    this.lights = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.05, 8, 6),
      this.lightMaterial,
      Math.floor(this.total / 4),
    )
    this.lights.frustumCulled = false
    chosen.forEach((spot, i) => {
      who.set([random(), random(), random(), random()], i * 4)
      dummy.position.set(spot.x, spot.y, spot.z)
      dummy.rotation.y = spot.yaw
      dummy.scale.setScalar(spot.size)
      dummy.updateMatrix()
      this.people.setMatrixAt(i, dummy.matrix)
      if (i % 4 === 0 && i / 4 < this.lights.count) {
        dummy.position.y += 2.12 * spot.size
        dummy.position.x += 0.2
        dummy.updateMatrix()
        this.lights.setMatrixAt(i / 4, dummy.matrix)
      }
    })
    geometry.setAttribute('who', new THREE.InstancedBufferAttribute(who, 4))
    this.group.add(this.people, this.lights)
  }

  setColors(a: number, b: number, haze: number) {
    const u = this.material.uniforms
    u.rimA!.value.set(a)
    u.rimB!.value.set(b)
    u.haze!.value.set(haze)
  }
  /** Small lights held up in the dark, for the songs that need them. */
  setLights(on: number) {
    this.lit = on
  }
  update(show: {
    time: number
    delta: number
    beat: number
    pulse: number
    energy: number
    mood: number
    still: boolean
  }) {
    const u = this.material.uniforms
    u.time!.value = show.time
    u.beat!.value = show.beat
    u.pulse!.value = show.pulse
    u.mood!.value +=
      (show.mood - u.mood!.value) * (1 - Math.exp(-show.delta * 2))
    u.energy!.value = show.energy
    u.still!.value = show.still ? 1 : 0
    this.lights.visible = this.lit > 0.01
    this.lightMaterial.color.setRGB(3.4, 2.9, 2.1).multiplyScalar(this.lit)
    this.lights.position.x = show.still
      ? 0
      : Math.sin((show.beat * Math.PI) / 4) * 0.1
  }
  dispose() {
    this.people.geometry.dispose()
    this.lights.geometry.dispose()
    this.people.dispose()
    this.lights.dispose()
    this.material.dispose()
    this.lightMaterial.dispose()
  }
}
