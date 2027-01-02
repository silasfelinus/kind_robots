import { Euler, MathUtils, Quaternion } from 'three'
import type { PoseJoint, PoseRotation } from './animatorPosePractice'
import {
  jointed,
  retimedKeys,
  SCENE_FPS,
  updateSceneInstance,
  type AnimatorScene,
  type SceneInstance,
  type SceneKey,
  type ScenePose,
  type SceneState,
  type SceneTimeline,
  type SceneTransform,
  type SceneVector,
} from './animatorScene'

export const SCENE_POSES: Record<string, ScenePose> = {
  'Rest pose': {},
  Standing: {
    LeftArm: [0, 0, -28],
    RightArm: [0, 0, 28],
    LeftForeArm: [-12, 0, 0],
    RightForeArm: [-12, 0, 0],
  },
  'Arms up': {
    LeftArm: [0, 0, 105],
    RightArm: [0, 0, -105],
    Head: [-10, 0, 0],
  },
  Bow: {
    Hips: [20, 0, 0],
    Spine: [28, 0, 0],
    Head: [12, 0, 0],
    LeftArm: [20, 0, -28],
    RightArm: [-45, 0, 10],
    RightForeArm: [0, 70, 0],
    LeftUpLeg: [-20, 0, 0],
    RightUpLeg: [-20, 0, 0],
  },
  Sit: {
    LeftUpLeg: [-88, 0, 0],
    RightUpLeg: [-88, 0, 0],
    LeftLeg: [88, 0, 0],
    RightLeg: [88, 0, 0],
    LeftArm: [-25, 0, -28],
    RightArm: [-25, 0, 28],
  },
}

const from = new Quaternion()
const to = new Quaternion()
const euler = new Euler()

export function poseQuaternion(
  angles: PoseRotation | undefined,
  target: Quaternion,
): Quaternion {
  const [x, y, z] = angles ?? [0, 0, 0]
  return target.setFromEuler(
    euler.set(
      MathUtils.degToRad(x),
      MathUtils.degToRad(y),
      MathUtils.degToRad(z),
      'XYZ',
    ),
  )
}

export function poseAngles(rotation: Quaternion): PoseRotation {
  euler.setFromQuaternion(rotation, 'XYZ')
  return [euler.x, euler.y, euler.z].map(
    (angle) => Math.round(MathUtils.radToDeg(angle) * 10) / 10 || 0,
  ) as PoseRotation
}

export function timelineFrame(
  timeline: SceneTimeline,
  seconds: number,
): number {
  const { frames, mode } = timeline
  const elapsed = Math.max(0, seconds) * SCENE_FPS
  if (mode === 'once') return Math.min(elapsed, frames - 1)
  if (mode === 'pingpong') {
    const last = frames - 1
    const phase = elapsed % (last * 2)
    return phase <= last ? phase : last * 2 - phase
  }
  const phase = elapsed % frames
  return mode === 'reverse' && phase > 0 ? frames - phase : phase
}

export function timelineSeconds(
  timeline: SceneTimeline,
  frame: number,
): number {
  const played =
    timeline.mode === 'reverse' && frame > 0 ? timeline.frames - frame : frame
  return played / SCENE_FPS
}

function ease(timeline: SceneTimeline, progress: number) {
  if (timeline.easing === 'hold') return 0
  if (timeline.easing === 'linear') return progress
  return progress * progress * (3 - 2 * progress)
}

