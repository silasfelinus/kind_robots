/** Every 3D model in the game, built from simple shapes. */
import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { ASSIST_COLOR, ORB_HEIGHT, type Helper } from './assists'
import {
  BEAM_LENGTH,
  ENEMIES,
  MAGNET_REACH,
  type EnemyKind,
  type Hazard,
} from './enemies'
import type { Wall } from './walls'

export const solid = (color: string, glow = 0.25) =>
  new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    roughness: 0.55,
    flatShading: true,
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

/** One plain shape each, sized to what hits the player. Faces +z. */
export function buildEnemy(kind: EnemyKind): Group {
  const group = new Group()
  const { color, radius, height } = ENEMIES[kind]
  const body = solid(color)
  const add = (geometry: BufferGeometry, y = height / 2) =>
    part(group, geometry, body, 0, y, 0)
  switch (kind) {
    case 'hound':
      add(new BoxGeometry(1.4, height, 2.2))
      break
    case 'sweeper':
      add(new CylinderGeometry(2.5, 2.5, 2.4, 24)).rotation.z = Math.PI / 2
      break
    case 'spinner':
      add(new BoxGeometry(0.8, 0.5, BEAM_LENGTH * 2), 0.4)
      break
    case 'lobber':
      add(new ConeGeometry(radius, height, 24))
      break
    case 'stomper':
      add(new BoxGeometry(3.6, height, 3.6))
      break
    case 'minelayer':
      add(new SphereGeometry(radius, 20, 14))
      break
    case 'shy':
      add(new CylinderGeometry(radius, radius, height, 24))
      break
    case 'magnet': {
      add(new SphereGeometry(radius, 24, 16), radius)
      const reach = part(
        group,
        new RingGeometry(MAGNET_REACH - 0.4, MAGNET_REACH, 64),
        new MeshBasicMaterial({ color, side: DoubleSide }),
        0,
        0.08,
        0,
      )
      reach.rotation.x = -Math.PI / 2
      break
    }
    case 'mason':
      add(new BoxGeometry(2.6, height, 2.6))
      break
    case 'gate':
      break
    case 'mole':
      add(new CylinderGeometry(radius, radius, 0.5, 24), 0.25).name = 'mound'
      add(new ConeGeometry(radius, height, 24)).name = 'mole'
      break
    case 'slug':
      add(new BoxGeometry(2.2, 1.6, 3), 0.8)
      break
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
  const { color } = ENEMIES[wall.life === Infinity ? 'gate' : 'mason']
  const group = new Group()
  part(
    group,
    new BoxGeometry(wall.half * 2, 1, wall.thick * 2),
    solid(color),
    0,
    0.5,
    0,
  )
  return group
}

export function buildRunner(): Group {
  const runner = new Group()
  part(
    runner,
    new BoxGeometry(0.8, 1.3, 0.5),
    solid('#1f2547', 0.1),
    0,
    0.65,
    0,
  )
  part(runner, new SphereGeometry(0.36, 20, 14), solid('#ff7a1a'), 0, 1.66, 0)
  return runner
}

export function buildHelper(helper: Pick<Helper, 'kind' | 'exit'>): Group {
  const group = new Group()
  const green = solid(ASSIST_COLOR, 0.35)
  switch (helper.kind) {
    case 'pads':
      part(group, new CylinderGeometry(3.4, 3.4, 0.3, 32), green, 0, 0.15, 0)
      break
    case 'orbs':
      part(group, new SphereGeometry(1.2, 20, 14), green, 0, ORB_HEIGHT, 0)
      break
    case 'strips':
      part(group, new BoxGeometry(5, 0.2, 8), green, 0, 0.1, 0)
      break
    case 'flakes':
      part(group, new BoxGeometry(1.8, 1.8, 1.8), green, 0, 2, 0)
      break
    case 'doors':
      part(
        group,
        new BoxGeometry(5, 5, 0.4),
        helper.exit ? green : new MeshBasicMaterial({ color: '#9be8b8' }),
        0,
        2.5,
        0,
      )
      break
  }
  return group
}
