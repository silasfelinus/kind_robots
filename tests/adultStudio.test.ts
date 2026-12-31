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
