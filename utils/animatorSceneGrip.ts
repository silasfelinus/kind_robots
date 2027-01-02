import {
  type Object3D,
  Box3,
  Euler,
  Group,
  MathUtils,
  Quaternion,
  Raycaster,
  SkinnedMesh,
  Vector3,
  Vector4,
  type Intersection,
} from 'three'
import { clone as cloneRig } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { placeLimb, setWorldRotation, type Limb } from './animatorLimbs'
import type { PoseJoint } from './animatorPosePractice'
import type { AnimatorScene, SceneTimeline } from './animatorScene'
import {
  contactOrder,
  contactWeight,
  limbOf,
  type ContactStep,
  type SceneContact,
  type SceneLimb,
} from './animatorSceneContacts'
import { sampleSceneInstance } from './animatorSceneMotion'
import type { SceneVector } from './animatorSceneRead'
import { applyScenePose, poseJoints, type RigJoints } from './animatorSceneRig'

type Ending = Exclude<SceneLimb, 'Root'>
export type SceneBody = {
  holder: Object3D
  joints: RigJoints
  tips: Map<Ending, Vector3>
}
type Frame = { position: Vector3; rotation: Quaternion; scale: number }

const CHAINS: Record<Ending, [PoseJoint, PoseJoint, PoseJoint]> = {
  LeftHand: ['LeftArm', 'LeftForeArm', 'LeftHand'],
  RightHand: ['RightArm', 'RightForeArm', 'RightHand'],
  LeftFoot: ['LeftUpLeg', 'LeftLeg', 'LeftFoot'],
  RightFoot: ['RightUpLeg', 'RightLeg', 'RightFoot'],
}
const ENDINGS = Object.keys(CHAINS) as Ending[]
const RELAXED: Record<Ending, Vector3> = {
  LeftHand: new Vector3(0.3, -0.5, -1).normalize(),
  RightHand: new Vector3(-0.3, -0.5, -1).normalize(),
  LeftFoot: new Vector3(0, 0, 1),
  RightFoot: new Vector3(0, 0, 1),
}
const RELAXED_SHARE = 0.1
const WRIST_STEPS = 20
const CLOSE = 1e-4
const PALM = 0.02
const DROP = 0.6

const at = (node: Object3D) => node.getWorldPosition(new Vector3())
const turned = (node: Object3D) => node.getWorldQuaternion(new Quaternion())

export function bodyBounds(object: Object3D, precise = false) {
  object.updateWorldMatrix(true, false)
  object.updateMatrixWorld(true)
  object.traverse((node) => {
    if (node instanceof SkinnedMesh) node.computeBoundingBox()
  })
  return new Box3().setFromObject(object, precise)
}

export function groundModel(model: Object3D): number {
  const box = bodyBounds(model, true)
  const center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3())
  model.position.sub(new Vector3(center.x, box.min.y, center.z))
  model.updateMatrixWorld(true)
  return Math.min(0.5, Math.max(0.15, Math.max(size.x, size.z) * 0.5))
}

function eachVertex(
  model: Object3D,
  run: (owner: Object3D, read: () => Vector3) => void,
) {
  model.updateMatrixWorld(true)
  model.traverse((node) => {
    if (!(node instanceof SkinnedMesh)) return
    const { skinIndex, skinWeight, position } = node.geometry.attributes
    if (!skinIndex || !skinWeight || !position) return
    const index = new Vector4()
    const weight = new Vector4()
    for (let i = 0; i < position.count; i++) {
      index.fromBufferAttribute(skinIndex, i)
      weight.fromBufferAttribute(skinWeight, i)
      const most = [0, 1, 2, 3].reduce((a, b) =>
        weight.getComponent(b) > weight.getComponent(a) ? b : a,
      )
      const owner = node.skeleton.bones[index.getComponent(most)]
      if (owner)
        run(owner, () =>
          node
            .getVertexPosition(i, new Vector3())
            .applyMatrix4(node.matrixWorld),
        )
    }
  })
}

/** The palm and sole points of a rig at rest, kept in wrist and ankle space. */
function limbTips(model: Object3D, joints: RigJoints): Map<Ending, Vector3> {
  const tips = new Map<Ending, Vector3>()
  if (!joints.size) return tips
  const ends = new Map<Object3D, { ending: Ending; box: Box3 }>()
  for (const ending of ENDINGS)
    ends.set(joints.get(ending)!.bone, { ending, box: new Box3() })
  const owners = new Map<Object3D, Box3 | null>()
  const boxFor = (owner: Object3D) => {
    if (!owners.has(owner)) {
      let node: Object3D | null = owner
      while (node && !ends.has(node)) node = node.parent
      owners.set(owner, node ? ends.get(node)!.box : null)
    }
    return owners.get(owner)
  }
  eachVertex(model, (owner, read) => boxFor(owner)?.expandByPoint(read()))
  for (const [bone, { ending, box }] of ends) {
    const tip = box.isEmpty() ? at(bone) : box.getCenter(new Vector3())
    if (ending.endsWith('Foot') && !box.isEmpty()) tip.y = box.min.y
    tips.set(ending, bone.worldToLocal(tip))
  }
  return tips
}

