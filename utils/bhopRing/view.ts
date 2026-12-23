import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PerspectiveCamera,
  RepeatWrapping,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import {
  BEAM_LENGTH,
  ENEMIES,
  type Enemy,
  type EnemyKind,
  type EnemyWorld,
  type Hazard,
} from './enemies'
import { EYE_HEIGHT, type Body } from './movement'
import { GOAL_RADIUS } from './run'
import type { RingTheme } from './themes'

function gradientTexture(theme: RingTheme) {
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 256
  const paint = canvas.getContext('2d')!
  const gradient = paint.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, theme.sky)
  gradient.addColorStop(0.36, theme.sky)
  gradient.addColorStop(0.5, theme.horizon)
  gradient.addColorStop(1, theme.horizon)
  paint.fillStyle = gradient
  paint.fillRect(0, 0, 4, 256)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function tileTexture(theme: RingTheme) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const paint = canvas.getContext('2d')!
  paint.fillStyle = theme.floor
  paint.fillRect(0, 0, 128, 128)
  paint.globalAlpha = theme.plain ? 0.04 : 0.14
  paint.fillStyle = '#000'
  paint.fillRect(0, 0, 64, 64)
  paint.fillRect(64, 64, 64, 64)
  paint.globalAlpha = 0.35
  paint.strokeStyle = theme.line
  paint.lineWidth = 2
  paint.strokeRect(0, 0, 128, 128)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

const solid = (color: string, glow = 0.25) =>
  new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    roughness: 0.55,
    flatShading: true,
  })

function part(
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
function buildEnemy(kind: EnemyKind): Group {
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
  }
  return group
}

