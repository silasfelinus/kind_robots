import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {
  POSE_JOINTS,
  type PoseJoint,
  type PoseRotation,
} from './animatorPosePractice'
import type {
  AnimatorScene,
  SceneAssetId,
  SceneTransform,
} from './animatorScene'
import {
  contactWeight,
  limbOf,
  SCENE_LIMBS,
  type HoldRequest,
  type SceneContact,
  type SceneLimb,
} from './animatorSceneContacts'
import {
  anglesIn,
  contactFrame,
  contactGoal,
  limbPlace,
  limbTips,
  offsetIn,
  reachFor,
  poseScene,
  touchPoint,
  type SceneBody,
} from './animatorSceneGrip'
import { sampleSceneInstance } from './animatorSceneMotion'
import { poseJoints, readJointAngles } from './animatorSceneRig'

export type SceneTool = 'move' | 'turn' | 'pose' | 'hold'
export type SceneView = {
  scene: AnimatorScene
  frame: number
  joint: PoseJoint | null
  limb: SceneLimb
  tool: SceneTool
  playing: boolean
}

type Actor = SceneBody & {
  assetId: SceneAssetId
  holder: THREE.Group
  model: THREE.Object3D | null
  radius: number
}
type Options = {
  camera: THREE.PerspectiveCamera
  element: HTMLElement
  orbit: OrbitControls
  load: (id: SceneAssetId) => Promise<THREE.Object3D>
  dispose: (object: THREE.Object3D) => void
  onPick: (id: string | null, joint: PoseJoint | null) => void
  onMove: (id: string, transform: SceneTransform) => void
  onTurn: (id: string, joint: PoseJoint, angles: PoseRotation) => void
  onContact: (id: string, contact: SceneContact) => void
  onReach: (short: string[]) => void
  onStatus: (loading: number, failed: SceneAssetId[], rigged: string[]) => void
}

const TAP_PIXELS = 6
const SHORT = 0.01
const HANDLE_SIZE = 0.011
const HANDLE = 0x8ecae6
const HANDLE_ACTIVE = 0xffb703

const point = new THREE.Vector3()

function bounds(object: THREE.Object3D, precise = false) {
  object.updateWorldMatrix(true, false)
  object.updateMatrixWorld(true)
  object.traverse((node) => {
    if (node instanceof THREE.SkinnedMesh) node.computeBoundingBox()
  })
  return new THREE.Box3().setFromObject(object, precise)
}

export function groundModel(model: THREE.Object3D): number {
  const box = bounds(model, true)
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z))
  model.updateMatrixWorld(true)
  return Math.min(0.5, Math.max(0.15, Math.max(size.x, size.z) * 0.5))
}

function degrees(value: number, previous: number) {
  const angle = THREE.MathUtils.radToDeg(value)
  const turns = [-360, 0, 360].map((turn) => angle + turn)
  const nearest = turns
    .filter((turn) => Math.abs(turn) <= 360)
    .reduce((a, b) => (Math.abs(b - previous) < Math.abs(a - previous) ? b : a))
  return Math.round(nearest * 10) / 10
}

const tidy = (value: number) => Math.round(value * 1000) / 1000

