import {
  AnimationClip,
  Group,
  InterpolateDiscrete,
  InterpolateLinear,
  Quaternion,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
  type KeyframeTrack,
  type Object3D,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import {
  exportable,
  SCENE_FPS,
  type AnimatorScene,
  type SceneAssetId,
  type SceneTimeline,
} from './animatorScene'
import {
  groundModel,
  poseScene,
  sceneBody,
  type SceneBody,
} from './animatorSceneGrip'

type Source = {
  load: (id: SceneAssetId) => Promise<Object3D>
  dispose: (object: Object3D) => void
}
type Recording = {
  node: Object3D
  part: 'position' | 'quaternion' | 'scale'
  values: number[]
}

const STILL = 1e-5

/** The frames one play-through visits, ending where the next one starts. */
export function playedFrames({ frames, mode }: SceneTimeline): number[] {
  const forward = Array.from({ length: frames }, (_, frame) => frame)
  if (mode === 'loop') return [...forward, 0]
  if (mode === 'reverse') return [0, ...forward.toReversed()]
  if (mode === 'pingpong') return [...forward, ...forward.toReversed().slice(1)]
  return forward
}

function record(recording: Recording) {
  const { node, part, values } = recording
  if (part !== 'quaternion') return values.push(...node[part].toArray())
  const next = node.quaternion.clone()
  const last = new Quaternion().fromArray(values, values.length - 4)
  if (values.length && last.dot(next) < 0)
    next.set(-next.x, -next.y, -next.z, -next.w)
  return values.push(...next.toArray())
}

function moves({ part, values }: Recording) {
  const size = part === 'quaternion' ? 4 : 3
  return values.some(
    (value, index) => Math.abs(value - values[index % size]!) > STILL,
  )
}

export function bakeScene(
  scene: AnimatorScene,
  bodies: Map<string, SceneBody>,
): AnimationClip {
  const recordings: Recording[] = []
  for (const { holder, joints } of bodies.values()) {
    for (const part of ['position', 'quaternion', 'scale'] as const)
      recordings.push({ node: holder, part, values: [] })
    for (const { bone } of joints.values())
      recordings.push({ node: bone, part: 'quaternion', values: [] })
  }
  const played = playedFrames(scene.timeline)
  for (const frame of played) {
    poseScene(scene, bodies, frame)
    recordings.forEach(record)
  }
  poseScene(scene, bodies, 0)
  const times = played.map((_, index) => index / SCENE_FPS)
  const style =
    scene.timeline.easing === 'hold' ? InterpolateDiscrete : InterpolateLinear
  const tracks: KeyframeTrack[] = recordings
    .filter(moves)
    .map(({ node, part, values }) =>
      part === 'quaternion'
        ? new QuaternionKeyframeTrack(
            `${node.uuid}.quaternion`,
            times,
            values,
            style,
          )
        : new VectorKeyframeTrack(`${node.uuid}.${part}`, times, values, style),
    )
  return new AnimationClip('Scene', times.at(-1), tracks)
}

/** One GLB with everyone on stage and one clip that moves them all. */
export async function exportScene(
  scene: AnimatorScene,
  { load, dispose }: Source,
): Promise<ArrayBuffer> {
  if (!exportable(scene)) throw new Error('This scene cannot be downloaded.')
  const ids = [...new Set(scene.instances.map((item) => item.assetId))]
  const loaded = await Promise.allSettled(ids.map(load))
  const sources = new Map<SceneAssetId, Object3D>()
  loaded.forEach((result, index) => {
    if (result.status === 'fulfilled') sources.set(ids[index]!, result.value)
  })
  try {
    if (sources.size < ids.length) throw new Error('A model did not load.')
    sources.forEach((model) => groundModel(model))
    const root = new Group()
    root.name = 'Scene'
    const bodies = new Map<string, SceneBody>()
    for (const { id, assetId, name } of scene.instances) {
      const body = sceneBody(sources.get(assetId)!)
      body.holder.name = name
      root.add(body.holder)
      bodies.set(id, body)
    }
    const clip = bakeScene(scene, bodies)
    const result = await new GLTFExporter().parseAsync(root, {
      binary: true,
      onlyVisible: true,
      animations: clip.tracks.length ? [clip] : [],
    })
    return result as ArrayBuffer
  } finally {
    sources.forEach(dispose)
  }
}
