import * as THREE from 'three'

export const STUDIO_CLIPS = [
  { name: 'idle', label: 'Idle' },
  { name: 'listen', label: 'Listen' },
  { name: 'talk', label: 'Talk' },
  { name: 'walk', label: 'Walk' },
  { name: 'wave', label: 'Wave' },
  { name: 'dance', label: 'Dance' },
] as const

export const REQUIRED_BONES = [
  'Hips',
  'Spine02',
  'Spine01',
  'Spine',
  'neck',
  'Head',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
] as const

type Direction = readonly [number, number, number]
type Turn = readonly [number, number, number]
type Limb =
  | 'LeftArm'
  | 'LeftForeArm'
  | 'RightArm'
  | 'RightForeArm'
  | 'LeftUpLeg'
  | 'LeftLeg'
  | 'RightUpLeg'
  | 'RightLeg'

type Pose = {
  hips?: Direction
  turn?: Partial<Record<string, Turn>>
  aim: Record<Limb, Direction>
}

const LIMB_END: Record<Limb, string> = {
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
}
const FPS = 30
const TAU = Math.PI * 2

function mix(a: Direction, b: Direction, t: number): Direction {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

function standing(): Pose['aim'] {
  return {
    LeftArm: [0.38, -1, 0],
    LeftForeArm: [0.2, -1, 0.22],
    RightArm: [-0.38, -1, 0],
    RightForeArm: [-0.2, -1, 0.22],
    LeftUpLeg: [0.12, -1, 0.02],
    LeftLeg: [0.06, -1, -0.03],
    RightUpLeg: [-0.12, -1, 0.02],
    RightLeg: [-0.06, -1, -0.03],
  }
}

function idlePose(phase: number): Pose {
  const breath = Math.sin(phase)
  return {
    hips: [0, breath * 0.002, 0],
    turn: {
      Spine: [breath * 0.012, 0, 0],
      Head: [0, Math.sin(phase + 1) * 0.05, 0],
    },
    aim: standing(),
  }
}

function talkPose(phase: number): Pose {
  const beat = Math.sin(phase * 2)
  return {
    turn: {
      Spine: [0, Math.sin(phase) * 0.05, 0],
      Head: [beat * 0.05, Math.sin(phase) * 0.08, 0],
    },
    aim: {
      ...standing(),
      LeftForeArm: [0.25, -0.35 + beat * 0.15, 0.9],
      RightForeArm: [-0.25, -0.35 - beat * 0.15, 0.9],
    },
  }
}

function legs(phase: number, side: 1 | -1) {
  const thigh = 0.46 * Math.sin(phase)
  const knee = 0.12 + 0.85 * Math.max(0, Math.cos(phase)) ** 1.5
  const shin = thigh - knee
  return {
    thigh: [side * 0.05, -Math.cos(thigh), Math.sin(thigh)] as Direction,
    shin: [side * 0.02, -Math.cos(shin), Math.sin(shin)] as Direction,
  }
}

function walkPose(phase: number): Pose {
  const left = legs(phase, 1)
  const right = legs(phase + Math.PI, -1)
  const swing = Math.sin(phase)
  return {
    hips: [0, Math.cos(phase * 2) * 0.01 - 0.012, 0],
    turn: {
      Hips: [0, -swing * 0.08, Math.cos(phase) * 0.03],
      Spine: [0.03, swing * 0.1, 0],
      Head: [0, 0, 0],
    },
    aim: {
      LeftArm: [0.32, -1, -swing * 0.5],
      LeftForeArm: [0.18, -1, 0.35 - swing * 0.6],
      RightArm: [-0.32, -1, swing * 0.5],
      RightForeArm: [-0.18, -1, 0.35 + swing * 0.6],
      LeftUpLeg: left.thigh,
      LeftLeg: left.shin,
      RightUpLeg: right.thigh,
      RightLeg: right.shin,
    },
  }
}

function wavePose(phase: number): Pose {
  const time = phase / TAU
  const lift = Math.min(smooth(time / 0.2), smooth((1 - time) / 0.2))
  const swing = Math.sin(time * TAU * 4) * lift
  const rest = standing()
  return {
    turn: { Head: [0, -0.06 * lift, 0.08 * lift] },
    aim: {
      ...rest,
      RightArm: mix(rest.RightArm, [-1, 0.1, 0.25], lift),
      RightForeArm: mix(rest.RightForeArm, [-0.35 + swing * 0.4, 1, 0.3], lift),
    },
  }
}

function dancePose(phase: number): Pose {
  const sway = Math.sin(phase)
  const bounce = Math.abs(Math.sin(phase * 2))
  const left = (sway + 1) / 2
  const right = 1 - left
  const bend = 0.12 + bounce * 0.22
  return {
    hips: [sway * 0.035, -0.012 - bounce * 0.022, 0],
    turn: {
      Hips: [0, sway * 0.18, -sway * 0.09],
      Spine: [0, -sway * 0.16, sway * 0.1],
      Head: [bounce * 0.08, sway * 0.12, -sway * 0.08],
    },
    aim: {
      LeftArm: mix([0.7, -0.75, 0.1], [0.8, 0.5, 0.2], left),
      LeftForeArm: mix([0.2, 0.05, 1], [0.25, 1, 0.35], left),
      RightArm: mix([-0.7, -0.75, 0.1], [-0.8, 0.5, 0.2], right),
      RightForeArm: mix([-0.2, 0.05, 1], [-0.25, 1, 0.35], right),
      LeftUpLeg: [0.2 - sway * 0.04, -1, bend],
      LeftLeg: [0.05 - sway * 0.04, -1, -bend],
      RightUpLeg: [-0.2 - sway * 0.04, -1, bend],
      RightLeg: [-0.05 - sway * 0.04, -1, -bend],
    },
  }
}

const GENERATED: Record<
  string,
  { duration: number; pose: (phase: number) => Pose }
> = {
  idle: { duration: 4, pose: idlePose },
  talk: { duration: 4, pose: talkPose },
  walk: { duration: 1.1, pose: walkPose },
  wave: { duration: 3, pose: wavePose },
  dance: { duration: 2, pose: dancePose },
}

export function missingBones(root: THREE.Object3D): string[] {
  return REQUIRED_BONES.filter((name) => !root.getObjectByName(name))
}

function bakePose(
  root: THREE.Object3D,
  name: string,
  duration: number,
  pose: (phase: number) => Pose,
): THREE.AnimationClip {
  root.updateMatrixWorld(true)
  const hips = root.getObjectByName('Hips')!
  const toRoot = root.getWorldQuaternion(new THREE.Quaternion()).invert()
  const bones: THREE.Object3D[] = []
  hips.traverse((node) => {
    if (
      node.name !== 'Hips' &&
      !REQUIRED_BONES.some((bone) => bone === node.name) &&
      !/Shoulder$/.test(node.name)
    )
      return
    bones.push(node)
  })

  const rest = new Map<THREE.Object3D, THREE.Quaternion>()
  const restOf = (node: THREE.Object3D) => {
    let value = rest.get(node)
    if (!value) {
      value = toRoot
        .clone()
        .multiply(node.getWorldQuaternion(new THREE.Quaternion()))
      rest.set(node, value)
    }
    return value
  }
  const position = (bone: string) =>
    root.worldToLocal(
      root.getObjectByName(bone)!.getWorldPosition(new THREE.Vector3()),
    )
  const restDirection = new Map(
    (Object.keys(LIMB_END) as Limb[]).map((limb) => [
      limb as string,
      position(LIMB_END[limb]).sub(position(limb)).normalize(),
    ]),
  )
  const height = position('Head').y - position('LeftFoot').y
  const parentLinear = new THREE.Matrix3()
    .setFromMatrix4(
      root.matrixWorld.clone().invert().multiply(hips.parent!.matrixWorld),
    )
    .invert()

  const frames = Math.round(duration * FPS)
  const times: number[] = []
  const rotations = new Map(bones.map((bone) => [bone, [] as number[]]))
  const hipPositions: number[] = []

  for (let frame = 0; frame <= frames; frame++) {
    const phase = (frame / frames) * TAU
    const current = pose(phase)
    times.push((frame / frames) * duration)
    const deltas = new Map<THREE.Object3D, THREE.Quaternion>()
    for (const bone of bones) {
      const parent = bone.parent!
      const parentDelta = deltas.get(parent) ?? new THREE.Quaternion()
      const target = current.aim[bone.name as Limb]
      const turn = current.turn?.[bone.name]
      let delta = parentDelta.clone()
      if (target) {
        delta = new THREE.Quaternion().setFromUnitVectors(
          restDirection.get(bone.name)!,
          new THREE.Vector3(...target).normalize(),
        )
      } else if (/Foot$/.test(bone.name)) {
        delta = new THREE.Quaternion().slerp(parentDelta, 0.45)
      } else if (turn) {
        delta.multiply(
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
        )
      }
      deltas.set(bone, delta)
      const local = parentDelta
        .clone()
        .multiply(restOf(parent))
        .invert()
        .multiply(delta)
        .multiply(restOf(bone))
        .normalize()
      const values = rotations.get(bone)!
      const at = values.length
      if (
        at &&
        local.x * values[at - 4]! +
          local.y * values[at - 3]! +
          local.z * values[at - 2]! +
          local.w * values[at - 1]! <
          0
      )
        local.set(-local.x, -local.y, -local.z, -local.w)
      values.push(local.x, local.y, local.z, local.w)
    }
    const offset = new THREE.Vector3(...(current.hips ?? [0, 0, 0]))
      .multiplyScalar(height)
      .applyMatrix3(parentLinear)
      .add(hips.position)
    hipPositions.push(offset.x, offset.y, offset.z)
  }

  return new THREE.AnimationClip(name, duration, [
    new THREE.VectorKeyframeTrack('Hips.position', times, hipPositions),
    ...bones.map(
      (bone) =>
        new THREE.QuaternionKeyframeTrack(
          `${bone.name}.quaternion`,
          times,
          rotations.get(bone)!,
        ),
    ),
  ])
}

export function faceShapes(root: THREE.Object3D): string[] {
  const names = new Set<string>()
  root.traverse((node) => {
    const shapes = (node as THREE.Mesh).morphTargetDictionary
    if (shapes && 'blinkLeft' in shapes)
      Object.keys(shapes).forEach((name) => names.add(name))
  })
  return [...names]
}

function faceTracks(
  root: THREE.Object3D,
  shape: string,
  times: number[],
  values: number[],
) {
  const tracks: THREE.KeyframeTrack[] = []
  root.traverse((node) => {
    const shapes = (node as THREE.Mesh).morphTargetDictionary
    if (node.name && shapes && 'blinkLeft' in shapes && shape in shapes)
      tracks.push(
        new THREE.NumberKeyframeTrack(
          `${node.name}.morphTargetInfluences[${shape}]`,
          times,
          values,
        ),
      )
  })
  return tracks
}

const MOUTHS = ['aa', 'mbp', 'ee', 'oh', 'fv', 'ih', 'ou', 'sil']

function animateFace(root: THREE.Object3D, clip: THREE.AnimationClip) {
  const blinkAt = clip.duration * 0.6
  const blink = [0, blinkAt - 0.08, blinkAt, blinkAt + 0.1, clip.duration]
  for (const shape of ['blinkLeft', 'blinkRight'])
    clip.tracks.push(...faceTracks(root, shape, blink, [0, 0, 1, 0, 0]))
  if (clip.name !== 'talk') return
  const steps = Math.round(clip.duration / 0.13)
  const times = Array.from(
    { length: steps + 1 },
    (_, index) => (index / steps) * clip.duration,
  )
  for (const mouth of MOUTHS)
    clip.tracks.push(
      ...faceTracks(
        root,
        mouth,
        times,
        times.map((_, index) =>
          index > 0 &&
          index < steps &&
          MOUTHS[(index * 3) % MOUTHS.length] === mouth
            ? 0.8
            : 0,
        ),
      ),
    )
}

export function buildStudioClips(
  root: THREE.Object3D,
  supplied: THREE.AnimationClip[],
): THREE.AnimationClip[] {
  if (missingBones(root).length) return []
  return STUDIO_CLIPS.flatMap(({ name }) => {
    const source = supplied.find(
      (clip) => clip.name === (name === 'talk' ? 'speak' : name),
    )
    const recipe = GENERATED[name]
    if (!source && !recipe) return []
    const clip = source
      ? source.clone()
      : bakePose(root, name, recipe!.duration, recipe!.pose)
    clip.name = name
    animateFace(root, clip)
    return [clip]
  })
}