function buildHazard(hazard: Hazard): Object3D {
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

function dispose(root: Object3D) {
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

export type FrameView = {
  body: Body
  yaw: number
  pitch: number
  world: EnemyWorld
  speed: number
  time: number
  calm: boolean
}

export class RingView {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(90, 1, 0.1, 700)
  private readonly movers = new Map<number, Object3D>()
  private ground = new Group()
  private beacon = new Group()
  private fov = 90
  private baseFov = 90
  private arena = 0
  private theme: RingTheme

  constructor(canvas: HTMLCanvasElement, theme: RingTheme) {
    this.theme = theme
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.camera.rotation.order = 'YXZ'
    this.scene.add(new HemisphereLight('#ffffff', '#6b4a6e', 1.7))
    const sun = new DirectionalLight('#ffe3c2', 2)
    sun.position.set(40, 60, 20)
    this.scene.add(sun)
  }

  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / Math.max(1, height)
    this.camera.updateProjectionMatrix()
  }

  setFov(fov: number) {
    this.baseFov = fov
  }

  /** Rebuilds the floor for a round and drops the last round's enemies. */
  setRound(arena: number, theme: RingTheme) {
    for (const mover of this.movers.values()) {
      this.scene.remove(mover)
      dispose(mover)
    }
    this.movers.clear()
    if (arena === this.arena && theme === this.theme) return
    this.arena = arena
    this.theme = theme
    this.scene.remove(this.ground, this.beacon)
    dispose(this.ground)
    dispose(this.beacon)
    this.scene.fog = theme.plain
      ? null
      : new Fog(theme.horizon, arena * 0.9, arena * 3.2)
    this.buildGround()
    this.buildBeacon()
    this.scene.add(this.ground, this.beacon)
  }

  private buildGround() {
    const { arena, theme } = this
    this.ground = new Group()
    const sky = part(
      this.ground,
      new SphereGeometry(500, 24, 16),
      new MeshBasicMaterial({
        map: gradientTexture(theme),
        side: BackSide,
        fog: false,
      }),
    )
    sky.name = 'sky'
    const tiles = tileTexture(theme)
    tiles.repeat.set(arena / 4, arena / 4)
    part(
      this.ground,
      new CircleGeometry(arena + 5, 96),
      theme.plain
        ? new MeshBasicMaterial({ map: tiles })
        : new MeshStandardMaterial({ map: tiles, roughness: 0.95 }),
    ).rotation.x = -Math.PI / 2
    const line = new MeshBasicMaterial({
      color: theme.line,
      transparent: true,
      opacity: 0.55,
    })
    for (let radius = 20; radius < arena; radius += 20) {
      const ring = part(
        this.ground,
        new RingGeometry(radius - 0.2, radius + 0.2, 96),
        line,
        0,
        0.03,
        0,
      )
      ring.rotation.x = -Math.PI / 2
    }
    if (theme.plain) return
    part(
      this.ground,
      new CylinderGeometry(arena + 5, arena + 5, 2.4, 96, 1, true),
      new MeshStandardMaterial({
        color: theme.line,
        emissive: theme.line,
        emissiveIntensity: 0.35,
        side: DoubleSide,
      }),
      0,
      1.2,
      0,
    )
    const pillar = new MeshStandardMaterial({ color: theme.sky })
    const cap = new MeshBasicMaterial({ color: theme.goal })
    for (let n = 0; n < 16; n++) {
      const angle = (n / 16) * Math.PI * 2
      const x = Math.sin(angle) * (arena + 9)
      const z = Math.cos(angle) * (arena + 9)
      const height = 10 + (n % 4) * 5
      part(
        this.ground,
        new BoxGeometry(3, height, 3),
        pillar,
        x,
        height / 2,
        z,
      ).rotation.y = angle
      part(this.ground, new IcosahedronGeometry(1.2, 0), cap, x, height + 2, z)
    }
  }

  private buildBeacon() {
    const { goal, plain } = this.theme
    this.beacon = new Group()
    part(
      this.beacon,
      new CylinderGeometry(GOAL_RADIUS, GOAL_RADIUS, 90, 40, 1, true),
      new MeshBasicMaterial({
        color: goal,
        transparent: true,
        opacity: plain ? 0.4 : 0.2,
        side: DoubleSide,
        blending: plain ? NormalBlending : AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      0,
      45,
      0,
    )
    const pad = part(
      this.beacon,
      new RingGeometry(GOAL_RADIUS - 0.7, GOAL_RADIUS, 48),
      new MeshBasicMaterial({ color: goal, side: DoubleSide }),
      0,
      0.06,
      0,
    )
    pad.rotation.x = -Math.PI / 2
    const gem = part(
      this.beacon,
      new IcosahedronGeometry(2, 0),
      solid(goal, 0.7),
      0,
      7,
      0,
    )
    gem.name = 'gem'
  }

  private place(enemy: Enemy, time: number) {
    let mover = this.movers.get(enemy.id)
    if (!mover) {
      mover = buildEnemy(enemy.kind)
      this.movers.set(enemy.id, mover)
      this.scene.add(mover)
    }
    mover.position.set(enemy.x, 0, enemy.z)
    mover.rotation.y = enemy.angle
    if (enemy.kind === 'sweeper') {
      mover.rotation.y = enemy.angle + (enemy.spin * Math.PI) / 2
      mover.getObjectByName('wheel')!.rotation.x = time * 4.4
    } else if (enemy.kind === 'hound') {
      mover.position.y = Math.abs(Math.sin(time * 11 + enemy.id)) * 0.35
    } else if (enemy.kind === 'stomper') {
      const lift = Math.max(0, Math.min(1, 1.1 - enemy.timer))
      mover.getObjectByName('boot')!.position.y = lift * 2.6
    } else if (enemy.kind === 'shy') {
      mover.getObjectByName('hands')!.visible = enemy.frozen
      mover.position.y = enemy.frozen ? 0 : 0.4
    } else if (enemy.kind === 'minelayer') {
      mover.position.y = 0.3 + Math.sin(time * 3) * 0.2
    }
  }

  render(frame: FrameView) {
    const { body, world, time, calm } = frame
    const alive = new Set<number>()
    for (const enemy of world.enemies) {
      alive.add(enemy.id)
      this.place(enemy, time)
    }
    for (const hazard of world.hazards) {
      alive.add(hazard.id)
      let mover = this.movers.get(hazard.id)
      if (!mover) {
        mover = buildHazard(hazard)
        this.movers.set(hazard.id, mover)
        this.scene.add(mover)
      }
      mover.position.x = hazard.x
      mover.position.z = hazard.z
      if (hazard.kind === 'ring')
        mover.scale.set(hazard.radius, 1, hazard.radius)
    }
    for (const [id, mover] of this.movers) {
      if (alive.has(id)) continue
      this.scene.remove(mover)
      dispose(mover)
      this.movers.delete(id)
    }

    const gem = this.beacon.getObjectByName('gem')
    if (gem) {
      gem.rotation.y = calm ? 0 : time
      gem.position.y = 7 + (calm ? 0 : Math.sin(time * 1.5) * 0.6)
    }

    const wide = calm ? 0 : Math.min(18, Math.max(0, frame.speed - 8) * 0.7)
    this.fov += (this.baseFov + wide - this.fov) * 0.08
    if (Math.abs(this.camera.fov - this.fov) > 0.05) {
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }
    this.camera.position.set(body.x, body.y + EYE_HEIGHT, body.z)
    this.camera.rotation.set(frame.pitch, frame.yaw, 0)
    this.ground.getObjectByName('sky')?.position.set(body.x, 0, body.z)
    this.renderer.render(this.scene, this.camera)
  }

  close() {
    for (const mover of this.movers.values()) dispose(mover)
    dispose(this.ground)
    dispose(this.beacon)
    this.renderer.dispose()
  }
}

/** Pictures of the real enemy models, for the draft cards and the bestiary. */
export function paintPortraits(
  kinds: readonly EnemyKind[],
  width = 320,
  height = 420,
): Partial<Record<EnemyKind, string>> {
  const pictures: Partial<Record<EnemyKind, string>> = {}
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  try {
    renderer.setSize(width, height, false)
    const camera = new PerspectiveCamera(38, width / height, 0.1, 100)
    for (const kind of kinds) {
      const scene = new Scene()
      scene.background = new Color(ENEMIES[kind].color).lerp(
        new Color('#1b1030'),
        0.72,
      )
      scene.add(new HemisphereLight('#ffffff', '#553366', 2))
      const lamp = new DirectionalLight('#ffffff', 2.4)
      lamp.position.set(4, 8, 6)
      scene.add(lamp)
      const model = buildEnemy(kind)
      if (kind === 'spinner') {
        model.scale.set(0.8, 0.8, 0.07)
        model.rotation.y = 0.9
        model.position.y = 1.2
      } else model.rotation.y = kind === 'sweeper' ? 0.9 : 0.45
      scene.add(model)
      const size =
        kind === 'hound' ? 2.4 : kind === 'spinner' ? 3.4 : ENEMIES[kind].height
      camera.position.set(0, size * 0.85, size * 2.5 + 1.6)
      camera.lookAt(0, size * 0.45, 0)
      renderer.render(scene, camera)
      pictures[kind] = canvas.toDataURL('image/webp', 0.86)
      dispose(model)
    }
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return pictures
}