function mix(a: SceneVector, b: SceneVector, t: number): SceneVector {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

function add(a: SceneVector, b: SceneVector): SceneVector {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

function subtract(a: SceneVector, b: SceneVector): SceneVector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function mixPose(a: ScenePose, b: ScenePose, t: number): ScenePose {
  const pose: ScenePose = {}
  const joints = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const joint of joints as Set<PoseJoint>)
    pose[joint] = poseAngles(
      poseQuaternion(a[joint], from).slerp(poseQuaternion(b[joint], to), t),
    )
  return pose
}

function neighbors(
  keys: SceneKey[],
  timeline: SceneTimeline,
  frame: number,
): [SceneKey, SceneKey, number] {
  const first = keys[0]!
  const last = keys.at(-1)!
  const index = keys.findIndex((key) => key.frame > frame)
  if (index > 0) {
    const a = keys[index - 1]!
    const b = keys[index]!
    return [a, b, (frame - a.frame) / (b.frame - a.frame)]
  }
  const wraps = timeline.mode === 'loop' || timeline.mode === 'reverse'
  if (!wraps) return index === 0 ? [first, first, 0] : [last, last, 0]
  const gap = first.frame + timeline.frames - last.frame
  const since = frame - last.frame + (index === 0 ? timeline.frames : 0)
  return [last, first, since / gap]
}

export function sampleSceneInstance(
  instance: SceneInstance,
  timeline: SceneTimeline,
  frame: number,
): SceneState {
  const { keys } = instance
  if (!keys.length)
    return { transform: instance.transform, pose: instance.pose }
  const [a, b, progress] = neighbors(keys, timeline, frame)
  const t = a === b ? 0 : ease(timeline, progress)
  if (t === 0) return { transform: a.transform, pose: a.pose }
  return {
    transform: {
      position: mix(a.transform.position, b.transform.position, t),
      rotation: mix(a.transform.rotation, b.transform.rotation, t),
      scale: mix(a.transform.scale, b.transform.scale, t),
    },
    pose: mixPose(a.pose, b.pose, t),
  }
}

export function setSceneKey(
  scene: AnimatorScene,
  id: string,
  frame: number,
  change: Partial<SceneState> = {},
): AnimatorScene {
  const instance = scene.instances.find((item) => item.id === id)
  if (!instance) return scene
  const key = {
    frame,
    ...sampleSceneInstance(instance, scene.timeline, frame),
    ...change,
  }
  return updateSceneInstance(scene, id, {
    keys: [...instance.keys.filter((item) => item.frame !== frame), key].sort(
      (a, b) => a.frame - b.frame,
    ),
  })
}

export function editSceneState(
  scene: AnimatorScene,
  id: string,
  frame: number,
  change: Partial<SceneState>,
): AnimatorScene {
  const instance = scene.instances.find((item) => item.id === id)
  if (!instance) return scene
  return instance.keys.length
    ? setSceneKey(scene, id, frame, change)
    : updateSceneInstance(scene, id, change)
}

export function removeSceneKey(
  scene: AnimatorScene,
  id: string,
  frame: number,
): AnimatorScene {
  const instance = scene.instances.find((item) => item.id === id)
  const removed = instance?.keys.find((key) => key.frame === frame)
  if (!instance || !removed) return scene
  const keys = instance.keys.filter((key) => key !== removed)
  return updateSceneInstance(
    scene,
    id,
    keys.length
      ? { keys }
      : { keys, transform: removed.transform, pose: removed.pose },
  )
}

export function clearSceneKeys(
  scene: AnimatorScene,
  id: string,
  frame: number,
): AnimatorScene {
  const instance = scene.instances.find((item) => item.id === id)
  if (!instance?.keys.length) return scene
  return updateSceneInstance(scene, id, {
    keys: [],
    ...sampleSceneInstance(instance, scene.timeline, frame),
  })
}

export type SceneMotion = { frames: number; keys: SceneKey[] }

/**
 * Gives one character another one's keys. The path starts where the character
 * stands now and turns with the way they face.
 */
export function pasteSceneMotion(
  scene: AnimatorScene,
  id: string,
  { frames, keys }: SceneMotion,
  frame: number,
): AnimatorScene {
  const instance = scene.instances.find((item) => item.id === id)
  const first = keys[0]?.transform
  if (!instance || !first) return scene
  const now = sampleSceneInstance(instance, scene.timeline, frame).transform
  const facing = MathUtils.degToRad(now.rotation[1] - first.rotation[1])
  const path = (transform: SceneTransform): SceneTransform => {
    const [x, y, z] = subtract(transform.position, first.position)
    return {
      position: add(now.position, [
        x * Math.cos(facing) + z * Math.sin(facing),
        y,
        z * Math.cos(facing) - x * Math.sin(facing),
      ]),
      rotation: add(
        now.rotation.map((angle) => angle % 360) as SceneVector,
        subtract(transform.rotation, first.rotation),
      ),
      scale: now.scale,
    }
  }
  return updateSceneInstance(scene, id, {
    keys: retimedKeys(keys, frames, scene.timeline.frames).map((key) => ({
      ...key,
      transform: path(key.transform),
      pose: jointed(instance.assetId) ? key.pose : {},
    })),
  })
}

export function mirrorScenePose(pose: ScenePose): ScenePose {
  const mirrored: ScenePose = {}
  for (const [joint, [x, y, z]] of Object.entries(pose)) {
    const other = joint.startsWith('Left')
      ? joint.replace('Left', 'Right')
      : joint.replace('Right', 'Left')
    mirrored[other as PoseJoint] = [x, -y || 0, -z || 0]
  }
  return mirrored
}
