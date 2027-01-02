import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  ADULT_BASES,
  ADULT_GEAR,
  DEFAULT_ADULT_LOOK,
  gearSrc,
  hairSrc,
  parseAdultLook,
  studioBaseCharacter,
  visibleInsertables,
} from '../utils/adultStudio'
import { assertRiggableMesh } from '../server/utils/meshyRig'
import { REQUIRED_BONES } from '../utils/animatorClips'

test('adult looks keep mature insertables behind the adult preference', () => {
  assert.deepEqual(visibleInsertables(false), [])
  assert.equal(visibleInsertables(true).length, 3)
  assert.equal(
    parseAdultLook({ insertable: 'wand', hair: 'bob' }, false).insertable,
    '',
  )
  assert.equal(
    parseAdultLook({ insertable: 'wand', hair: 'bob' }, true).insertable,
    'wand',
  )
  assert.equal(
    parseAdultLook({ gear: { top: 'jacket', bottom: 'cape' } }, true).gear.top,
    'jacket',
  )
  assert.equal(
    parseAdultLook({ gear: { bottom: 'cape' } }, true).gear.bottom,
    undefined,
  )
})

test('male and female bases resolve to clothed studio files', () => {
  const female = studioBaseCharacter({
    ...DEFAULT_ADULT_LOOK,
    base: 'female',
    hair: 'none',
  })
  const male = studioBaseCharacter({
    ...DEFAULT_ADULT_LOOK,
    base: 'male',
    hair: 'pixie',
  })
  assert.equal(female.src, ADULT_BASES.female.src)
  assert.equal(female.hair, '')
  assert.equal(male.src, ADULT_BASES.male.src)
  assert.match(male.hair, /hair-pixie\.glb$/)
  assert.equal(hairSrc('none'), '')
  assert.match(gearSrc('top', 'jacket'), /gear\/jacket\.glb$/)
  assert.equal(gearSrc('top', 'cape'), '')
  assert.ok(ADULT_GEAR.footwear.some((piece) => piece.id === 'boots'))
})

test('mature models can be rigged only when adult access is allowed', () => {
  assert.throws(() => assertRiggableMesh({ isMature: true, bytes: 10 }))
  assertRiggableMesh({ isMature: true, bytes: 10 }, true)
  assertRiggableMesh({ isMature: false, bytes: 10 })
  assert.throws(() => assertRiggableMesh({ isMature: false, bytes: 2e8 }, true))
})

function glbNodeNames(file: string) {
  const bytes = readFileSync(file)
  const jsonLength = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString()) as {
    nodes?: { name?: string }[]
  }
  return new Set((gltf.nodes ?? []).map((node) => node.name).filter(Boolean))
}

test('adult bases carry the studio skeleton and clothing meshes', () => {
  for (const file of [
    'public/holodeck/sets/adult-studio/female-base.glb',
    'public/holodeck/sets/adult-studio/male-base.glb',
    'public/holodeck/sets/adult-studio/female-base-front.glb',
    'public/holodeck/sets/adult-studio/male-base-front.glb',
    'public/holodeck/sets/adult-studio/female-base-smooth-arms.glb',
    'public/holodeck/sets/adult-studio/male-base-smooth-arms.glb',
    'public/holodeck/sets/adult-studio/serendipity-smooth-arms.glb',
    'public/holodeck/sets/adult-studio/sabrina-smooth-arms.glb',
  ]) {
    const names = glbNodeNames(file)
    for (const bone of REQUIRED_BONES)
      assert.ok(names.has(bone), `${file} ${bone}`)
    for (const name of ['suit', 'boots', 'face', 'buzz', 'Head', 'Hips'])
      assert.ok(names.has(name), `${file} ${name}`)
  }
  for (const piece of ['jacket', 'trousers', 'boots', 'glasses'])
    assert.ok(
      glbNodeNames(`public/holodeck/sets/adult-studio/gear/${piece}.glb`).size,
    )
})

test('face-forward copies differ from the originals only in the face picture', () => {
  for (const kind of ['female', 'male'] as const) {
    const source = readFileSync(`public${ADULT_BASES[kind].src}`)
    const copy = readFileSync(`public${ADULT_BASES[`${kind}-front`].src}`)
    assert.equal(copy.length, source.length)
    const jsonLength = source.readUInt32LE(12)
    const gltf = JSON.parse(source.subarray(20, 20 + jsonLength).toString())
    const { mesh } = gltf.nodes.find(
      ({ name }: { name?: string }) => name === 'face',
    )
    const { attributes } = gltf.meshes[mesh].primitives[0]
    const startOf = (index: number) => {
      const { bufferView, byteOffset = 0 } = gltf.accessors[index]
      return (
        28 + jsonLength + gltf.bufferViews[bufferView].byteOffset + byteOffset
      )
    }
    const points = startOf(attributes.POSITION)
    const picture = startOf(attributes.TEXCOORD_0)
    const { count } = gltf.accessors[attributes.TEXCOORD_0]
    const end = picture + count * 8
    assert.ok(copy.subarray(0, picture).equals(source.subarray(0, picture)))
    assert.ok(copy.subarray(end).equals(source.subarray(end)))

    const middleOfFace = (file: Buffer) => {
      let best = { off: Infinity, x: 0, z: 0 }
      for (let vertex = 0; vertex < count; vertex++) {
        const off = Math.hypot(
          file.readFloatLE(picture + vertex * 8) - 0.5,
          file.readFloatLE(picture + vertex * 8 + 4) - 0.5,
        )
        if (off < best.off)
          best = {
            off,
            x: file.readFloatLE(points + vertex * 12),
            z: file.readFloatLE(points + vertex * 12 + 8),
          }
      }
      return best
    }
    assert.ok(middleOfFace(source).x > 0.1)
    const front = middleOfFace(copy)
    assert.ok(Math.abs(front.x) < 0.001 && front.z > 0.1)
  }
})

test('a saved look keeps a face-forward base', () => {
  assert.equal(parseAdultLook({ base: 'male-front' }, false).base, 'male-front')
  assert.equal(
    parseAdultLook({ base: 'toString' }, false).base,
    DEFAULT_ADULT_LOOK.base,
  )
})

test('smooth-arm copies are offered beside the originals', () => {
  const look = parseAdultLook(
    { base: 'serendipity-smooth', hair: 'bob' },
    false,
  )
  assert.equal(look.base, 'serendipity-smooth')
  const smooth = studioBaseCharacter(look)
  const original = studioBaseCharacter({ ...look, base: 'serendipity' })
  assert.match(smooth.src, /serendipity-smooth-arms\.glb$/)
  assert.match(original.src, /sister-studio\/serendipity\.glb$/)
  assert.deepEqual(
    [smooth.hair, smooth.makeup],
    [original.hair, original.makeup],
  )
  assert.equal(DEFAULT_ADULT_LOOK.base, 'serendipity')
  assert.equal(
    parseAdultLook({ base: 'female-smooth' }, false).base,
    'female-smooth',
  )
})
