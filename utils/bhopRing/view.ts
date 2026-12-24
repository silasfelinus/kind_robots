import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PerspectiveCamera,
  RepeatWrapping,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  WebGLRenderer,
  type Object3D,
  Mesh,
  type Material,
} from 'three'
import {
  BEAM_LENGTH,
  BLAST_REACH,
  BLAST_SECONDS,
  BOLT_STRIKE,
  ENEMIES,
  type Enemy,
  type EnemyKind,
  type EnemyWorld,
} from './enemies'
import type { Body } from './movement'
import {
  buildBlast,
  buildBubble,
  buildDecoy,
  buildEnemy,
  buildHazard,
  buildHelper,
  buildKey,
  buildRunner,
  buildWall,
  buildWings,
  dispose,
  part,
  solid,
} from './models'
import { GOAL_RADIUS } from './run'
import type { RingTheme } from './themes'
import { pushOut, topOf, type Wall } from './walls'
import { ASSIST_COLOR, isAssistKind, type AssistKind } from './assists'

const CAMERA_BACK = 8
const CAMERA_LOOK = 2.1
/** The camera looks a little down on the runner. */
const CAMERA_TILT = 0.24
const STORM_HEIGHT = 48
/** Help further off than this is too small to be worth drawing. */
const HELP_SIGHT = 380
const RADIANS = Math.PI / 180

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

export type FrameView = {
  body: Body
  yaw: number
  pitch: number
  world: EnemyWorld
  speed: number
  time: number
  calm: boolean
}

const swing = (from: number, to: number, share: number) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share

