import { Bone, Quaternion, Vector3, type Object3D } from 'three'

export type Limb = [Bone, Bone, Bone]

export function setWorldRotation(bone: Bone, rotation: Quaternion) {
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

export function placeLimb(
  [upper, middle, end]: Limb,
  goal: Vector3,
  bend: Vector3,
) {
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

export function rigBone(model: Object3D, name: string) {
  const node = model.getObjectByName(name)
  return node instanceof Bone && node.parent ? node : null
}
