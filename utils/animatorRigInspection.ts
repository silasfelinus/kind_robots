import { Bone, SkinnedMesh, type AnimationClip, type Object3D } from 'three'
import { findHumanoidRest } from './animatorHumanoidCalibration'

export type RigInspection = {
  skinnedPrimitives: number
  boundJoints: number
  nativeClips: number
  humanoid: boolean
}

export function inspectAnimationRig(
  root: Object3D,
  clips: AnimationClip[],
): RigInspection {
  let skinnedPrimitives = 0
  const joints = new Set<Bone>()
  root.traverse((node) => {
    if (
      !(node instanceof SkinnedMesh) ||
      !node.geometry.hasAttribute('skinIndex') ||
      !node.geometry.hasAttribute('skinWeight') ||
      !node.skeleton?.bones.length
    )
      return
    skinnedPrimitives++
    for (const bone of node.skeleton.bones)
      if (bone instanceof Bone) joints.add(bone)
  })
  return {
    skinnedPrimitives,
    boundJoints: joints.size,
    nativeClips: clips.filter(
      (clip) =>
        Number.isFinite(clip.duration) &&
        clip.duration > 0 &&
        clip.tracks.length > 0,
    ).length,
    humanoid: findHumanoidRest(root) !== null,
  }
}

export function rigReadiness(
  inspection: RigInspection,
  verifiedPracticeRig: boolean,
): 'Ready to animate' | 'Needs mapping' | 'Preview only' {
  if (!inspection.skinnedPrimitives || !inspection.boundJoints)
    return 'Preview only'
  return verifiedPracticeRig || inspection.humanoid
    ? 'Ready to animate'
    : 'Needs mapping'
}
