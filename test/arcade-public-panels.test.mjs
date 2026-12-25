import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ARCADE_EXTERIOR_ART,
  arcadeExteriorPanelId,
} from '../server/utils/arcadeExteriorArt.ts'

test('only issued cabinet panels resolve by exact game and side', () => {
  assert.equal(arcadeExteriorPanelId('dune-digger-dash', 'left'), 291185)
  assert.equal(arcadeExteriorPanelId('dune-digger-dash', 'right'), 291186)
  assert.equal(arcadeExteriorPanelId('space-princess', 'right'), 291296)
  assert.equal(
    arcadeExteriorPanelId('prefix-dune-digger-dash', 'left'),
    undefined,
  )
  assert.equal(arcadeExteriorPanelId('dune-digger-dash', '291185'), undefined)
  assert.equal(arcadeExteriorPanelId('__proto__', 'left'), undefined)
  assert.equal(
    arcadeExteriorPanelId('dune-digger-dash', '__proto__'),
    undefined,
  )
  assert.equal(arcadeExteriorPanelId(undefined, 'left'), undefined)
  const ids = Object.values(ARCADE_EXTERIOR_ART).flatMap(({ left, right }) => [
    left,
    right,
  ])
  assert.equal(ids.length, 78)
  assert.equal(new Set(ids).size, 78)
})
