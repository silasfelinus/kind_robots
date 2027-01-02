import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Object3D } from 'three'
import { Mesh, SkinnedMesh, Vector3 } from 'three'
import { createHandstandLesson } from '../utils/animatorHandstand'
import { PRACTICE_RIG } from '../utils/animatorPosePractice'
import { groundModel } from '../utils/animatorSceneStage'
import { loadRig } from './helpers/loadRig'

test('the handstand keeps both palms planted while the legs close and open', async () => {
  const model = await loadRig(PRACTICE_RIG)
  groundModel(model)
  const at = (name: string) =>
    model.getObjectByName(name)!.getWorldPosition(new Vector3())
  const rest = at('Hips')
  const lesson = createHandstandLesson(model)
  assert.ok(lesson)
  const hands = ['LeftHand', 'RightHand']
  lesson.sample(0)
  const planted = hands.map(at)
  for (let i = 0; i <= 40; i++) {
    const sample = lesson.sample(i / 40)
    assert.ok(sample && sample.anchorError < 0.005)
    hands.forEach((name, index) =>
      assert.ok(at(name).distanceTo(planted[index]!) < 0.005),
    )
    assert.ok(at('Hips').y > at('Head').y + 0.3)
    assert.ok(at('LeftFoot').y > at('Hips').y)
  }
  lesson.sample(0)
  const split = at('LeftFoot').distanceTo(at('RightFoot'))
  lesson.sample(0.5)
  assert.ok(split > at('LeftFoot').distanceTo(at('RightFoot')) + 0.4)
  for (const phase of [0, 0.25, 0.5]) {
    lesson.sample(phase)
    const point = new Vector3()
    const lowest = { left: Infinity, right: Infinity, rest: Infinity }
    model.traverse((node: Object3D) => {
      if (!(node instanceof Mesh)) return
      const count = node.geometry.getAttribute('position').count
      for (let i = 0; i < count; i++) {
        if (node instanceof SkinnedMesh) node.getVertexPosition(i, point)
        point.applyMatrix4(node.matrixWorld)
        const region =
          point.y < 0.2 && Math.abs(point.x) > 0.1
            ? point.x > 0
              ? 'left'
              : 'right'
            : 'rest'
        lowest[region] = Math.min(lowest[region], point.y)
      }
    })
    assert.ok(lowest.left > -0.01 && lowest.left < 0.02, `${lowest.left}`)
    assert.ok(lowest.right > -0.01 && lowest.right < 0.02, `${lowest.right}`)
    assert.ok(lowest.rest > 0.01, `head clears the floor: ${lowest.rest}`)
  }
  lesson.reset()
  assert.ok(at('Hips').distanceTo(rest) < 1e-5)
})