/** A separate copy of a resting model, ready to be posed. */
export function sceneBody(
  source: Object3D,
  holder: Object3D = new Group(),
): SceneBody {
  const model = cloneRig(source)
  const joints = poseJoints(model)
  const tips = limbTips(model, joints)
  holder.add(model)
  return { holder, joints, tips }
}

function jointFrame(body: SceneBody, joint: PoseJoint | null): Frame {
  const role = joint && body.joints.get(joint)
  const node = role ? role.bone : body.holder
  const rotation = turned(node)
  if (role) rotation.multiply(role.modelRest.clone().invert())
  return { position: at(node), rotation, scale: body.holder.scale.x }
}

export function contactFrame(
  to: SceneContact['to'],
  bodies: Map<string, SceneBody>,
): Frame | null {
  if (!to)
    return { position: new Vector3(), rotation: new Quaternion(), scale: 1 }
  const body = bodies.get(to.id)
  return body && (!to.joint || body.joints.has(to.joint))
    ? jointFrame(body, to.joint)
    : null
}

export function contactGoal({ position }: SceneContact, frame: Frame) {
  return new Vector3(...position)
    .multiplyScalar(frame.scale)
    .applyQuaternion(frame.rotation)
    .add(frame.position)
}

function contactRotation({ rotation }: SceneContact, frame: Frame) {
  return (
    rotation &&
    frame.rotation
      .clone()
      .multiply(
        new Quaternion().setFromEuler(
          new Euler(
            ...(rotation.map(MathUtils.degToRad) as SceneVector),
            'XYZ',
          ),
        ),
      )
  )
}

export function offsetIn(frame: Frame, goal: Vector3): SceneVector {
  return goal
    .clone()
    .sub(frame.position)
    .applyQuaternion(frame.rotation.clone().invert())
    .divideScalar(frame.scale)
    .toArray()
    .map((value) => Math.round(value * 1e4) / 1e4 || 0) as SceneVector
}

export function anglesIn(frame: Frame, rotation: Quaternion): SceneVector {
  const { x, y, z } = new Euler().setFromQuaternion(
    frame.rotation.clone().invert().multiply(rotation),
    'XYZ',
  )
  return [x, y, z].map(
    (angle) => Math.round(MathUtils.radToDeg(angle) * 10) / 10 || 0,
  ) as SceneVector
}

export function limbPlace(body: SceneBody, limb: SceneLimb) {
  if (limb === 'Root')
    return { point: at(body.holder), rotation: turned(body.holder) }
  const { bone } = body.joints.get(limb)!
  return {
    point: bone.localToWorld(body.tips.get(limb)!.clone()),
    rotation: jointFrame(body, limb).rotation,
  }
}

function swivel(body: SceneBody, limb: Ending, [upper, middle, end]: Limb) {
  const start = at(upper)
  const line = at(end).sub(start)
  const bend = at(middle).sub(start)
  const length = bend.length() + at(middle).distanceTo(at(end))
  line.normalize()
  bend.addScaledVector(line, -bend.dot(line)).divideScalar(length || 1)
  const relaxed = RELAXED[limb]
    .clone()
    .applyQuaternion(jointFrame(body, 'Hips').rotation)
  return bend.addScaledVector(relaxed, RELAXED_SHARE)
}

/** Puts a palm or sole on a point and returns how far short it stays. */
export function reachFor(
  body: SceneBody,
  limb: Ending,
  point: Vector3,
  rotation: Quaternion | null,
): number {
  const chain = CHAINS[limb].map(
    (joint) => body.joints.get(joint)!.bone,
  ) as Limb
  const end = chain[2]
  const tip = body.tips.get(limb)!
  const bend = swivel(body, limb, chain)
  const touch = () => end.localToWorld(tip.clone())
  const lever = () => touch().sub(at(end))
  if (rotation) {
    const wanted = rotation.clone().multiply(body.joints.get(limb)!.modelRest)
    setWorldRotation(end, wanted)
    placeLimb(chain, point.clone().sub(lever()), bend)
    setWorldRotation(end, wanted)
  } else
    for (
      let step = 0;
      step < WRIST_STEPS && touch().distanceTo(point) > CLOSE;
      step++
    )
      placeLimb(chain, point.clone().sub(lever()), bend)
  return touch().distanceTo(point)
}

