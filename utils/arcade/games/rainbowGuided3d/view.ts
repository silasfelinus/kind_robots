import * as THREE from 'three'
import { guided3dBossTelegraph } from './sim'
import { guided3dPoint } from './path'
import type { Guided3dState } from './types'

const ART = {
  sky: '/rainbow-princess-art/stages/s01-sky.webp',
  far: '/rainbow-princess-art/stages/s01-far.webp',
  mid: '/rainbow-princess-art/stages/s01-mid.webp',
  ship: '/rainbow-princess-art/ships/petal-wing.webp',
  picket: '/rainbow-princess-art/enemies/picket.webp',
  station: '/rainbow-princess-art/enemies/guardian-pearl-warden.webp',
  boss1: '/rainbow-princess-art/bosses/b01-phase1.webp',
  boss2: '/rainbow-princess-art/bosses/b01-phase2.webp',
  boss3: '/rainbow-princess-art/bosses/b01-phase3.webp',
}

export type Guided3dView = {
  render: (state: Guided3dState) => void
  resize: (width: number, height: number) => void
  dispose: () => void
}

function loadTexture(url: string): THREE.Texture {
  const texture = new THREE.TextureLoader().load(url)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function sprite(
  texture: THREE.Texture,
  width: number,
  height: number,
): THREE.Sprite {
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new THREE.Sprite(material)
  mesh.scale.set(width, height, 1)
  return mesh
}

export function createGuided3dView(canvas: HTMLCanvasElement): Guided3dView {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#1b1230')
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 240)
  const textures = {
    sky: loadTexture(ART.sky),
    far: loadTexture(ART.far),
    mid: loadTexture(ART.mid),
    ship: loadTexture(ART.ship),
    picket: loadTexture(ART.picket),
    station: loadTexture(ART.station),
    boss1: loadTexture(ART.boss1),
    boss2: loadTexture(ART.boss2),
    boss3: loadTexture(ART.boss3),
  }

  const sky = sprite(textures.sky, 90, 50)
  const far = sprite(textures.far, 70, 28)
  const mid = sprite(textures.mid, 54, 18)
  scene.add(sky, far, mid)

  const ship = sprite(textures.ship, 3.2, 1.8)
  scene.add(ship)

  const actors = new Map<string, THREE.Sprite>()
  const shots = new Map<number, THREE.Mesh>()
  const shotGeo = new THREE.SphereGeometry(1, 10, 10)
  const playerMat = new THREE.MeshBasicMaterial({ color: '#ffe08a' })
  const enemyMat = new THREE.MeshBasicMaterial({ color: '#ff7ad9' })

  const railPoints: THREE.Vector3[] = []
  for (let tick = 0; tick <= 1800; tick += 20) {
    const point = guided3dPoint(tick)
    railPoints.push(new THREE.Vector3(point.x, point.y - 0.8, point.z))
  }
  const rail = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(railPoints),
    new THREE.LineBasicMaterial({ color: '#f7b6d8' }),
  )
  scene.add(rail)

  function actorFor(id: string, kind: string): THREE.Sprite {
    const existing = actors.get(id)
    if (existing) return existing
    const texture =
      kind === 'picket'
        ? textures.picket
        : kind === 'station' || kind === 'collar'
          ? textures.station
          : textures.boss1
    const size =
      kind === 'boss'
        ? 14
        : kind === 'station'
          ? 5
          : kind === 'picket'
            ? 2.4
            : 2
    const mesh = sprite(texture, size, size)
    actors.set(id, mesh)
    scene.add(mesh)
    return mesh
  }

  function render(state: Guided3dState) {
    const look = guided3dPoint(state.pathTick + 18)
    camera.position.set(
      state.ship.x,
      state.ship.y + (state.comfort.seated ? 1.1 : 1.8),
      state.ship.z - 6.5,
    )
    camera.up.set(0, 1, 0)
    camera.lookAt(look.x, look.y + 0.6, look.z)
    if (!state.comfort.horizonStabilize) {
      camera.rotation.z = Math.sin(state.tick / 40) * 0.08
    }

    sky.position.set(look.x, look.y + 8, look.z + 40)
    far.position.set(look.x, look.y + 2, look.z + 28)
    mid.position.set(look.x, look.y - 4, look.z + 18)

    ship.position.set(state.ship.x, state.ship.y, state.ship.z)
    ship.material.rotation = -state.heading

    const seen = new Set<string>()
    for (const target of state.targets) {
      if (!target.alive && target.kind !== 'boss') continue
      seen.add(target.id)
      const mesh = actorFor(target.id, target.kind)
      mesh.visible = target.alive || target.kind === 'boss'
      mesh.position.set(target.x, target.y, target.z)
      if (target.kind === 'boss') {
        const phaseMap =
          state.bossPhase === 3
            ? textures.boss3
            : state.bossPhase === 2
              ? textures.boss2
              : textures.boss1
        mesh.material.map = phaseMap
        mesh.material.needsUpdate = true
        const telegraph = guided3dBossTelegraph(state)
        mesh.scale.setScalar(telegraph ? 15.2 : 14)
      }
      if (state.comfort.nonColorCues && target.cue === 'collar') {
        mesh.scale.set(2.4, 2.4, 1)
      }
    }
    for (const [id, mesh] of actors) {
      if (!seen.has(id)) mesh.visible = false
    }

    const liveShots = new Set<number>()
    for (const shot of state.shots) {
      liveShots.add(shot.id)
      let mesh = shots.get(shot.id)
      if (!mesh) {
        mesh = new THREE.Mesh(shotGeo, shot.fromPlayer ? playerMat : enemyMat)
        shots.set(shot.id, mesh)
        scene.add(mesh)
      }
      mesh.position.set(shot.x, shot.y, shot.z)
      mesh.scale.setScalar(shot.radius * (shot.fromPlayer ? 1 : 1.15))
    }
    for (const [id, mesh] of shots) {
      if (!liveShots.has(id)) {
        scene.remove(mesh)
        shots.delete(id)
      }
    }

    if (state.hitFlash > 0 && !state.comfort.reducedFlashes) {
      renderer.setClearColor('#5a2048')
    } else {
      renderer.setClearColor('#1b1230')
    }
    renderer.render(scene, camera)
  }

  function resize(width: number, height: number) {
    const w = Math.max(1, width)
    const h = Math.max(1, height)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }

  function dispose() {
    renderer.dispose()
    shotGeo.dispose()
    playerMat.dispose()
    enemyMat.dispose()
    for (const texture of Object.values(textures)) texture.dispose()
  }

  return { render, resize, dispose }
}
