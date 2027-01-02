import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import catalog from '../utils/characterParts.json'
import {
  CHARACTER_PARTS,
  characterPart,
  type PartGroup,
} from '../utils/characterParts'
import {
  CATALOG_SHAPES,
  defaultCharacter,
  MAX_RECIPE_JSON,
  partGroup,
  randomCharacter,
  readCharacterRecipe,
  removePart,
  SHAPE_GROUPS,
  shapeControls,
  usedColors,
  wearPart,
} from '../utils/characterRecipe'

const FAMILIES: PartGroup[] = ['human', 'animal', 'robot']
const file = (src: string) => new URL(`../public${src}`, import.meta.url)

test('every part has its own id, its picture and the exact file in the catalog', () => {
  assert.equal(
    new Set(CHARACTER_PARTS.map(({ id }) => id)).size,
    CHARACTER_PARTS.length,
  )
  for (const { src, thumb } of CHARACTER_PARTS)
    assert.ok(existsSync(file(src)) && existsSync(file(thumb)), src)
  for (const { id, bytes, sha256 } of catalog.parts) {
    const data = readFileSync(file(characterPart(id)!.src))
    assert.equal(data.length, bytes, id)
    assert.equal(createHash('sha256').update(data).digest('hex'), sha256, id)
  }
})

test('every slider moves something in the catalog', () => {
  assert.deepEqual(
    SHAPE_GROUPS.flatMap(({ controls }) => controls.map(({ id }) => id)).sort(),
    [...CATALOG_SHAPES].sort(),
  )
  const count = (family: PartGroup) =>
    shapeControls(family).flatMap(({ controls }) => controls).length
  assert.equal(count('human'), CATALOG_SHAPES.length)
  assert.ok(count('robot') < count('human'))
})

test('the same number and family always give the same whole character', () => {
  const looks = new Set<string>()
  for (const family of FAMILIES)
    for (let seed = 0; seed < 200; seed++) {
      const recipe = randomCharacter(seed, family)
      assert.deepEqual(recipe, randomCharacter(seed, family))
      assert.deepEqual(readCharacterRecipe(recipe), recipe)
      assert.equal(partGroup(recipe), family)
      assert.ok(JSON.stringify(recipe).length < MAX_RECIPE_JSON)
      looks.add(JSON.stringify(recipe))
    }
  assert.equal(looks.size, 600)
})

test('parts that cannot go together replace each other', () => {
  const suit = defaultCharacter()
  const top = wearPart(suit, 'turtleneck')
  assert.equal(top.parts.onepiece, undefined)
  const dress = wearPart(wearPart(top, 'flares'), 'mod-dress')
  assert.deepEqual(
    [dress.parts.top, dress.parts.bottom],
    [undefined, undefined],
  )
  const fox = wearPart(suit, 'fox-head')
  assert.equal(fox.parts.hair, undefined)
  assert.equal(wearPart(fox, 'wig-bob'), fox)
  const frog = wearPart(wearPart(suit, 'star-glasses'), 'frog-head')
  assert.equal(frog.parts.eyewear, undefined)
  assert.equal(wearPart(suit, 'no-such-part'), suit)
  assert.equal(removePart(suit, 'head'), suit)
  assert.equal(removePart(suit, 'belt').parts.belt, undefined)
})

test('a recipe with anything unknown in it is refused', () => {
  const good = defaultCharacter()
  assert.ok(readCharacterRecipe(JSON.parse(JSON.stringify(good))))
  const bad: unknown[] = [
    null,
    [],
    { ...good, version: 2 },
    { ...good, extra: 1 },
    { ...good, parts: { ...good.parts, body: undefined } },
    { ...good, parts: { ...good.parts, top: 'flares' } },
    { ...good, parts: { ...good.parts, top: 'tee' } },
    { ...good, parts: { ...good.parts, head: 'cat-head' } },
    { ...good, shape: { height: 2 } },
    { ...good, shape: { height: Number.NaN } },
    { ...good, shape: { age: -0.5 } },
    { ...good, shape: { girth: 0.1 } },
    { ...good, colors: { ...good.colors, skin: 'red' } },
    { ...good, colors: { ...good.colors, soul: '#000000' } },
    { ...good, makeup: 1.2 },
    { ...good, seed: -1 },
  ]
  for (const value of bad) assert.equal(readCharacterRecipe(value), null)
})

test('only colors that show are offered', () => {
  const ids = (recipe = defaultCharacter()) =>
    usedColors(recipe).map(({ id }) => id)
  assert.ok(ids().includes('onepieceTrim'))
  assert.ok(!ids().includes('wings'))
  assert.ok(!ids(randomCharacter(1, 'robot')).includes('lips'))
})
