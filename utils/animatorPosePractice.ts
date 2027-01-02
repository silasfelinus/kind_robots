export const PRACTICE_RIG = '/holodeck/sets/sister-studio/serendipity.glb'
export const POSE_JOINTS = {
  Head: 'Head',
  neck: 'Neck',
  Spine: 'Chest',
  Hips: 'Hips',
  LeftArm: 'Left upper arm',
  LeftForeArm: 'Left elbow',
  LeftHand: 'Left wrist',
  RightArm: 'Right upper arm',
  RightForeArm: 'Right elbow',
  RightHand: 'Right wrist',
  LeftUpLeg: 'Left thigh',
  LeftLeg: 'Left knee',
  LeftFoot: 'Left ankle',
  RightUpLeg: 'Right thigh',
  RightLeg: 'Right knee',
  RightFoot: 'Right ankle',
} as const
export type PoseJoint = keyof typeof POSE_JOINTS
export type PracticeLesson = { name: 'pushUp' | 'handstand'; phase: number }
export type PoseRotation = [number, number, number]
export type PracticePose = Partial<Record<PoseJoint, PoseRotation>>
export type PoseKey = { frame: number; pose: PracticePose }
export const POSE_FRAMES = 8
const ZERO: PoseRotation = [0, 0, 0]

export function poseDraftKey(accountId: number): string {
  return `kind-robots:pose-practice:serendipity-3baa88e:v1:${accountId}`
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === 'object' && !Array.isArray(input))
}

export function readPoseKeys(raw: string): PoseKey[] | null {
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data) || data.length > POSE_FRAMES) return null
    const seen = new Set<number>()
    const keys: PoseKey[] = []
    for (const key of data) {
      if (
        !isRecord(key) ||
        typeof key.frame !== 'number' ||
        !Number.isInteger(key.frame) ||
        key.frame < 0 ||
        key.frame >= POSE_FRAMES ||
        seen.has(key.frame) ||
        !isRecord(key.pose)
      )
        return null
      const pose: PracticePose = {}
      for (const [name, value] of Object.entries(key.pose)) {
        if (
          !Object.hasOwn(POSE_JOINTS, name) ||
          !Array.isArray(value) ||
          value.length !== 3 ||
          !value.every(
            (angle: unknown) =>
              typeof angle === 'number' &&
              Number.isFinite(angle) &&
              Math.abs(angle) <= 90,
          )
        )
          return null
        pose[name as PoseJoint] = [value[0], value[1], value[2]]
      }
      seen.add(key.frame)
      keys.push({ frame: key.frame, pose })
    }
    return keys.sort((a, b) => a.frame - b.frame)
  } catch {
    return null
  }
}

export function capturePoseKey(
  keys: PoseKey[],
  frame: number,
  pose: PracticePose,
): PoseKey[] {
  return [
    ...keys.filter((key) => key.frame !== frame),
    { frame, pose: { ...pose } },
  ].sort((a, b) => a.frame - b.frame)
}

export function samplePoseLoop(
  keys: PoseKey[],
  playhead: number,
): PracticePose {
  if (!keys.length) return {}
  const start = keys[0]!
  if (keys.length === 1) return start.pose
  const frame = ((playhead % POSE_FRAMES) + POSE_FRAMES) % POSE_FRAMES
  const index = keys.findIndex((key) => key.frame > frame)
  const previous = index > 0 ? keys[index - 1]! : keys.at(-1)!
  const next = index < 0 ? start : keys[index]!
  const previousFrame =
    index === 0 ? previous.frame - POSE_FRAMES : previous.frame
  const nextFrame = index < 0 ? next.frame + POSE_FRAMES : next.frame
  const progress = (frame - previousFrame) / (nextFrame - previousFrame)
  const result: PracticePose = {}
  for (const joint of Object.keys(POSE_JOINTS) as PoseJoint[]) {
    if (!previous.pose[joint] && !next.pose[joint]) continue
    const a = previous.pose[joint] ?? ZERO
    const b = next.pose[joint] ?? ZERO
    result[joint] = [0, 1, 2].map(
      (axis) => a[axis]! + (b[axis]! - a[axis]!) * progress,
    ) as PoseRotation
  }
  return result
}
