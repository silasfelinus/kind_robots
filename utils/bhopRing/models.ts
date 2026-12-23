/** Every 3D model in the game, built from simple shapes. */
import {
  AdditiveBlending,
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
import { ASSIST_COLOR, ORB_HEIGHT, type Helper } from './assists'
import { BEAM_LENGTH, ENEMIES, type EnemyKind, type Hazard } from './enemies'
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

function eyes(parent: Object3D, y: number, z: number, gap: number, size = 0.2) {
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  const dark = new MeshBasicMaterial({ color: '#140a1f' })
  for (const side of [-1, 1]) {
    part(parent, new SphereGeometry(size, 10, 8), white, side * gap, y, z)
    part(
      parent,
      new SphereGeometry(size * 0.55, 8, 6),
      dark,
      side * gap,
      y,
      z + size * 0.65,
    )
  }
}

/** Enemies face +z in their own space. */
export function buildEnemy(kind: EnemyKind): Group {
  const group = new Group()
  const { color } = ENEMIES[kind]
  const body = solid(color)
  const dark = solid('#2b1a35', 0)
  switch (kind) {
    case 'hound':
      part(group, new BoxGeometry(0.9, 0.8, 1.9), body, 0, 0.95, 0)
      part(group, new BoxGeometry(0.75, 0.7, 0.8), body, 0, 1.35, 1.15)
      part(group, new BoxGeometry(0.4, 0.3, 0.5), dark, 0, 1.2, 1.7)
      for (const x of [-0.3, 0.3]) {
        part(group, new ConeGeometry(0.16, 0.5, 4), body, x, 1.9, 1)
        for (const z of [-0.7, 0.7])
          part(group, new BoxGeometry(0.22, 0.7, 0.22), dark, x, 0.35, z)
      }
      eyes(group, 1.48, 1.5, 0.22, 0.13)
      break
    case 'sweeper': {
      const wheel = part(
        group,
        new CylinderGeometry(2.5, 2.5, 2.2, 14),
        body,
        0,
        2.5,
        0,
      )
      wheel.rotation.z = Math.PI / 2
      wheel.name = 'wheel'
      for (let n = 0; n < 7; n++) {
        const angle = (n / 7) * Math.PI * 2
        part(
          wheel,
          new BoxGeometry(0.6, 2.4, 0.6),
          dark,
          Math.sin(angle) * 2.4,
          0,
          Math.cos(angle) * 2.4,
        )
      }
      break
    }
    case 'spinner': {
      part(
        group,
        new BoxGeometry(0.5, 0.35, BEAM_LENGTH * 2),
        new MeshBasicMaterial({ color }),
        0,
        0.4,
        0,
      )
      part(
        group,
        new BoxGeometry(1.4, 0.7, BEAM_LENGTH * 2),
        new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.22,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
        0,
        0.4,
        0,
      )
      for (const z of [-BEAM_LENGTH, BEAM_LENGTH])
        part(group, new SphereGeometry(0.7, 12, 10), body, 0, 0.7, z)
      break
    }
    case 'lobber':
      part(group, new CylinderGeometry(1.1, 1.6, 1.4, 8), dark, 0, 0.7, 0)
      part(group, new SphereGeometry(1.35, 12, 10), body, 0, 2.3, 0)
      part(group, new CylinderGeometry(0.7, 0.9, 0.8, 10), dark, 0, 3.7, 0)
      eyes(group, 2.6, 1.15, 0.45, 0.26)
      break
    case 'stomper': {
      const boot = new Group()
      boot.name = 'boot'
      part(boot, new BoxGeometry(2.6, 1.4, 3.6), body, 0, 0.7, 0.3)
      part(boot, new CylinderGeometry(1.1, 1.3, 3, 10), body, 0, 2.8, -0.6)
      part(boot, new BoxGeometry(2.8, 0.35, 3.8), dark, 0, 0.18, 0.3)
      eyes(boot, 1.2, 2.1, 0.6, 0.28)
      group.add(boot)
      break
    }
    case 'minelayer':
      part(group, new SphereGeometry(1.2, 12, 10), body, 0, 1.3, 0)
      part(group, new CylinderGeometry(0.2, 0.2, 0.7, 6), dark, 0, 2.6, 0)
      part(
        group,
        new TorusGeometry(1.35, 0.16, 6, 18),
        dark,
        0,
        1.3,
        0,
      ).rotation.x = Math.PI / 2
      eyes(group, 1.6, 1.05, 0.4, 0.22)
      break
    case 'shy': {
      const cloth = solid(color, 0.45)
      part(group, new SphereGeometry(1.1, 14, 12), cloth, 0, 3, 0)
      part(group, new CylinderGeometry(1.1, 1.5, 2.6, 12), cloth, 0, 1.7, 0)
      const hands = new Group()
      hands.name = 'hands'
      for (const x of [-0.42, 0.42])
        part(hands, new BoxGeometry(0.7, 0.8, 0.25), cloth, x, 3.1, 1.15)
      group.add(hands)
      eyes(group, 3.1, 0.95, 0.4, 0.28)
      break
    }
    case 'magnet': {
      const arch = part(
        group,
        new TorusGeometry(1.4, 0.5, 8, 16, Math.PI),
        body,
        0,
        2.2,
        0,
      )
      arch.rotation.z = Math.PI
      const tip = solid('#f4f4ff', 0.2)
      for (const x of [-1.4, 1.4]) {
        part(group, new CylinderGeometry(0.5, 0.5, 0.9, 10), body, x, 2.6, 0)
        part(group, new CylinderGeometry(0.52, 0.52, 0.6, 10), tip, x, 3.3, 0)
      }
      for (const size of [4, 9, 15]) {
        const field = part(
          group,
          new RingGeometry(size, size + 0.18, 40),
          new MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.4,
            side: DoubleSide,
          }),
          0,
          0.08,
          0,
        )
        field.rotation.x = -Math.PI / 2
      }
      break
    }
    case 'mason':
      for (let row = 0; row < 4; row++)
        for (const side of [-0.75, 0.75])
          part(
            group,
            new BoxGeometry(1.4, 0.6, 1.5),
            row % 2 ? body : solid('#cf7a5d', 0.1),
            side + (row % 2 ? 0.2 : -0.2),
            0.35 + row * 0.68,
            0,
          )
      part(
        group,
        new CylinderGeometry(0.75, 0.95, 0.6, 12),
        solid('#ffc24b'),
        0,
        3.2,
        0,
      )
      eyes(group, 2.4, 0.8, 0.45, 0.28)
      break
    case 'gate':
      break
    case 'mole': {
      const mound = part(
        group,
        new SphereGeometry(2.2, 14, 8),
        solid('#5d4037', 0),
        0,
        0,
        0,
      )
      mound.name = 'mound'
      mound.scale.y = 0.3
      const mole = new Group()
      mole.name = 'mole'
      part(mole, new CylinderGeometry(1.1, 1.4, 3, 12), body, 0, 1.5, 0)
      part(mole, new SphereGeometry(1.1, 12, 10), body, 0, 3, 0)
      part(mole, new SphereGeometry(0.32, 8, 6), solid('#ff8fab'), 0, 2.9, 1.15)
      for (const x of [-1.25, 1.25])
        part(
          mole,
          new BoxGeometry(0.7, 0.35, 0.9),
          solid('#ffd6a5'),
          x,
          1.9,
          0.6,
        )
      eyes(mole, 3.35, 0.85, 0.4, 0.2)
      group.add(mole)
      break
    }
    case 'slug': {
      const trunk = part(
        group,
        new SphereGeometry(1.2, 14, 10),
        body,
        0,
        0.75,
        -0.3,
      )
      trunk.scale.set(0.9, 0.7, 1.7)
      part(group, new SphereGeometry(0.75, 12, 10), body, 0, 1.4, 1.3)
      for (const x of [-0.3, 0.3])
        part(group, new CylinderGeometry(0.08, 0.1, 0.8, 6), body, x, 2.1, 1.4)
      eyes(group, 2.45, 1.4, 0.3, 0.2)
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
  const mine = new Group()
  part(
    mine,
    new CylinderGeometry(0.75, 0.95, 0.35, 10),
    solid('#3a2140', 0),
    0,
    0.18,
    0,
  )
  part(
    mine,
    new SphereGeometry(0.3, 8, 6),
    new MeshBasicMaterial({ color: ENEMIES.minelayer.color }),
    0,
    0.45,
    0,
  )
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
  const width = wall.half * 2
  const material = solid(ENEMIES[gate ? 'gate' : 'mason'].color, 0.15)
  part(group, new BoxGeometry(width, 1, wall.thick * 2), material, 0, 0.5, 0)
  const trim = solid(gate ? '#8fa3c7' : '#e8b09c', 0.2)
  for (const y of [0.33, 0.66, 1])
    part(
      group,
      new BoxGeometry(width + 0.1, 0.05, wall.thick * 2 + 0.1),
      trim,
      0,
      y,
      0,
    )
  return group
}

/** Faces +z, like the enemies. */
export function buildRunner(): Group {
  const runner = new Group()
  const suit = solid('#1f2547', 0.1)
  const skin = solid('#ffd6b0', 0.1)
  const scarf = solid('#ff7a1a', 0.3)
  part(runner, new BoxGeometry(0.6, 0.7, 0.36), suit, 0, 1.15, 0)
  part(runner, new SphereGeometry(0.3, 14, 12), skin, 0, 1.8, 0)
  part(runner, new SphereGeometry(0.32, 14, 12), suit, 0, 1.88, -0.06)
  part(
    runner,
    new TorusGeometry(0.24, 0.09, 8, 14),
    scarf,
    0,
    1.52,
    0,
  ).rotation.x = Math.PI / 2
  const tail = new Group()
  tail.name = 'tail'
  tail.position.set(0.1, 1.52, -0.25)
  part(tail, new BoxGeometry(0.2, 0.06, 1), scarf, 0, 0, -0.5)
  runner.add(tail)
  for (const [name, x, y, length, material] of [
    ['armL', -0.4, 1.42, 0.6, suit],
    ['armR', 0.4, 1.42, 0.6, suit],
    ['legL', -0.17, 0.82, 0.8, suit],
    ['legR', 0.17, 0.82, 0.8, suit],
  ] as const) {
    const limb = new Group()
    limb.name = name
    limb.position.set(x, y, 0)
    part(limb, new BoxGeometry(0.2, length, 0.22), material, 0, -length / 2, 0)
    const leg = name.startsWith('leg')
    part(
      limb,
      new BoxGeometry(0.22, 0.16, leg ? 0.4 : 0.22),
      leg ? scarf : skin,
      0,
      -length,
      leg ? 0.08 : 0,
    )
    runner.add(limb)
  }
  return runner
}

export function buildHelper(helper: Pick<Helper, 'kind' | 'exit'>): Group {
  const group = new Group()
  const bright = new MeshBasicMaterial({ color: ASSIST_COLOR })
  const green = solid(ASSIST_COLOR, 0.35)
  const white = new MeshBasicMaterial({ color: '#ffffff' })
  switch (helper.kind) {
    case 'pads':
      part(group, new CylinderGeometry(2.2, 2.4, 0.25, 24), green, 0, 0.13, 0)
      part(group, new CylinderGeometry(1.5, 1.5, 0.1, 24), white, 0, 0.28, 0)
      for (const y of [0.9, 1.7])
        part(group, new ConeGeometry(0.7, 0.6, 4), bright, 0, y, 0)
      break
    case 'orbs': {
      const ball = new Group()
      ball.name = 'float'
      ball.position.y = ORB_HEIGHT
      part(ball, new SphereGeometry(0.75, 16, 12), bright, 0, 0, 0)
      part(ball, new TorusGeometry(1.25, 0.1, 8, 28), white, 0, 0, 0)
      group.add(ball)
      const mark = part(
        group,
        new RingGeometry(0.9, 1.1, 24),
        bright,
        0,
        0.05,
        0,
      )
      mark.rotation.x = -Math.PI / 2
      break
    }
    case 'strips':
      part(group, new BoxGeometry(4, 0.1, 6), green, 0, 0.05, 0)
      for (const z of [-1.8, 0, 1.8]) {
        const arrow = part(
          group,
          new ConeGeometry(1.2, 1.4, 3),
          white,
          0,
          0.12,
          z,
        )
        arrow.rotation.x = Math.PI / 2
        arrow.scale.z = 0.05
      }
      break
    case 'flakes': {
      const flake = new Group()
      flake.name = 'float'
      flake.position.y = 1.9
      for (let n = 0; n < 3; n++)
        part(
          flake,
          new BoxGeometry(0.22, 2.2, 0.22),
          bright,
          0,
          0,
          0,
        ).rotation.z = (n / 3) * Math.PI
      part(flake, new IcosahedronGeometry(0.4, 0), white, 0, 0, 0)
      group.add(flake)
      break
    }
    case 'doors':
      for (const x of [-1.7, 1.7])
        part(group, new BoxGeometry(0.4, 4, 0.5), green, x, 2, 0)
      part(group, new BoxGeometry(3.8, 0.4, 0.5), green, 0, 4.1, 0)
      part(
        group,
        new BoxGeometry(3, 3.8, 0.08),
        new MeshBasicMaterial({
          color: helper.exit ? ASSIST_COLOR : '#ffffff',
          transparent: true,
          opacity: 0.45,
        }),
        0,
        1.95,
        0,
      )
      break
  }
  return group
}
