/** Every 3D model in the game, built from simple shapes. */
import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { ASSIST_COLOR, type Helper } from './assists'
import {
  BEAM_LENGTH,
  FENCE_HALF,
  ENEMIES,
  MAGNET_REACH,
  type EnemyKind,
  type Hazard,
} from './enemies'
import { KEY_COLOR, KEY_REACH } from './keys'
import type { Wall } from './walls'

export const solid = (color: string, glow = 0.25) =>
  new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    roughness: 0.55,
  })

export function part(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

/** A soft dark spot on the floor, so things in the air are easy to place. */
function floorSpot(parent: Object3D, size: number) {
  const spot = part(
    parent,
    new CircleGeometry(size, 24),
    new MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    0,
    0.07,
    0,
  )
  spot.rotation.x = -Math.PI / 2
}

/** Clean shapes with one clear feature each. Enemies face +z. */
export function buildEnemy(kind: EnemyKind): Group {
  const group = new Group()
  const { color, radius, height } = ENEMIES[kind]
  const body = solid(color)
  const dark = solid('#231a35', 0)
  const pale = solid('#ffffff', 0.1)
  const add = (
    geometry: BufferGeometry,
    material: Material = body,
    x = 0,
    y = height / 2,
    z = 0,
  ) => part(group, geometry, material, x, y, z)
  if (kind !== 'spinner' && kind !== 'gate' && kind !== 'fence')
    floorSpot(group, radius * 1.3)
  switch (kind) {
    case 'hound':
      add(new BoxGeometry(1.1, 0.9, 2), body, 0, 0.85, -0.2)
      add(new BoxGeometry(1, 0.9, 0.9), body, 0, 1.35, 1)
      add(new BoxGeometry(0.5, 0.35, 0.5), dark, 0, 1.15, 1.6)
      for (const x of [-0.35, 0.35]) {
        add(new ConeGeometry(0.2, 0.6, 4), body, x, 2.05, 0.9)
        for (const z of [-0.9, 0.5])
          add(new BoxGeometry(0.28, 0.5, 0.28), dark, x, 0.25, z)
      }
      break
    case 'sweeper': {
      const wheel = add(new CylinderGeometry(2.5, 2.5, 2, 28))
      wheel.rotation.z = Math.PI / 2
      wheel.name = 'wheel'
      for (let n = 0; n < 3; n++) {
        const spoke = part(wheel, new BoxGeometry(4.2, 2.2, 0.45), pale)
        spoke.rotation.y = (n / 3) * Math.PI
      }
      break
    }
    case 'spinner':
      add(new BoxGeometry(0.8, 0.3, BEAM_LENGTH * 2), body, 0, 0.2)
      for (let z = -BEAM_LENGTH + 2; z < BEAM_LENGTH; z += 8)
        add(new BoxGeometry(0.85, 0.34, 2), pale, 0, 0.2, z)
      break
    case 'lobber':
      add(new CylinderGeometry(1.1, 1.5, 1.2, 20), dark, 0, 0.6)
      add(new SphereGeometry(1.4, 20, 14), body, 0, 2.2)
      add(new CylinderGeometry(0.9, 0.7, 0.8, 20), dark, 0, 3.6)
      break
    case 'stomper':
      add(new BoxGeometry(3, 1.6, 3.8), body, 0, 1.1, 0.2)
      add(new BoxGeometry(2.2, 3, 2), body, 0, 3.2, -0.6)
      add(new BoxGeometry(3.2, 0.4, 4), pale, 0, 0.2, 0.2)
      break
    case 'minelayer':
      add(new SphereGeometry(radius, 20, 14))
      add(new CylinderGeometry(1.75, 1.75, 0.3, 24), dark)
      add(new CylinderGeometry(0.12, 0.12, 0.8, 8), dark, 0, 2.8)
      add(new SphereGeometry(0.25, 12, 8), pale, 0, 3.3)
      break
    case 'shy': {
      add(new CylinderGeometry(1.1, 1.4, 2.8, 20), body, 0, 1.4)
      add(new SphereGeometry(1.1, 20, 14), body, 0, 2.8)
      const halo = add(new TorusGeometry(1.7, 0.18, 10, 32), pale, 0, 2.2)
      halo.rotation.x = Math.PI / 2
      halo.name = 'halo'
      break
    }
    case 'magnet': {
      const arch = add(new TorusGeometry(1.4, 0.5, 12, 24, Math.PI), body, 0, 2)
      arch.rotation.z = Math.PI
      for (const x of [-1.4, 1.4]) {
        add(new CylinderGeometry(0.5, 0.5, 1, 16), body, x, 2.5)
        add(new CylinderGeometry(0.52, 0.52, 0.8, 16), pale, x, 3.3)
      }
      const reach = add(
        new RingGeometry(MAGNET_REACH - 0.4, MAGNET_REACH, 64),
        new MeshBasicMaterial({ color, side: DoubleSide }),
        0,
        0.08,
      )
      reach.rotation.x = -Math.PI / 2
      break
    }
    case 'mason':
      add(new BoxGeometry(2.4, 3.2, 2.2), body, 0, 1.6)
      add(new CylinderGeometry(0.9, 1.1, 0.7, 20), solid('#ffc24b'), 0, 3.5)
      add(new BoxGeometry(2.45, 0.12, 2.25), pale, 0, 1)
      add(new BoxGeometry(2.45, 0.12, 2.25), pale, 0, 2)
      break
    case 'gate':
      break
    case 'mole': {
      const dirt = solid('#5d4037', 0)
      add(new SphereGeometry(radius * 1.1, 20, 10), dirt, 0, 0).name = 'mound'
      const mole = new Group()
      mole.name = 'mole'
      part(mole, new CylinderGeometry(1.2, 1.5, 3, 20), body, 0, 1.5, 0)
      part(mole, new SphereGeometry(1.2, 20, 14), body, 0, 3, 0)
      const nose = solid('#ff8fab')
      part(mole, new SphereGeometry(0.4, 14, 10), nose, 0, 2.8, 1.25)
      group.add(mole)
      break
    }
    case 'ram':
      add(new BoxGeometry(2.4, 2.2, 3.4), body, 0, 1.6, -0.3)
      add(new BoxGeometry(2.8, 1.6, 0.8), pale, 0, 1.7, 1.7)
      for (const x of [-1.5, 1.5])
        add(new ConeGeometry(0.4, 1.8, 14), pale, x, 2.9, 1.5).rotation.x = 0.9
      for (const x of [-0.8, 0.8])
        for (const z of [-1.4, 0.8])
          add(new BoxGeometry(0.5, 0.6, 0.5), dark, x, 0.3, z)
      break
    case 'boulder': {
      const rock = add(new IcosahedronGeometry(radius, 1))
      rock.name = 'rock'
      const band = new TorusGeometry(radius * 0.97, 0.25, 8, 28)
      part(rock, band, dark).rotation.y = Math.PI / 2
      break
    }
    case 'ray': {
      const wings = add(new ConeGeometry(2.6, 3.4, 4), body, 0, 0)
      wings.rotation.x = Math.PI / 2
      wings.scale.set(1.3, 1, 0.25)
      add(new BoxGeometry(0.4, 0.4, 3), dark, 0, 0, -1.8)
      add(new BoxGeometry(1.4, 0.15, 0.7), pale, 0, 0.1, -3.2)
      break
    }
    case 'storm':
      for (const [x, y, z, size] of [
        [0, 0, 0, 3],
        [-3, -0.4, 0.4, 2.2],
        [3, -0.3, -0.3, 2.4],
        [0.8, 0.8, 1.8, 2],
      ] as const)
        add(new SphereGeometry(size, 18, 12), body, x, y, z)
      add(
        new ConeGeometry(0.8, 2.6, 4),
        solid('#ffe14d', 0.8),
        0,
        -3.4,
      ).rotation.x = Math.PI
      break
    case 'fence': {
      for (const z of [-FENCE_HALF, FENCE_HALF]) {
        const post = new CylinderGeometry(0.6, 0.8, height, 16)
        add(post, dark, 0, height / 2, z)
        add(new SphereGeometry(0.7, 16, 12), body, 0, height + 0.8, z)
      }
      const beam = new Group()
      beam.name = 'beam'
      const light = new MeshBasicMaterial({ color })
      for (let y = 1; y < height; y += 2.5)
        part(beam, new BoxGeometry(0.3, 0.3, FENCE_HALF * 2), light, 0, y, 0)
      group.add(beam)
      break
    }
    case 'swarm':
      add(new SphereGeometry(radius, 14, 10), body, 0, 0.9)
      add(new TorusGeometry(radius * 0.92, 0.13, 8, 20), dark, 0, 0.9)
      add(new ConeGeometry(0.2, 0.6, 10), dark, 0, 0.9, -0.8).rotation.x =
        -Math.PI / 2
      for (const x of [-0.6, 0.6])
        add(new BoxGeometry(0.7, 0.06, 0.4), pale, x, 1.4)
      break
    case 'slug': {
      const trunk = add(new SphereGeometry(1.3, 20, 12), body, 0, 0.7, -0.3)
      trunk.scale.set(0.9, 0.7, 1.6)
      add(new SphereGeometry(0.8, 18, 12), body, 0, 1.3, 1.2)
      break
    }
  }
  return group
}

export function buildHazard(hazard: Hazard): Object3D {
  if (hazard.kind === 'orb') {
    const orb = new Mesh(
      new SphereGeometry(0.75, 12, 10),
      new MeshBasicMaterial({ color: ENEMIES.lobber.color }),
    )
    orb.position.y = 1.3
    return orb
  }
  if (hazard.kind === 'ring') {
    const ring = new Mesh(
      new CylinderGeometry(1, 1, 0.55, 64, 1, true),
      new MeshBasicMaterial({
        color: ENEMIES.stomper.color,
        transparent: true,
        opacity: 0.85,
        side: DoubleSide,
      }),
    )
    ring.position.y = 0.28
    return ring
  }
  if (hazard.kind === 'bolt') {
    const bolt = new Group()
    const { radius, height } = hazard
    const shape = new CylinderGeometry(radius, radius, height, 28, 1, true)
    const light = new MeshBasicMaterial({
      color: '#9333ea',
      transparent: true,
      opacity: 0.3,
      side: DoubleSide,
      depthWrite: false,
    })
    part(bolt, shape, light, 0, height / 2, 0)
    const strike = part(
      bolt,
      new CylinderGeometry(radius * 0.8, radius * 0.8, height, 20),
      new MeshBasicMaterial({ color: '#d8b4fe' }),
      0,
      height / 2,
      0,
    )
    strike.name = 'strike'
    return bolt
  }
  if (hazard.kind === 'goo') {
    const goo = new Mesh(
      new CircleGeometry(hazard.radius, 24),
      new MeshBasicMaterial({
        color: ENEMIES.slug.color,
        transparent: true,
        opacity: 0.6,
      }),
    )
    goo.rotation.x = -Math.PI / 2
    goo.position.y = 0.05
    return goo
  }
  const mine = new Mesh(
    new CylinderGeometry(0.95, 0.95, 0.5, 16),
    solid(ENEMIES.minelayer.color),
  )
  mine.position.y = 0.25
  return mine
}

export function dispose(root: Object3D) {
  root.traverse((entry) => {
    if (!(entry instanceof Mesh)) return
    entry.geometry.dispose()
    for (const material of [entry.material].flat() as Material[]) {
      const { map } = material as MeshBasicMaterial
      map?.dispose()
      material.dispose()
    }
  })
}

/** A one-metre-high block that the view stretches to the wall's height. */
export function buildWall(wall: Wall): Object3D {
  const gate = wall.life === Infinity
  const group = new Group()
  const [width, depth] = [wall.half * 2, wall.thick * 2]
  const { color } = ENEMIES[gate ? 'gate' : 'mason']
  part(group, new BoxGeometry(width, 1, depth), solid(color), 0, 0.5, 0)
  const trim = solid(gate ? '#8fa3c7' : '#ffd9c7', 0.2)
  const cap = new BoxGeometry(width + 0.4, 0.1, depth + 0.4)
  part(group, cap, trim, 0, 0.96, 0)
  const band = new BoxGeometry(width + 0.05, 0.04, depth + 0.05)
  part(group, band, trim, 0, 0.45, 0)
  return group
}

/** A spinning key in a tall beam of light, to be seen from anywhere. */
export function buildKey(): Group {
  const group = new Group()
  const gold = solid(KEY_COLOR, 0.6)
  const beam = new MeshBasicMaterial({
    color: KEY_COLOR,
    transparent: true,
    opacity: 0.55,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
  })
  part(group, new CylinderGeometry(3, 3, 120, 24, 1, true), beam, 0, 60, 0)
  const pad = new CylinderGeometry(KEY_REACH, KEY_REACH, 0.12, 48)
  part(group, pad, beam, 0, 0.07, 0)
  const key = new Group()
  key.name = 'key'
  key.position.y = 4.5
  part(key, new TorusGeometry(1.5, 0.45, 12, 32), gold, 0, 1.6, 0)
  part(key, new BoxGeometry(0.75, 4.2, 0.75), gold, 0, -1.8, 0)
  for (const y of [-2.3, -3.5])
    part(key, new BoxGeometry(1.6, 0.6, 0.7), gold, 0.9, y, 0)
  group.add(key)
  return group
}

/** Faces +z, like the enemies. */
export function buildRunner(): Group {
  const runner = new Group()
  const suit = solid('#1f2547', 0.1)
  const orange = solid('#ff7a1a')
  part(runner, new BoxGeometry(0.75, 0.8, 0.45), suit, 0, 1.15, 0)
  part(runner, new BoxGeometry(0.8, 0.18, 0.5), orange, 0, 1.35, 0)
  part(runner, new SphereGeometry(0.36, 20, 14), orange, 0, 1.9, 0)
  part(runner, new BoxGeometry(0.5, 0.18, 0.2), suit, 0, 1.94, 0.28)
  for (const [name, x] of [
    ['legL', -0.2],
    ['legR', 0.2],
  ] as const) {
    const leg = new Group()
    leg.name = name
    leg.position.set(x, 0.8, 0)
    part(leg, new BoxGeometry(0.26, 0.65, 0.28), suit, 0, -0.32, 0)
    part(leg, new BoxGeometry(0.3, 0.2, 0.5), orange, 0, -0.7, 0.08)
    runner.add(leg)
  }
  return runner
}

/** See-through, and worn by the runner too. */
export function buildBubble(): Mesh {
  return new Mesh(
    new SphereGeometry(1.5, 24, 16),
    new MeshBasicMaterial({
      color: ASSIST_COLOR,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  )
}

export function buildWings(): Group {
  const wings = new Group()
  const green = solid(ASSIST_COLOR, 0.35)
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  for (const side of [-1, 1]) {
    for (const [n, length] of [1.5, 1.2, 0.8].entries()) {
      const feather = new BoxGeometry(length, 0.24, 0.1)
      const colour = n === 1 ? white : green
      const y = 0.25 - n * 0.27
      const placed = part(wings, feather, colour, side * length * 0.55, y, 0)
      placed.rotation.z = side * 0.3
    }
  }
  return wings
}

/** The runner's shape, all in green. */
export function buildDecoy(): Group {
  const decoy = buildRunner()
  const green = solid(ASSIST_COLOR, 0.35)
  decoy.traverse((entry) => {
    if (!(entry instanceof Mesh)) return
    ;(entry.material as Material).dispose()
    entry.material = green
  })
  return decoy
}

/** One metre across, stretched as the shockwave grows. */
export function buildBlast(): Mesh {
  const wave = new Mesh(
    new RingGeometry(0.86, 1, 64),
    new MeshBasicMaterial({
      color: ASSIST_COLOR,
      transparent: true,
      opacity: 0.6,
      side: DoubleSide,
      depthWrite: false,
    }),
  )
  wave.rotation.x = -Math.PI / 2
  return wave
}

/** Everything that helps is green with white details. */
export function buildHelper(helper: Pick<Helper, 'kind' | 'exit'>): Group {
  const group = new Group()
  const green = solid(ASSIST_COLOR, 0.35)
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  switch (helper.kind) {
    case 'pads':
      part(group, new CylinderGeometry(3.4, 3.7, 0.35, 32), green, 0, 0.18, 0)
      part(group, new CylinderGeometry(2.4, 2.4, 0.1, 32), white, 0, 0.36, 0)
      part(group, new CylinderGeometry(1.5, 1.5, 0.1, 32), green, 0, 0.42, 0)
      break
    case 'orbs': {
      const ball = new Group()
      ball.name = 'ball'
      ball.position.y = 3
      part(ball, new SphereGeometry(1.3, 20, 14), green)
      const ring = part(ball, new TorusGeometry(2.2, 0.16, 10, 36), white)
      ring.rotation.x = 1.25
      group.add(ball)
      floorSpot(group, 1.6)
      break
    }
    case 'strips':
      part(group, new BoxGeometry(5, 0.2, 8), green, 0, 0.1, 0)
      for (const z of [-2, 1]) {
        const arrow = part(group, new ConeGeometry(1.6, 2, 3), white, 0, 0.2, z)
        arrow.rotation.x = Math.PI / 2
        arrow.scale.z = 0.05
      }
      break
    case 'flakes':
      for (let n = 0; n < 3; n++) {
        const arm = new BoxGeometry(0.4, 3, 0.4)
        part(group, arm, green, 0, 2.2, 0).rotation.z = (n / 3) * Math.PI
      }
      part(group, new SphereGeometry(0.6, 16, 12), white, 0, 2.2, 0)
      floorSpot(group, 1.2)
      break
    case 'doors': {
      for (const x of [-2.4, 2.4])
        part(group, new BoxGeometry(0.6, 5, 0.7), green, x, 2.5, 0)
      part(group, new BoxGeometry(5.4, 0.6, 0.7), green, 0, 5.1, 0)
      const glow = new MeshBasicMaterial({
        color: helper.exit ? '#7af0a8' : '#ffffff',
        transparent: true,
        opacity: 0.6,
      })
      part(group, new BoxGeometry(4.3, 4.8, 0.1), glow, 0, 2.4, 0)
      break
    }
    case 'shields': {
      const bubble = buildBubble()
      bubble.position.y = 2.2
      group.add(bubble)
      part(group, new CylinderGeometry(1.3, 1.6, 0.4, 24), green, 0, 0.2, 0)
      part(group, new BoxGeometry(0.4, 1.4, 0.4), white, 0, 2.2, 0)
      part(group, new BoxGeometry(1.4, 0.4, 0.4), white, 0, 2.2, 0)
      break
    }
    case 'wings': {
      const wings = buildWings()
      wings.scale.setScalar(1.9)
      wings.position.y = 2.2
      group.add(wings)
      floorSpot(group, 1.4)
      break
    }
    case 'rings': {
      const hoop = new Group()
      hoop.name = 'ball'
      hoop.position.y = 3
      part(hoop, new TorusGeometry(2.9, 0.4, 12, 40), green)
      part(hoop, new TorusGeometry(2.4, 0.12, 8, 40), white)
      group.add(hoop)
      floorSpot(group, 1.6)
      break
    }
    case 'decoys': {
      const double = buildDecoy()
      double.position.y = 0.5
      double.scale.setScalar(1.4)
      group.add(double)
      part(group, new CylinderGeometry(1.4, 1.7, 0.5, 24), white, 0, 0.25, 0)
      break
    }
    case 'bells':
      part(group, new CylinderGeometry(0.5, 1.7, 2, 24), green, 0, 2.4, 0)
      part(group, new SphereGeometry(0.5, 16, 12), green, 0, 3.4, 0)
      part(group, new CylinderGeometry(1.8, 1.8, 0.25, 24), white, 0, 1.4, 0)
      part(group, new SphereGeometry(0.4, 14, 10), white, 0, 1.1, 0)
      for (const x of [-2.2, 2.2])
        part(group, new BoxGeometry(0.35, 4.4, 0.35), green, x, 2.2, 0)
      part(group, new BoxGeometry(4.8, 0.35, 0.35), green, 0, 4.3, 0)
      break
  }
  return group
}
