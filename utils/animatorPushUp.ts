import { Bone, Quaternion, Vector3, type Object3D } from 'three'

type JointPose = { bone: Bone; rotation: Quaternion; position: Vector3 }
type Limb = [Bone, Bone, Bone]
type Support = {
  limb: Limb
  pin: Vector3
  bend: Vector3
  rotation?: Quaternion
  toe?: Bone
}

const up = new Vector3(0, 1, 0)
const xAxis = new Vector3(1, 0, 0)

function setWorldRotation(bone: Bone, rotation: Quaternion) {
  bone.quaternion.copy(
    bone
      .parent!.getWorldQuaternion(new Quaternion())
      .invert()
      .multiply(rotation),
  )
  bone.updateWorldMatrix(false, true)
}

function aimBone(bone: Bone, child: Bone, goal: Vector3) {
  const start = bone.getWorldPosition(new Vector3())
  const direction = child.getWorldPosition(new Vector3()).sub(start).normalize()
  const intended = goal.clone().sub(start).normalize()
  const rotation = new Quaternion()
    .setFromUnitVectors(direction, intended)
    .multiply(bone.getWorldQuaternion(new Quaternion()))
  setWorldRotation(bone, rotation)
}

function placeLimb([upper, middle, end]: Limb, goal: Vector3, bend: Vector3) {
  const start = upper.getWorldPosition(new Vector3())
  const between = middle.getWorldPosition(new Vector3())
  const finish = end.getWorldPosition(new Vector3())
  const a = start.distanceTo(between)
  const b = between.distanceTo(finish)
  const direction = goal.clone().sub(start)
  const reach = Math.min(
    a + b - 1e-6,
    Math.max(Math.abs(a - b) + 1e-6, direction.length()),
  )
  const along = (a * a - b * b + reach * reach) / (2 * reach)
  direction.normalize()
  const toward = bend
    .clone()
    .addScaledVector(direction, -bend.dot(direction))
    .normalize()
  const middleTarget = start
    .clone()
    .addScaledVector(direction, along)
    .addScaledVector(toward, Math.sqrt(Math.max(0, a * a - along * along)))
  aimBone(upper, middle, middleTarget)
  aimBone(middle, end, goal)
}

function rigBone(model: Object3D, name: string) {
  const node = model.getObjectByName(name)
  return node instanceof Bone && node.parent ? node : null
}

export function createPushUpLesson(model: Object3D) {
  const hipsBone = rigBone(model, 'Hips')
  if (!hipsBone) return null
  const hips = hipsBone
  const supports: Support[] = []
  for (const [side, sign] of [
    ['Left', 1],
    ['Right', -1],
  ] as const) {
    const arm = rigBone(model, side + 'Arm')
    const elbow = rigBone(model, side + 'ForeArm')
    const wrist = rigBone(model, side + 'Hand')
    const thigh = rigBone(model, side + 'UpLeg')
    const knee = rigBone(model, side + 'Leg')
    const foot = rigBone(model, side + 'Foot')
    const toe = rigBone(model, side + 'ToeBase')
    if (
      !arm ||
      !elbow ||
      !wrist ||
      !thigh ||
      !knee ||
      !foot ||
      !toe ||
      elbow.parent !== arm ||
      wrist.parent !== elbow ||
      knee.parent !== thigh ||
      foot.parent !== knee ||
      toe.parent !== foot
    )
      return null

    const armAlong = wrist
      .getWorldPosition(new Vector3())
      .sub(elbow.getWorldPosition(new Vector3()))
      .normalize()
    const handRotation = new Quaternion()
      .setFromUnitVectors(armAlong, new Vector3(0, 0, 1))
      .multiply(wrist.getWorldQuaternion(new Quaternion()))
    supports.push({
      limb: [arm, elbow, wrist],
      pin: new Vector3(sign * 0.245, 0.044, 0.395),
      bend: new Vector3(sign * 0.5, 0, -1),
      rotation: new Quaternion()
        .setFromAxisAngle(new Vector3(0, 0, 1), (-sign * Math.PI) / 2)
        .multiply(handRotation),
    })
    supports.push({
      limb: [thigh, knee, foot],
      pin: new Vector3(sign * 0.16, 0.086, -0.645),
      bend: new Vector3(sign * 0.12, -1, 0),
      rotation: new Quaternion()
        .setFromAxisAngle(xAxis, -Math.PI / 9)
        .multiply(foot.getWorldQuaternion(new Quaternion())),
      toe,
    })
  }
  const hipsWorld = hips.getWorldQuaternion(new Quaternion())
  const saved: JointPose[] = [
    hips,
    ...supports.flatMap(({ limb }) => limb),
  ].map((bone) => ({
    bone,
    rotation: bone.quaternion.clone(),
    position: bone.position.clone(),
  }))

  function reset() {
    for (const { bone, rotation, position } of saved) {
      bone.quaternion.copy(rotation)
      bone.position.copy(position)
    }
    model.updateWorldMatrix(true, true)
  }

  function sample(phase: number) {
    if (!Number.isFinite(phase)) return null
    reset()
    const depth = (1 - Math.cos(phase * 2 * Math.PI)) / 2
    const tilt = 77 + depth * 10
    const delta = new Quaternion().setFromUnitVectors(
      up,
      up.clone().applyAxisAngle(xAxis, (tilt * Math.PI) / 180),
    )
    hips.position.copy(
      hips.parent!.worldToLocal(new Vector3(0, 0.376 - 0.15 * depth, -0.015)),
    )
    setWorldRotation(hips, delta.multiply(hipsWorld))
    for (const { limb, pin, bend, rotation, toe } of supports) {
      const end = limb[2]
      let target = pin
      if (toe && rotation) {
        setWorldRotation(end, rotation)
        target = pin
          .clone()
          .sub(
            toe
              .getWorldPosition(new Vector3())
              .sub(end.getWorldPosition(new Vector3())),
          )
      }
      placeLimb(limb, target, bend)
      if (rotation) setWorldRotation(end, rotation)
    }
    return {
      anchorError: Math.max(
        ...supports.map(({ limb, toe, pin }) =>
          (toe ?? limb[2]).getWorldPosition(new Vector3()).distanceTo(pin),
        ),
      ),
      hipsHeight: hips.getWorldPosition(new Vector3()).y,
    }
  }

  return { sample, reset }
}
