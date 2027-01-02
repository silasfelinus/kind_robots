import { Bone, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three'
import type { PoseJoint } from './animatorPosePractice'

export const HUMANOID_ROLES = [
  'pelvis',
  'chest',
  'neck',
  'head',
  'leftUpperArm',
  'leftElbow',
  'leftWrist',
  'rightUpperArm',
  'rightElbow',
  'rightWrist',
  'leftThigh',
  'leftKnee',
  'leftAnkle',
  'rightThigh',
  'rightKnee',
  'rightAnkle',
] as const

type Role = (typeof HUMANOID_ROLES)[number]
export type HumanoidProfile = 'serendipity-v1' | 'mixamo-humanoid-v1'
export type RestRole = {
  bone: Bone
  localRest: Quaternion
  modelRest: Quaternion
}
export type HumanoidRest = Readonly<Record<Role, RestRole>>

export const HUMANOID_JOINTS: Record<Role, PoseJoint> = {
  pelvis: 'Hips',
  chest: 'Spine',
  neck: 'neck',
  head: 'Head',
  leftUpperArm: 'LeftArm',
  leftElbow: 'LeftForeArm',
  leftWrist: 'LeftHand',
  rightUpperArm: 'RightArm',
  rightElbow: 'RightForeArm',
  rightWrist: 'RightHand',
  leftThigh: 'LeftUpLeg',
  leftKnee: 'LeftLeg',
  leftAnkle: 'LeftFoot',
  rightThigh: 'RightUpLeg',
  rightKnee: 'RightLeg',
  rightAnkle: 'RightFoot',
}

const names: Record<HumanoidProfile, Record<Role, string>> = {
  'serendipity-v1': HUMANOID_JOINTS,
  'mixamo-humanoid-v1': { ...HUMANOID_JOINTS, chest: 'Spine2', neck: 'Neck' },
}

const chains: Role[][] = [
  ['pelvis', 'chest', 'neck', 'head'],
  ['chest', 'leftUpperArm', 'leftElbow', 'leftWrist'],
  ['chest', 'rightUpperArm', 'rightElbow', 'rightWrist'],
  ['pelvis', 'leftThigh', 'leftKnee', 'leftAnkle'],
  ['pelvis', 'rightThigh', 'rightKnee', 'rightAnkle'],
]

function rigName(name: string, profile: HumanoidProfile) {
  if (profile === 'serendipity-v1') return name
  return /^mixamorig(?:[0-9]+)?[:_.-]?(.+)$/.exec(name)?.[1] ?? null
}

function descendsFrom(bone: Bone, ancestor: Bone) {
  let current = bone.parent
  while (current) {
    if (current === ancestor) return true
    current = current.parent
  }
  return false
}

export function captureHumanoidRest(
  root: Object3D,
  profile: HumanoidProfile,
): HumanoidRest | null {
  const bound = new Set<Bone>()
  root.updateWorldMatrix(true, true)
  root.traverse((node) => {
    if (
      !(node instanceof SkinnedMesh) ||
      !node.skeleton ||
      !node.geometry.hasAttribute('skinIndex') ||
      !node.geometry.hasAttribute('skinWeight')
    )
      return
    for (const bone of node.skeleton.bones)
      if (bone instanceof Bone) bound.add(bone)
  })

  const rest = {} as Record<Role, RestRole>
  const inverseRoot = root.getWorldQuaternion(new Quaternion()).invert()
  for (const role of HUMANOID_ROLES) {
    const matches = [...bound].filter(
      (bone) => rigName(bone.name, profile) === names[profile][role],
    )
    if (matches.length !== 1) return null
    const bone = matches[0]!
    rest[role] = {
      bone,
      localRest: bone.quaternion.clone().normalize(),
      modelRest: inverseRoot
        .clone()
        .multiply(bone.getWorldQuaternion(new Quaternion()))
        .normalize(),
    }
  }

  for (const chain of chains)
    for (let i = 1; i < chain.length; i++)
      if (!descendsFrom(rest[chain[i]!].bone, rest[chain[i - 1]!].bone))
        return null

  return rest
}

function standsUpright(root: Object3D, rest: HumanoidRest) {
  const points = (from: Role, to: Role, axis: 'x' | 'y') => {
    const line = root
      .worldToLocal(rest[to].bone.getWorldPosition(new Vector3()))
      .sub(root.worldToLocal(rest[from].bone.getWorldPosition(new Vector3())))
      .normalize()
    return line[axis] > 0.8
  }
  return (
    points('pelvis', 'chest', 'y') &&
    points('chest', 'head', 'y') &&
    points('leftAnkle', 'leftThigh', 'y') &&
    points('rightAnkle', 'rightThigh', 'y') &&
    points('rightUpperArm', 'leftUpperArm', 'x') &&
    points('rightThigh', 'leftThigh', 'x')
  )
}

export function findHumanoidRest(root: Object3D): HumanoidRest | null {
  for (const profile of Object.keys(names) as HumanoidProfile[]) {
    const rest = captureHumanoidRest(root, profile)
    if (rest && standsUpright(root, rest)) return rest
  }
  return null
}

export function calibratedLocalRotation(
  from: RestRole,
  to: RestRole,
  fromAnimatedLocal: Quaternion,
): Quaternion {
  const fromOffset = from.localRest.clone().invert().multiply(fromAnimatedLocal)
  const modelOffset = from.modelRest
    .clone()
    .multiply(fromOffset)
    .multiply(from.modelRest.clone().invert())
  const toOffset = to.modelRest
    .clone()
    .invert()
    .multiply(modelOffset)
    .multiply(to.modelRest)
  return to.localRest.clone().multiply(toOffset).normalize()
}