/** Settles every contact on already posed bodies; returns the gap of each. */
function settleContacts(
  order: ContactStep[],
  bodies: Map<string, SceneBody>,
  timeline: SceneTimeline,
  time: number,
): Map<string, number> {
  const gaps = new Map<string, number>()
  for (const { id, contact } of order) {
    const weight = contactWeight(contact, timeline, time)
    const body = bodies.get(id)
    const frame = contactFrame(contact.to, bodies)
    const { limb } = contact
    if (!weight || !body || !frame || (limb !== 'Root' && !body.joints.size))
      continue
    const now = limbPlace(body, limb)
    const point = now.point.lerp(contactGoal(contact, frame), weight)
    const wanted = contactRotation(contact, frame)
    const rotation = wanted && now.rotation.slerp(wanted, weight)
    if (limb === 'Root') {
      body.holder.position.copy(point)
      if (rotation) body.holder.quaternion.copy(rotation)
      body.holder.updateMatrixWorld(true)
    } else {
      const gap = reachFor(body, limb, point, rotation)
      if (weight === 1) gaps.set(`${id} ${limb}`, gap)
    }
  }
  return gaps
}

function jointHit(hit: Intersection, body: SceneBody): PoseJoint | null {
  let node: Object3D | null = hit.object
  if (node instanceof SkinnedMesh && hit.face) {
    const { skinIndex, skinWeight } = node.geometry.attributes
    const index = new Vector4().fromBufferAttribute(skinIndex!, hit.face.a)
    const weight = new Vector4().fromBufferAttribute(skinWeight!, hit.face.a)
    const most = [0, 1, 2, 3].reduce((a, b) =>
      weight.getComponent(b) > weight.getComponent(a) ? b : a,
    )
    node = node.skeleton.bones[index.getComponent(most)] ?? null
  }
  for (; node && node !== body.holder; node = node.parent)
    for (const [joint, { bone }] of body.joints) if (bone === node) return joint
  return null
}

/** Puts every body where the scene has it at a frame, holds included. */
export function poseScene(
  scene: AnimatorScene,
  bodies: Map<string, SceneBody>,
  time: number,
): Map<string, number> {
  for (const instance of scene.instances) {
    const body = bodies.get(instance.id)
    if (!body) continue
    const { transform, pose } = sampleSceneInstance(
      instance,
      scene.timeline,
      time,
    )
    body.holder.position.set(...transform.position)
    body.holder.scale.set(...transform.scale)
    body.holder.rotation.set(
      ...(transform.rotation.map(MathUtils.degToRad) as SceneVector),
    )
    applyScenePose(body.joints, pose)
    body.holder.updateMatrixWorld(true)
  }
  const order = contactOrder(scene.instances) ?? []
  return settleContacts(order, bodies, scene.timeline, time)
}

function shown(node: Object3D | null): boolean {
  return !node || (node.visible && shown(node.parent))
}

/** Where a limb coming from its present place first meets the target. */
export function touchPoint(
  limb: SceneLimb,
  from: Vector3,
  target: SceneBody,
  joint: PoseJoint | null,
): Vector3 {
  target.holder.updateMatrixWorld(true)
  target.holder.traverse((node) => {
    if (node instanceof SkinnedMesh) node.computeBoundingSphere()
  })
  const ending = ENDINGS.find((item) => item === joint)
  const center = ending
    ? limbPlace(target, ending).point
    : joint
      ? at(target.joints.get(joint)!.bone)
      : new Box3().setFromObject(target.holder).getCenter(new Vector3())
  const above = limb === 'Root' || limb.endsWith('Foot')
  const start = above
    ? center.clone().add(new Vector3(0, joint ? DROP : 10, 0))
    : from
  const line = center.clone().sub(start)
  const ray = new Raycaster(start, line.clone().normalize(), 0, line.length())
  const hits = ray
    .intersectObject(target.holder, true)
    .filter(({ object }) => shown(object))
    .map(({ point, ...hit }) => ({
      point,
      joint: jointHit({ point, ...hit }, target),
    }))
  const hit =
    hits.find((item) => !joint || item.joint === joint) ??
    hits.findLast((item) => !item.joint || limbOf(item.joint) !== limb)
  const point = hit?.point ?? center
  return above
    ? point
    : point.addScaledVector(ray.ray.direction, -PALM * target.holder.scale.x)
}
