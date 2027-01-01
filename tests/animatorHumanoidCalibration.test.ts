import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  Bone,
  Float32BufferAttribute,
  Group,
  PlaneGeometry,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  calibratedLocalRotation,
  captureHumanoidRest,
  HUMANOID_ROLES,
  type RestRole,
} from '../utils/animatorHumanoidCalibration'

const rigTree = [
  ['Hips', null],
  ['Spine2', 'Hips'],
  ['Neck', 'Spine2'],
  ['Head', 'Neck'],
  ['LeftArm', 'Spine2'],
  ['LeftForeArm', 'LeftArm'],
  ['LeftHand', 'LeftForeArm'],
  ['RightArm', 'Spine2'],
  ['RightForeArm', 'RightArm'],
  ['RightHand', 'RightForeArm'],
  ['LeftUpLeg', 'Hips'],
  ['LeftLeg', 'LeftUpLeg'],
  ['LeftFoot', 'LeftLeg'],
  ['RightUpLeg', 'Hips'],
  ['RightLeg', 'RightUpLeg'],
  ['RightFoot', 'RightLeg'],
] as const

function syntheticRig(collision = false) {
  const root = new Group()
  const geo = new PlaneGeometry()
  geo.setAttribute(
    'skinIndex',
    new Uint16BufferAttribute(new Uint16Array(16), 4),
  )
  geo.setAttribute(
    'skinWeight',
    new Float32BufferAttribute(
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      4,
    ),
  )
  const mesh = new SkinnedMesh(geo)
  root.add(mesh)
  const bones = new Map<string, Bone>()
  for (const [name, parent] of rigTree) {
    const bone = new Bone()
    bone.name = 'mixamorig' + name
    bone.position.set(0.04, 0.2, 0.03)
    if (name === 'RightForeArm') bone.rotation.x = 0.6
    ;(parent ? bones.get(parent)! : mesh).add(bone)
    bones.set(name, bone)
  }
  const joints = [...bones.values()]
  if (collision) {
    const duplicate = new Bone()
    duplicate.name = 'mixamorig:RightForeArm'
    mesh.add(duplicate)
    joints.push(duplicate)
  }
  root.updateWorldMatrix(true, true)
  mesh.bind(new Skeleton(joints))
  return root
}

async function loadRig(path: string) {
  const file = await readFile(path)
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
  return (await new GLTFLoader().parseAsync(glb.buffer, '')).scene
}

function modelOffset(binding: RestRole, animation: Quaternion) {
  return binding.modelRest
    .clone()
    .multiply(binding.localRest.clone().invert())
    .multiply(animation)
    .multiply(binding.modelRest.clone().invert())
    .normalize()
}

async function sourceRig() {
  return loadRig(
    fileURLToPath(
      new URL(
        '../public/holodeck/sets/sister-studio/serendipity.glb',
        import.meta.url,
      ),
    ),
  )
}

async function exercise(
  target: Group | Awaited<ReturnType<typeof loadRig>>,
  checkVisibleSkin = false,
) {
  const source = await sourceRig()
  const from = captureHumanoidRest(source, 'serendipity-v1')
  const to = captureHumanoidRest(target, 'mixamo-humanoid-v1')
  assert.ok(from)
  assert.ok(to)
  assert.equal(Object.keys(to).length, HUMANOID_ROLES.length)
  const start = to.rightWrist.bone.getWorldPosition(new Vector3())
  const witnesses: { read: () => Vector3; rest: Vector3 }[] = []
  if (checkVisibleSkin) {
    target.traverse((node) => {
      if (!(node instanceof SkinnedMesh) || witnesses.length >= 24) return
      const wrist = node.skeleton.bones.indexOf(to.rightWrist.bone)
      const indexes = node.geometry.getAttribute('skinIndex')
      const weights = node.geometry.getAttribute('skinWeight')
      if (wrist < 0 || !indexes || !weights) return
      for (let i = 0; i < indexes.count && witnesses.length < 24; i++) {
        const bound = [
          indexes.getX(i),
          indexes.getY(i),
          indexes.getZ(i),
          indexes.getW(i),
        ]
        const values = [
          weights.getX(i),
          weights.getY(i),
          weights.getZ(i),
          weights.getW(i),
        ]
        if (!bound.some((bone, part) => bone === wrist && values[part]! > 0.4))
          continue
        const read = () =>
          node
            .getVertexPosition(i, new Vector3())
            .applyMatrix4(node.matrixWorld)
        witnesses.push({ read, rest: read() })
      }
    })
    assert.ok(
      witnesses.length > 0,
      'the target needs actual weighted wrist geometry',
    )
  }
  let maxSkinTravel = 0
  let maxTravel = 0
  let peakDifferenceFromRawCopy = 0
  for (const count of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0]) {
    const motion = new Quaternion().setFromAxisAngle(
      new Vector3(0, 0, 1),
      count * 0.61,
    )
    const sourceLocal = from.rightElbow.localRest.clone().multiply(motion)
    const result = calibratedLocalRotation(
      from.rightElbow,
      to.rightElbow,
      sourceLocal,
    )
    assert.ok(
      modelOffset(from.rightElbow, sourceLocal).angleTo(
        modelOffset(to.rightElbow, result),
      ) < 0.00001,
    )
    peakDifferenceFromRawCopy = Math.max(
      peakDifferenceFromRawCopy,
      result.angleTo(to.rightElbow.localRest.clone().multiply(motion)),
    )
    to.rightElbow.bone.quaternion.copy(result)
    target.updateWorldMatrix(true, true)
    for (const witness of witnesses)
      maxSkinTravel = Math.max(
        maxSkinTravel,
        witness.read().distanceTo(witness.rest),
      )
    maxTravel = Math.max(
      maxTravel,
      start.distanceTo(to.rightWrist.bone.getWorldPosition(new Vector3())),
    )
    assert.ok(
      to.leftElbow.bone.quaternion.angleTo(to.leftElbow.localRest) < 0.00001,
    )
  }

  assert.ok(peakDifferenceFromRawCopy > 0.01)
  assert.ok(maxTravel > 0.02)
  assert.ok(
    start.distanceTo(to.rightWrist.bone.getWorldPosition(new Vector3())) <
      0.00001,
  )
  if (checkVisibleSkin) {
    assert.ok(maxSkinTravel > 0.02)
    for (const witness of witnesses)
      assert.ok(witness.read().distanceTo(witness.rest) < 0.00001)
  }
  return { maxTravel, maxSkinTravel }
}

test('semantic calibration rejects duplicate anchors and transfers an elbow gesture across different rest axes', async () => {
  assert.equal(
    captureHumanoidRest(syntheticRig(true), 'mixamo-humanoid-v1'),
    null,
  )
  assert.equal(captureHumanoidRest(syntheticRig(), 'serendipity-v1'), null)
  await exercise(syntheticRig())
})

const ownerFixture = process.env.ANIMATOR_OWNER_RIG_GLB
test(
  'optional authorized local owner fixture proves one actual humanoid gesture without persisting the asset',
  { skip: !ownerFixture },
  async () => {
    assert.ok(ownerFixture)
    const target = await loadRig(ownerFixture)
    const { maxTravel, maxSkinTravel } = await exercise(target, true)
    console.log(
      `Owner-local wrist arc: ${(maxTravel * 100).toFixed(1)} cm; weighted vertex arc: ${(maxSkinTravel * 100).toFixed(1)} cm; exact rest endpoint restored.`,
    )
  },
)
