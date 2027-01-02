import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Quaternion } from 'three'
import type { PoseRotation } from '../utils/animatorPosePractice'
import {
  addSceneInstance,
  defaultSceneTransform,
  emptyAnimatorScene,
  setSceneTimeline,
  type SceneTimeline,
} from '../utils/animatorScene'
import {
  clearSceneKeys,
  editSceneState,
  mirrorScenePose,
  poseAngles,
  poseQuaternion,
  removeSceneKey,
  sampleSceneInstance,
  setSceneKey,
  timelineFrame,
  timelineSeconds,
} from '../utils/animatorSceneMotion'

const near = (a: number, b: number, slack = 0.11) =>
  assert.ok(Math.abs(a - b) <= slack, `${a} is not near ${b}`)

function stage() {
  let scene = addSceneInstance(emptyAnimatorScene(), 'serendipity', 'a')
  scene = addSceneInstance(scene, 'sabrina', 'b')
  return setSceneTimeline(scene, { frames: 48, easing: 'linear' })
}
const state = (scene: ReturnType<typeof stage>, id: string, frame: number) =>
  sampleSceneInstance(
    scene.instances.find((item) => item.id === id)!,
    scene.timeline,
    frame,
  )

test('editing one character never moves the other', () => {
  let scene = stage()
  scene = setSceneKey(scene, 'a', 0)
  scene = editSceneState(scene, 'a', 24, { pose: { LeftArm: [0, 0, 80] } })
  assert.equal(scene.instances[0]!.keys.length, 2)
  near(state(scene, 'a', 12).pose.LeftArm![2], 40)
  near(state(scene, 'a', 24).pose.LeftArm![2], 80)
  assert.deepEqual(state(scene, 'b', 24).pose, {})
  assert.equal(scene.instances[1]!.keys.length, 0)
})

test('a loop returns through its first key without a jump', () => {
  let scene = stage()
  scene = setSceneKey(scene, 'a', 6, { pose: { Spine: [10, 0, 0] } })
  scene = setSceneKey(scene, 'a', 30, { pose: { Spine: [40, 0, 0] } })
  near(state(scene, 'a', 42).pose.Spine![0], 25)
  near(state(scene, 'a', 0).pose.Spine![0], 17.5)
  near(
    state(scene, 'a', 47.999).pose.Spine![0],
    state(scene, 'a', 0).pose.Spine![0],
  )
  scene = setSceneTimeline(scene, { mode: 'once' })
  near(state(scene, 'a', 0).pose.Spine![0], 10)
  near(state(scene, 'a', 47).pose.Spine![0], 40)
})

test('easing holds, glides or slows at the keys', () => {
  let scene = stage()
  scene = setSceneKey(scene, 'a', 0)
  scene = setSceneKey(scene, 'a', 24, {
    transform: { ...defaultSceneTransform(), position: [4, 0, 0] },
  })
  const x = (easing: SceneTimeline['easing']) =>
    state(setSceneTimeline(scene, { easing }), 'a', 6).transform.position[0]
  near(x('linear'), 1, 1e-6)
  near(x('smooth'), 0.625, 1e-6)
  assert.equal(x('hold'), 0)
})

test('each play mode visits the right frames and resumes where it stopped', () => {
  const timeline = (mode: SceneTimeline['mode']): SceneTimeline => ({
    frames: 48,
    mode,
    easing: 'smooth',
  })
  near(timelineFrame(timeline('loop'), 2.5), 12)
  near(timelineFrame(timeline('reverse'), 0.5), 36)
  near(timelineFrame(timeline('once'), 9), 47)
  near(timelineFrame(timeline('pingpong'), 47 / 24), 47)
  near(timelineFrame(timeline('pingpong'), 57 / 24), 37)
  for (const mode of ['loop', 'reverse', 'once', 'pingpong'] as const)
    for (const frame of [0, 1, 20, 47])
      near(
        timelineFrame(timeline(mode), timelineSeconds(timeline(mode), frame)),
        frame,
        1e-6,
      )
})

test('removing the last key or clearing motion keeps the visible pose', () => {
  let scene = stage()
  scene = setSceneKey(scene, 'a', 10, { pose: { Head: [0, 30, 0] } })
  const removed = removeSceneKey(scene, 'a', 10)
  assert.deepEqual(removed.instances[0]!.keys, [])
  assert.deepEqual(removed.instances[0]!.pose, { Head: [0, 30, 0] })
  scene = setSceneKey(scene, 'a', 34, { pose: { Head: [0, -30, 0] } })
  const cleared = clearSceneKeys(scene, 'a', 34)
  assert.deepEqual(cleared.instances[0]!.keys, [])
  near(cleared.instances[0]!.pose.Head![1], -30)
})

test('angles survive the trip through a joint rotation, and mirroring undoes itself', () => {
  for (const angles of [
    [10, 20, 30],
    [-120, 45, 170],
    [0, 0, 0],
    [75, -80, -15],
  ] as PoseRotation[]) {
    const back = poseAngles(poseQuaternion(angles, new Quaternion()))
    const spread = poseQuaternion(angles, new Quaternion()).angleTo(
      poseQuaternion(back, new Quaternion()),
    )
    near(spread, 0, 0.005)
  }
  const pose = {
    LeftArm: [10, 20, 30] as PoseRotation,
    Head: [5, 6, 7] as PoseRotation,
  }
  assert.deepEqual(mirrorScenePose(pose), {
    RightArm: [10, -20, -30],
    Head: [5, -6, -7],
  })
  assert.deepEqual(mirrorScenePose(mirrorScenePose(pose)), pose)
})