export class RingView {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(75, 1, 0.3, 3000)
  private readonly movers = new Map<number, Object3D>()
  private ground = new Group()
  private beacon = new Group()
  private readonly runner = buildRunner()
  private readonly bubble = buildBubble()
  private readonly wings = buildWings()
  private readonly decoy = buildDecoy()
  private readonly wave = buildBlast()
  private readonly shadow: Object3D
  private stride = 0
  private lift = 0
  private fov = 75
  private baseFov = 75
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
    this.shadow = part(
      this.scene,
      new CircleGeometry(0.6, 24),
      new MeshBasicMaterial({
        color: '#000000',
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    )
    this.shadow.rotation.x = -Math.PI / 2
    this.bubble.position.y = 1.1
    this.wings.position.set(0, 1.45, -0.35)
    this.runner.add(this.bubble, this.wings)
    this.scene.add(this.decoy, this.wave)
    this.scene.add(sun, this.runner)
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
      new SphereGeometry(2000, 24, 16),
      new MeshBasicMaterial({
        map: gradientTexture(theme),
        side: BackSide,
        fog: false,
      }),
    )
    sky.name = 'sky'
    const tiles = tileTexture(theme)
    tiles.repeat.set(arena / 6, arena / 6)
    part(
      this.ground,
      new CircleGeometry(arena + 25, 128),
      theme.plain
        ? new MeshBasicMaterial({ map: tiles })
        : new MeshStandardMaterial({ map: tiles, roughness: 0.95 }),
    ).rotation.x = -Math.PI / 2
    const line = new MeshBasicMaterial({
      color: theme.line,
      transparent: true,
      opacity: 0.55,
    })
    for (let radius = 50; radius < arena; radius += 50) {
      const ring = part(
        this.ground,
        new RingGeometry(radius - 0.4, radius + 0.4, 128),
        line,
        0,
        0.03,
        0,
      )
      ring.rotation.x = -Math.PI / 2
    }
    const edge = part(
      this.ground,
      new RingGeometry(arena + 3.5, arena + 5, 128),
      new MeshBasicMaterial({ color: theme.goal }),
      0,
      0.05,
      0,
    )
    edge.rotation.x = -Math.PI / 2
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
    const light = part(
      this.beacon,
      new CylinderGeometry(GOAL_RADIUS, GOAL_RADIUS, 160, 40, 1, true),
      new MeshBasicMaterial({
        color: goal,
        transparent: true,
        opacity: plain ? 0.8 : 0.2,
        side: DoubleSide,
        blending: plain ? NormalBlending : AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      0,
      80,
      0,
    )
    light.name = 'light'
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
      new IcosahedronGeometry(4, 0),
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
      mover.getObjectByName('wheel')!.rotation.x = time * 6
    } else if (enemy.kind === 'spinner') {
      mover.scale.z = enemy.track / BEAM_LENGTH
    } else if (enemy.kind === 'hound') {
      mover.position.y = Math.abs(Math.sin(time * 11 + enemy.id)) * 0.35
    } else if (enemy.kind === 'stomper') {
      const lift = Math.max(0, Math.min(1, 1.1 - enemy.timer))
      mover.position.y = lift * 2.6
    } else if (enemy.kind === 'shy') {
      mover.getObjectByName('halo')!.visible = enemy.frozen
      mover.position.y = enemy.y + (enemy.frozen ? 0 : 0.4)
    } else if (enemy.kind === 'mole') {
      const mole = mover.getObjectByName('mole')!
      mole.visible = enemy.dig === 'up'
      const shake = enemy.dig === 'warn' ? Math.sin(time * 60) * 0.18 : 0
      mover.position.x += shake
      mover.getObjectByName('mound')!.scale.y = enemy.dig === 'warn' ? 0.6 : 0.3
    } else if (enemy.kind === 'ram') {
      if (enemy.dig === 'warn') mover.position.x += Math.sin(time * 60) * 0.2
    } else if (enemy.kind === 'boulder') {
      mover.visible = enemy.vx !== 0 || enemy.vz !== 0
      mover.getObjectByName('rock')!.rotation.x = time * 9
    } else if (enemy.kind === 'ray') {
      mover.position.y = enemy.y
    } else if (enemy.kind === 'storm') {
      mover.position.y = STORM_HEIGHT
    } else if (enemy.kind === 'fence') {
      const flicker = enemy.dig === 'warn' && Math.sin(time * 40) > 0.6
      mover.getObjectByName('beam')!.visible = enemy.dig === 'up' || flicker
    } else if (enemy.kind === 'swarm') {
      mover.position.y = enemy.y + Math.sin(time * 9 + enemy.id) * 0.3
    } else if (enemy.kind === 'minelayer') {
      mover.position.y = 0.3 + Math.sin(time * 3) * 0.2
    }
  }

  private keep(id: number, build: () => Object3D) {
    let mover = this.movers.get(id)
    if (!mover) {
      mover = build()
      this.movers.set(id, mover)
      this.scene.add(mover)
    }
    return mover
  }

  /** Poses the runner: legs run on the ground and split in the air. */
  private pose({ body, yaw, speed, time, world }: FrameView) {
    const { runner } = this
    const moving = Math.hypot(body.vx, body.vz) > 1
    const facing = moving ? Math.atan2(body.vx, body.vz) : yaw + Math.PI
    const before = runner.rotation.y
    runner.rotation.y = swing(before, facing, 0.25)
    const turning = Math.sin(facing - before)
    runner.rotation.z += (-turning * 0.6 - runner.rotation.z) * 0.15
    runner.rotation.x = Math.min(0.4, speed * 0.008)
    runner.position.set(body.x, body.y, body.z)
    if (body.grounded) this.stride = Math.sin(time * 14) * (speed > 1 ? 0.8 : 0)
    else this.stride += ((body.vy > 0 ? 0.9 : 0.4) - this.stride) * 0.2
    runner.getObjectByName('legL')!.rotation.x = this.stride
    runner.getObjectByName('legR')!.rotation.x = -this.stride
    this.bubble.visible = world.shields > 0
    this.bubble.scale.setScalar(world.shields > 1 ? 1.2 : 1)
    this.wings.visible = world.glide > 0
    this.wings.rotation.x = Math.sin(time * 6) * 0.15
    this.decoy.visible = world.decoy !== null
    if (world.decoy) {
      this.decoy.position.set(world.decoy.x, 0, world.decoy.z)
      this.decoy.rotation.y = time * 5
      this.decoy.scale.setScalar(2)
    }
    this.wave.visible = world.blast !== null
    if (world.blast) {
      const grown = 1 - world.blast.life / BLAST_SECONDS
      this.wave.position.set(world.blast.x, 0.4, world.blast.z)
      this.wave.scale.setScalar(Math.max(0.1, grown * BLAST_REACH))
    }
    this.shadow.position.set(body.x, 0.09, body.z)
    this.shadow.scale.setScalar(1 + body.y * 0.1)
  }

  /** Follows behind the runner. */
  private follow({ body, yaw, pitch }: FrameView) {
    this.lift += (body.y - this.lift) * (body.y > 3 ? 0.25 : 0.12)
    const tilt = Math.max(-1.2, Math.min(0.3, pitch - CAMERA_TILT))
    const back = Math.cos(tilt) * CAMERA_BACK
    this.camera.position.set(
      body.x + Math.sin(yaw) * back,
      Math.max(0.4, this.lift + CAMERA_LOOK - Math.sin(tilt) * CAMERA_BACK),
      body.z + Math.cos(yaw) * back,
    )
    this.camera.rotation.set(tilt, yaw, 0)
  }

  /** Walls never move the camera. One in the way turns see-through instead. */
  private fadeWall(wall: Wall, mover: Object3D, body: FrameView['body']) {
    const { x, y, z } = this.camera.position
    let blocks = false
    for (let share = 0.1; share <= 1.15 && !blocks; share += 0.07) {
      const point = {
        x: body.x + (x - body.x) * share,
        z: body.z + (z - body.z) * share,
      }
      const height = body.y + 1 + (y - body.y - 1) * share
      blocks = height < topOf(wall) + 0.4 && pushOut(wall, point, 0.5) !== null
    }
    mover.traverse((entry) => {
      if (!(entry instanceof Mesh)) return
      const material = entry.material as Material
      if (material.transparent === blocks) return
      material.transparent = blocks
      material.opacity = blocks ? 0.18 : 1
      material.depthWrite = !blocks
      material.needsUpdate = true
    })
  }

  /** Tall screens see at least 55 degrees across. */
  private upright(fov: number) {
    const across = Math.tan(27.5 * RADIANS) / this.camera.aspect
    return Math.max(fov, (Math.atan(across) * 2) / RADIANS)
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
      if (hazard.kind === 'orb') mover.position.y = hazard.y + 1.3
      if (hazard.kind === 'bolt')
        mover.getObjectByName('strike')!.visible = hazard.life <= BOLT_STRIKE
      if (hazard.kind === 'ring')
        mover.scale.set(hazard.radius, 1, hazard.radius)
    }
    for (const wall of world.walls) {
      alive.add(wall.id)
      const mover = this.keep(wall.id, () => buildWall(wall))
      mover.position.set(wall.x, 0, wall.z)
      mover.rotation.y = wall.angle
      mover.scale.y = Math.max(0.01, topOf(wall))
    }
    for (const helper of world.helpers) {
      alive.add(helper.id)
      const mover = this.keep(helper.id, () => buildHelper(helper))
      mover.position.set(helper.x, 0, helper.z)
      mover.rotation.y = helper.angle
      const ball = mover.getObjectByName('ball')
      if (ball) ball.position.y = helper.y
      mover.scale.setScalar(helper.timer > 0 ? 0.6 : 1)
      mover.visible =
        Math.hypot(helper.x - body.x, helper.z - body.z) < HELP_SIGHT
    }
    for (const key of world.keys) {
      if (key.taken) continue
      alive.add(key.id)
      const mover = this.keep(key.id, buildKey)
      mover.position.set(key.x, 0, key.z)
      mover.getObjectByName('key')!.rotation.y = calm ? 0.6 : time * 1.8
    }
    for (const [id, mover] of this.movers) {
      if (alive.has(id)) continue
      this.scene.remove(mover)
      dispose(mover)
      this.movers.delete(id)
    }

    const open = world.keys.every((key) => key.taken)
    const light = this.beacon.getObjectByName('light')
    if (light) light.visible = open
    const gem = this.beacon.getObjectByName('gem')
    if (gem) {
      gem.visible = open
      gem.rotation.y = calm ? 0 : time
      gem.position.y = 7 + (calm ? 0 : Math.sin(time * 1.5) * 0.6)
    }

    const wide = calm ? 0 : Math.min(18, Math.max(0, frame.speed - 12) * 0.35)
    this.fov += (this.upright(this.baseFov) + wide - this.fov) * 0.08
    if (Math.abs(this.camera.fov - this.fov) > 0.05) {
      this.camera.fov = this.fov
      this.camera.updateProjectionMatrix()
    }
    this.pose(frame)
    this.follow(frame)
    for (const wall of world.walls)
      this.fadeWall(wall, this.movers.get(wall.id)!, body)
    this.ground.getObjectByName('sky')?.position.set(body.x, 0, body.z)
    this.renderer.render(this.scene, this.camera)
  }

