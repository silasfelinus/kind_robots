import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Box3, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createPushUpLesson } from '../utils/animatorPushUp'

test('the actual Serendipity rig maintains grounded support through the push-up lesson', async () => {
  const file = await readFile(
    fileURLToPath(
      new URL(
        '../public/holodeck/sets/sister-studio/serendipity.glb',
        import.meta.url,
      ),
    ),
  )
  const jsonEnd = 20 + file.readUInt32LE(12)
  const document = JSON.parse(file.toString('utf8', 20, jsonEnd))
  delete document.images
  delete document.textures
  delete document.materials
  for (const mesh of document.meshes)
    for (const primitive of mesh.primitives) delete primitive.material
  let json = JSON.stringify(document)
  json += ' '.repeat((4 - (json.length % 4)) % 4)
  const jsonBytes = Buffer.from(json)
  const header = Buffer.from(file.subarray(0, 20))
  header.writeUInt32LE(jsonBytes.length, 12)
  header.writeUInt32LE(
    header.length + jsonBytes.length + file.length - jsonEnd,
    8,
  )
  const glb = Uint8Array.from(
    Buffer.concat([header, jsonBytes, file.subarray(jsonEnd)]),
  )
  const { scene } = await new GLTFLoader().parseAsync(glb.buffer, '')
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene, true)
  const s = 1.7 / bounds.getSize(new Vector3()).y
  const center = bounds.getCenter(new Vector3())
  scene.scale.multiplyScalar(s)
  scene.position.sub(
    new Vector3(center.x, bounds.min.y, center.z).multiplyScalar(s),
  )
  scene.updateMatrixWorld(true)
  const hips = scene.getObjectByName('Hips')
  assert.ok(hips)
  const originalHips = hips.getWorldPosition(new Vector3())
  const lesson = createPushUpLesson(scene)
  assert.ok(lesson)
  const samples = Array.from({ length: 41 }, (_, i) => {
    const sample = lesson.sample(i / 40)
    assert.ok(sample)
    return sample
  })
  const error = Math.max(...samples.map((sample) => sample.anchorError))
  console.log({
    error,
    start: samples[0]!.hipsHeight,
    bottom: samples[20]!.hipsHeight,
  })
  assert.ok(error < 0.005, `Wrist/toe anchors drifted ${error}m`)
  assert.ok(samples[0]!.hipsHeight - samples[20]!.hipsHeight > 0.1)
  assert.ok(
    Math.abs(samples[0]!.hipsHeight - samples[40]!.hipsHeight) < 0.00001,
  )
  for (let frame = 0; frame <= 8; frame++) {
    lesson.sample(frame / 8)
    const lowest = {
      leftPalm: Infinity,
      rightPalm: Infinity,
      leftToe: Infinity,
      rightToe: Infinity,
      core: Infinity,
    }
    const point = new Vector3()
    scene.traverse((node) => {
      if (!(node instanceof SkinnedMesh)) return
      const position = node.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        node.getVertexPosition(i, point).applyMatrix4(node.matrixWorld)
        const region =
          point.z > 0.33 && Math.abs(point.x) > 0.15
            ? point.x > 0
              ? 'leftPalm'
              : 'rightPalm'
            : point.z < -0.53
              ? point.x > 0
                ? 'leftToe'
                : 'rightToe'
              : 'core'
        lowest[region] = Math.min(point.y, lowest[region])
      }
    })
    for (const [region, floor] of Object.entries(lowest)) {
      assert.ok(floor >= -0.005, `${region} below floor: ${floor}`)
      if (region !== 'core')
        assert.ok(floor <= 0.014, `${region} lifted off floor: ${floor}`)
    }
  }
  lesson.reset()
  assert.ok(
    hips.getWorldPosition(new Vector3()).distanceTo(originalHips) < 0.00001,
  )
  console.log(
    'Bundled Serendipity: 41 samples, bounded wrist/toe anchors, visible descent, matching loop endpoints, clean rest reset.',
  )
})
