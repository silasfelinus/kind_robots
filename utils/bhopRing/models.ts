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
  TorusGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { ASSIST_COLOR, type Helper } from './assists'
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

function eyes(parent: Object3D, y: number, z: number, gap: number, size = 0.3) {
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  const dark = new MeshBasicMaterial({ color: '#140a1f' })
  for (const side of [-gap, gap]) {
    part(parent, new SphereGeometry(size, 14, 10), white, side, y, z)
    const pupil = new SphereGeometry(size * 0.55, 12, 8)
    part(parent, pupil, dark, side, y, z + size * 0.65)
  }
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

/** Clean shapes, eyes and one clear feature each. Enemies face +z. */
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
  if (kind !== 'spinner' && kind !== 'gate') floorSpot(group, radius * 1.3)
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
      eyes(group, 1.5, 1.42, 0.27, 0.16)
      break
    case 'sweeper': {
      const wheel = add(new CylinderGeometry(2.5, 2.5, 2, 28))
      wheel.rotation.z = Math.PI / 2
      wheel.name = 'wheel'
      part(wheel, new CylinderGeometry(1.5, 1.5, 2.2, 24), dark)
      part(wheel, new BoxGeometry(4.4, 2.3, 0.6), pale)
      break
    }
    case 'spinner':
      add(new BoxGeometry(0.8, 0.5, BEAM_LENGTH * 2), body, 0, 0.4)
      for (let z = -BEAM_LENGTH + 2; z < BEAM_LENGTH; z += 8)
        add(new BoxGeometry(0.85, 0.55, 2), pale, 0, 0.4, z)
      for (const z of [-BEAM_LENGTH, BEAM_LENGTH])
        add(new SphereGeometry(1, 16, 12), body, 0, 0.9, z)
      break
    case 'lobber':
      add(new CylinderGeometry(1.1, 1.5, 1.2, 20), dark, 0, 0.6)
      add(new SphereGeometry(1.4, 20, 14), body, 0, 2.2)
      add(new CylinderGeometry(0.9, 0.7, 0.8, 20), dark, 0, 3.6)
      eyes(group, 2.5, 1.15, 0.5)
      break
    case 'stomper':
      add(new BoxGeometry(3, 1.6, 3.8), body, 0, 1.1, 0.2)
      add(new BoxGeometry(2.2, 3, 2), body, 0, 3.2, -0.6)
      add(new BoxGeometry(3.2, 0.4, 4), pale, 0, 0.2, 0.2)
      eyes(group, 1.4, 2.1, 0.7, 0.36)
      break
    case 'minelayer':
      add(new SphereGeometry(radius, 20, 14))
      add(new CylinderGeometry(1.75, 1.75, 0.3, 24), dark)
      add(new CylinderGeometry(0.12, 0.12, 0.8, 8), dark, 0, 2.8)
      add(new SphereGeometry(0.25, 12, 8), pale, 0, 3.3)
      eyes(group, 1.85, 1.05, 0.42, 0.25)
      break
    case 'shy': {
      add(new CylinderGeometry(1.1, 1.4, 2.8, 20), body, 0, 1.4)
      add(new SphereGeometry(1.1, 20, 14), body, 0, 2.8)
      eyes(group, 3, 0.95, 0.42)
      const hands = new Group()
      hands.name = 'hands'
      for (const x of [-0.5, 0.5])
        part(hands, new BoxGeometry(0.85, 0.95, 0.3), pale, x, 3, 1.4)
      group.add(hands)
      break
    }
    case 'magnet': {
      const arch = add(new TorusGeometry(1.4, 0.5, 12, 24, Math.PI), body, 0, 2)
      arch.rotation.z = Math.PI
      for (const x of [-1.4, 1.4]) {
        add(new CylinderGeometry(0.5, 0.5, 1, 16), body, x, 2.5)
        add(new CylinderGeometry(0.52, 0.52, 0.8, 16), pale, x, 3.3)
      }
      eyes(group, 1, 0.45, 0.45)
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
      eyes(group, 2.6, 1.1, 0.55)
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
      eyes(mole, 3.4, 0.95, 0.45, 0.22)
      group.add(mole)
      break
    }
    case 'slug': {
      const trunk = add(new SphereGeometry(1.3, 20, 12), body, 0, 0.7, -0.3)
      trunk.scale.set(0.9, 0.7, 1.6)
      add(new SphereGeometry(0.8, 18, 12), body, 0, 1.3, 1.2)
      eyes(group, 2, 1.4, 0.4)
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
      part(ball, new TorusGeometry(2.3, 0.16, 10, 36), white)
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
  }
  return group
}