export function createSceneStage(options: Options) {
  const { camera, element, orbit } = options
  const root = new THREE.Group()
  const actors = new Map<string, Actor>()
  const templates = new Map<SceneAssetId, Promise<THREE.Object3D>>()
  const failed = new Set<SceneAssetId>()
  const raycaster = new THREE.Raycaster()
  const floor = new THREE.GridHelper(12, 12, 0xa293c6, 0x5d5274)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: HANDLE_ACTIVE,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  )
  const handleGeometry = new THREE.SphereGeometry(1, 12, 8)
  const handleMaterials = [HANDLE, HANDLE_ACTIVE].map(
    (color) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      }),
  )
  const handles = new Map<PoseJoint, THREE.Mesh>()
  for (const joint of Object.keys(POSE_JOINTS) as PoseJoint[]) {
    const handle = new THREE.Mesh(handleGeometry, handleMaterials[0])
    handle.name = joint
    handle.renderOrder = 10
    handle.visible = false
    handles.set(joint, handle)
  }
  const gizmo = new TransformControls(camera, element)
  const helper = gizmo.getHelper()
  const goal = new THREE.Object3D()
  root.add(floor, ring, goal, ...handles.values(), helper)
  root.visible = false
  ring.visible = false
  gizmo.setSize(0.8)

  let view: SceneView | null = null
  let active = false
  let closed = false
  let loading = 0
  let short = ''
  let press: { x: number; y: number; id: number } | null = null

  const selected = () => {
    const id = view?.scene.selectedId
    const actor = id ? actors.get(id) : null
    return id && actor?.model ? { id, actor } : null
  }

  function report() {
    if (closed) return
    const rigged = [...actors].filter(([, actor]) => actor.joints.size)
    options.onStatus(
      loading,
      [...failed],
      rigged.map(([id]) => id),
    )
  }

  function template(id: SceneAssetId) {
    let pending = templates.get(id)
    if (!pending) {
      pending = options.load(id).then((model) => {
        const grounded = new THREE.Group()
        grounded.add(model)
        grounded.userData.radius = groundModel(model)
        model.traverse((node) => (node.frustumCulled = false))
        return grounded
      })
      templates.set(id, pending)
      failed.delete(id)
      loading++
      report()
      pending
        .catch(() => {
          if (templates.get(id) === pending) templates.delete(id)
          failed.add(id)
        })
        .finally(() => {
          loading--
          releaseUnused()
          report()
        })
    }
    return pending
  }

  function releaseUnused() {
    const used = new Set([...actors.values()].map((actor) => actor.assetId))
    for (const [id, pending] of templates) {
      if (used.has(id) && !closed) continue
      templates.delete(id)
      pending.then(options.dispose, () => undefined)
    }
    for (const id of failed) if (!used.has(id)) failed.delete(id)
  }

  function addActor(id: string, assetId: SceneAssetId) {
    const actor: Actor = {
      assetId,
      holder: new THREE.Group(),
      model: null,
      joints: new Map(),
      tips: new Map(),
      radius: 0.3,
    }
    actor.holder.userData.sceneId = id
    actors.set(id, actor)
    root.add(actor.holder)
    void fillActor(id, actor)
  }

  async function fillActor(id: string, actor: Actor) {
    let source: THREE.Object3D
    try {
      source = await template(actor.assetId)
    } catch {
      return
    }
    if (closed || actors.get(id) !== actor || actor.model) return
    const model = cloneRig(source)
    actor.model = model
    actor.radius = source.userData.radius
    actor.joints = poseJoints(model)
    actor.holder.add(model)
    actor.tips = limbTips(model, actor.joints)
    report()
    apply()
    frameAll()
  }

  function removeActor(id: string) {
    const actor = actors.get(id)
    if (!actor) return
    actors.delete(id)
    root.remove(actor.holder)
    const skeletons = new Set<THREE.Skeleton>()
    actor.holder.traverse((node) => {
      if (node instanceof THREE.SkinnedMesh) skeletons.add(node.skeleton)
    })
    for (const skeleton of skeletons) skeleton.dispose()
  }

  function apply() {
    if (!view) return
    const gaps = poseScene(view.scene, actors, view.frame)
    const missed = [...gaps]
      .filter(([, gap]) => gap > SHORT)
      .map(([key]) => key)
    if (missed.join() !== short) {
      short = missed.join()
      options.onReach(missed)
    }
    attach()
  }

  function bodies() {
    return new Map([...actors].filter(([, actor]) => actor.model))
  }

  function held(id: string, limb: SceneLimb) {
    const contact = view?.scene.instances
      .find((item) => item.id === id)
      ?.contacts.find((item) => item.limb === limb)
    return contact && contactWeight(contact, view!.scene.timeline, view!.frame)
      ? contact
      : null
  }

  function grabbed(id: string, actor: Actor): THREE.Object3D | null {
    const { tool, joint, limb } = view!
    if (tool === 'hold') {
      const contact = held(id, limb)
      const frame = contact && contactFrame(contact.to, bodies())
      if (!contact || !frame) return null
      goal.position.copy(contactGoal(contact, frame))
      return goal
    }
    if (tool !== 'pose') return held(id, 'Root') ? null : actor.holder
    const bone = joint && actor.joints.get(joint)?.bone
    const end = joint && limbOf(joint)
    return bone && !(end && held(id, end)) ? bone : null
  }

  function attach() {
    const current = selected()
    const editing = Boolean(active && current && view && !view.playing)
    const posing = editing && view?.tool === 'pose'
    const holding = editing && view?.tool === 'hold'
    const lit = holding ? view!.limb : view?.joint
    const target = editing ? grabbed(current!.id, current!.actor) : null
    ring.visible = Boolean(active && current)
    for (const [joint, handle] of handles) {
      handle.visible = Boolean(
        (posing || (holding && joint in SCENE_LIMBS)) &&
        current!.actor.joints.has(joint),
      )
      handle.material = handleMaterials[joint === lit ? 1 : 0]!
    }
    if (gizmo.dragging && gizmo.object === target) return
    if (!target) {
      if (gizmo.object) gizmo.detach()
      return
    }
    const moves = view!.tool === 'move' || view!.tool === 'hold'
    gizmo.setMode(moves ? 'translate' : 'rotate')
    gizmo.setSpace(moves ? 'world' : 'local')
    if (gizmo.object !== target) gizmo.attach(target)
  }

  function readGizmo() {
    const current = selected()
    if (!current || !view || !gizmo.dragging) return
    const { id, actor } = current
    if (view.tool === 'pose') {
      const role = view.joint && actor.joints.get(view.joint)
      if (role && gizmo.object === role.bone)
        options.onTurn(id, view.joint!, readJointAngles(role))
      return
    }
    if (view.tool === 'hold') {
      const contact = held(id, view.limb)
      const frame = contact && contactFrame(contact.to, bodies())
      if (contact && frame && gizmo.object === goal)
        options.onContact(id, {
          ...contact,
          position: offsetIn(frame, goal.position),
        })
      return
    }
    const instance = view.scene.instances.find((item) => item.id === id)
    if (!instance) return
    const { transform } = sampleSceneInstance(
      instance,
      view.scene.timeline,
      view.frame,
    )
    const { position, rotation } = actor.holder
    options.onMove(
      id,
      view.tool === 'move'
        ? {
            ...transform,
            position: [tidy(position.x), tidy(position.y), tidy(position.z)],
          }
        : {
            ...transform,
            rotation: [
              degrees(rotation.x, transform.rotation[0]),
              degrees(rotation.y, transform.rotation[1]),
              degrees(rotation.z, transform.rotation[2]),
            ],
          },
    )
  }

  function pick(x: number, y: number) {
    const area = element.getBoundingClientRect()
    raycaster.setFromCamera(
      new THREE.Vector2(
        ((x - area.left) / area.width) * 2 - 1,
        1 - ((y - area.top) / area.height) * 2,
      ),
      camera,
    )
    const current = selected()
    const shown = [...handles.values()].filter((handle) => handle.visible)
    const handle = raycaster.intersectObjects(shown, false)[0]
    if (handle && current)
      return options.onPick(current.id, handle.object.name as PoseJoint)
    for (const { holder } of actors.values())
      holder.traverse((node) => {
        if (node instanceof THREE.SkinnedMesh) node.computeBoundingSphere()
      })
    const hit = raycaster.intersectObjects(
      [...actors.values()].map((actor) => actor.holder),
      true,
    )[0]
    let node: THREE.Object3D | null = hit?.object ?? null
    while (node && !node.userData.sceneId) node = node.parent
    options.onPick(node?.userData.sceneId ?? null, null)
  }

  function pressed(event: PointerEvent) {
    press =
      active && event.isPrimary && !gizmo.axis
        ? { x: event.clientX, y: event.clientY, id: event.pointerId }
        : null
  }

  function released(event: PointerEvent) {
    const start = press
    press = null
    if (
      start?.id === event.pointerId &&
      !gizmo.dragging &&
      !view?.playing &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) < TAP_PIXELS
    )
      pick(event.clientX, event.clientY)
  }

  element.addEventListener('pointerdown', pressed)
  element.addEventListener('pointerup', released)
  gizmo.addEventListener('dragging-changed', ({ value }) => {
    orbit.enabled = !value
  })
  gizmo.addEventListener('objectChange', readGizmo)

  function frameAll() {
    if (!active) return
    const box = new THREE.Box3()
    for (const { holder, model } of actors.values())
      if (model) box.union(bounds(holder))
    if (box.isEmpty())
      box.set(new THREE.Vector3(-1, 0, -1), point.set(1, 1.8, 1))
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const wide = size.x + size.z * 0.3
    const distance =
      (Math.max(size.y, wide / camera.aspect) * 0.68) / slope + size.z / 2
    const direction = new THREE.Vector3(0.25, 0.22, 1).normalize()
    orbit.target.copy(center)
    camera.position.copy(center).addScaledVector(direction, distance)
    orbit.update()
  }

  function groundSelected() {
    const current = selected()
    const instance = view?.scene.instances.find(
      (item) => item.id === current?.id,
    )
    if (!current || !instance || !view || held(current.id, 'Root')) return
    const { transform } = sampleSceneInstance(
      instance,
      view.scene.timeline,
      view.frame,
    )
    const [x, y, z] = transform.position
    const lowest = bounds(current.actor.holder, true).min.y
    options.onMove(current.id, {
      ...transform,
      position: [x, tidy(y - lowest), z],
    })
  }

  function placeHold({ to, touch, steady }: HoldRequest) {
    const current = selected()
    if (!current || !view) return
    const { id, actor } = current
    const { limb, scene } = view
    const all = bodies()
    const frame = contactFrame(to, all)
    const target = to && all.get(to.id)
    if (!frame || (limb !== 'Root' && !actor.tips.has(limb))) return
    let { point, rotation } = limbPlace(actor, limb)
    if (touch && target) {
      point = touchPoint(limb, point, target, to.joint)
      if (limb !== 'Root') {
        reachFor(actor, limb, point, null)
        rotation = limbPlace(actor, limb).rotation
      }
    }
    const before = scene.instances
      .find((item) => item.id === id)
      ?.contacts.find((item) => item.limb === limb)
    const keeps =
      steady ??
      (before ? before.rotation !== null : !to || !limb.endsWith('Hand'))
    options.onContact(id, {
      limb,
      to,
      position: offsetIn(frame, point),
      rotation: keeps || limb === 'Root' ? anglesIn(frame, rotation) : null,
      start: before?.start ?? 0,
      end: before?.end ?? scene.timeline.frames - 1,
    })
    apply()
  }

  return {
    root,
    frameAll,
    groundSelected,
    placeHold,
    show(next: SceneView) {
      view = next
      const ids = new Set(next.scene.instances.map((item) => item.id))
      for (const id of actors.keys()) if (!ids.has(id)) removeActor(id)
      for (const { id, assetId } of next.scene.instances) {
        const actor = actors.get(id)
        if (actor && actor.assetId !== assetId) removeActor(id)
        if (!actors.has(id)) addActor(id, assetId)
      }
      releaseUnused()
      report()
      apply()
    },
    setActive(next: boolean) {
      active = next
      root.visible = next
      gizmo.enabled = next
      attach()
      if (next) frameAll()
      else orbit.enabled = true
    },
    retry() {
      for (const [id, actor] of actors)
        if (!actor.model && failed.has(actor.assetId)) void fillActor(id, actor)
    },
    update() {
      const current = active ? selected() : null
      if (!current) return
      const { holder, joints, radius } = current.actor
      ring.position.set(holder.position.x, 0.012, holder.position.z)
      ring.scale.setScalar(
        radius * Math.max(Math.abs(holder.scale.x), Math.abs(holder.scale.z)) +
          0.06,
      )
      for (const [joint, handle] of handles) {
        const bone = handle.visible && joints.get(joint)?.bone
        if (!bone) continue
        bone.getWorldPosition(handle.position)
        handle.scale.setScalar(
          camera.position.distanceTo(handle.position) * HANDLE_SIZE,
        )
      }
    },
    dispose() {
      closed = true
      element.removeEventListener('pointerdown', pressed)
      element.removeEventListener('pointerup', released)
      gizmo.detach()
      gizmo.dispose()
      for (const id of [...actors.keys()]) removeActor(id)
      releaseUnused()
      floor.dispose()
      ring.geometry.dispose()
      ring.material.dispose()
      handleGeometry.dispose()
      for (const material of handleMaterials) material.dispose()
      root.removeFromParent()
    },
  }
}
