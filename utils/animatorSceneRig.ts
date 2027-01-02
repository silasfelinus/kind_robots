import { Quaternion, type Object3D } from 'three'
import {
  findHumanoidRest,
  HUMANOID_JOINTS,
  HUMANOID_ROLES,
  type RestRole,
} from './animatorHumanoidCalibration'
import type { PoseJoint, PoseRotation } from './animatorPosePractice'
import type { ScenePose } from './animatorScene'
import { poseAngles, poseQuaternion } from './animatorSceneMotion'

export type RigJoints = Map<PoseJoint, RestRole>

const offset = new Quaternion()
const inverse = new Quaternion()

export function poseJoints(model: Object3D): RigJoints {
  const rest = findHumanoidRest(model)
  return new Map(
    rest
      ? HUMANOID_ROLES.map((role) => [HUMANOID_JOINTS[role], rest[role]])
      : [],
  )
}

export function applyScenePose(joints: RigJoints, pose: ScenePose) {
  for (const [joint, { bone, localRest, modelRest }] of joints) {
    poseQuaternion(pose[joint], offset)
    bone.quaternion
      .copy(localRest)
      .multiply(inverse.copy(modelRest).invert())
      .multiply(offset)
      .multiply(modelRest)
      .normalize()
  }
}

export function readJointAngles({
  bone,
  localRest,
  modelRest,
}: RestRole): PoseRotation {
  return poseAngles(
    offset
      .copy(modelRest)
      .multiply(inverse.copy(localRest).invert())
      .multiply(bone.quaternion)
      .multiply(inverse.copy(modelRest).invert())
      .normalize(),
  )
}