  close() {
    for (const mover of this.movers.values()) dispose(mover)
    dispose(this.ground)
    dispose(this.beacon)
    dispose(this.runner)
    dispose(this.shadow)
    dispose(this.decoy)
    dispose(this.wave)
    this.renderer.dispose()
  }
}

export type CardKind = EnemyKind | AssistKind
export type Portraits = Partial<Record<CardKind, string>>

const PORTRAIT_SIZE: Partial<Record<EnemyKind, number>> = {
  hound: 3.2,
  mason: 5.6,
  spinner: 3.4,
  gate: 5,
  mole: 5.4,
  slug: 3.6,
  ram: 4.4,
  boulder: 7,
  ray: 5.5,
  storm: 9,
  fence: 8.5,
  swarm: 3.4,
}

const HELPER_SIZE: Record<AssistKind, number> = {
  pads: 6,
  orbs: 6.5,
  strips: 8,
  flakes: 4,
  doors: 7,
  shields: 5,
  wings: 6.5,
  rings: 8,
  decoys: 5.5,
  bells: 6.5,
}

/** Bright rays behind a card's picture, in the card's own color. */
function burst(color: string) {
  const [width, height] = [480, 720]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const paint = canvas.getContext('2d')!
  const shade = (dark: number) =>
    `#${new Color(color).lerp(new Color('#0d0820'), dark).getHexString()}`
  const [x, y] = [width / 2, height * 0.46]
  const glow = paint.createRadialGradient(x, y, 20, x, y, height * 0.6)
  glow.addColorStop(0, shade(0.1))
  glow.addColorStop(0.45, shade(0.5))
  glow.addColorStop(1, shade(0.92))
  paint.fillStyle = glow
  paint.fillRect(0, 0, width, height)
  paint.fillStyle = 'rgba(255, 255, 255, 0.07)'
  for (let n = 0; n < 14; n++) {
    const angle = (n / 14) * Math.PI * 2 + 0.1
    paint.beginPath()
    paint.moveTo(x, y)
    paint.lineTo(x + Math.cos(angle) * 900, y + Math.sin(angle) * 900)
    paint.lineTo(
      x + Math.cos(angle + 0.2) * 900,
      y + Math.sin(angle + 0.2) * 900,
    )
    paint.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Pictures of the real models, for the draft cards and the bestiary. */
export function paintPortraits(
  kinds: readonly CardKind[],
  width = 480,
  height = 720,
): Portraits {
  const pictures: Portraits = {}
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
      const helps = isAssistKind(kind)
      const color = helps ? ASSIST_COLOR : ENEMIES[kind].color
      const backdrop = burst(color)
      scene.background = backdrop
      scene.add(new HemisphereLight('#ffffff', '#553366', 2))
      const lamp = new DirectionalLight('#ffffff', 2.4)
      lamp.position.set(4, 8, 6)
      scene.add(lamp)
      const model = helps ? buildHelper({ kind }) : buildEnemy(kind)
      if (kind === 'spinner') {
        model.scale.set(0.8, 0.8, 0.07)
        model.rotation.y = 0.9
        model.position.y = 1.2
      } else if (kind === 'gate') {
        for (const [x, turn] of [
          [-2.6, 0.35],
          [2.6, -0.35],
        ] as const) {
          const piece = buildWall({
            id: 0,
            owner: 0,
            x,
            z: 0,
            angle: turn,
            half: 1.7,
            thick: 0.5,
            height: 3.6,
            rise: 1,
            life: Infinity,
          })
          piece.position.x = x
          piece.rotation.y = turn
          piece.scale.y = 3.6
          model.add(piece)
        }
      } else if (kind === 'fence') {
        model.scale.z = 0.2
        model.rotation.y = 1.2
      } else if (kind === 'ray' || kind === 'storm') {
        model.position.y = kind === 'ray' ? 2.4 : 5
        model.rotation.y = 0.5
        if (kind === 'ray') model.rotation.x = 0.5
      } else if (kind === 'swarm') {
        for (const [x, y] of [
          [-1.3, 0.8],
          [1.2, 0.5],
          [0.2, 1.6],
        ] as const) {
          const friend = buildEnemy(kind)
          friend.position.set(x, y, -0.6)
          model.add(friend)
        }
        model.rotation.y = 0.45
      } else if (helps) model.rotation.y = 0.5
      else model.rotation.y = kind === 'sweeper' ? 0.9 : 0.45
      scene.add(model)
      const size = helps
        ? HELPER_SIZE[kind]
        : (PORTRAIT_SIZE[kind] ?? ENEMIES[kind].height)
      camera.position.set(0, size * 0.85, size * 2.5 + 1.6)
      camera.lookAt(0, size * 0.45, 0)
      renderer.render(scene, camera)
      pictures[kind] = canvas.toDataURL('image/webp', 0.86)
      dispose(model)
      backdrop.dispose()
    }
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return pictures
}
