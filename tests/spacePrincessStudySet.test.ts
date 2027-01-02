import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spacePrincessStudySet } from '../server/utils/spacePrincessStudySet'

test('the private study inventory has 100 round-one and 60 round-two render receipts', () => {
  const all = [1, 2].flatMap((roundNumber) => {
    const round = roundNumber as 1 | 2
    const groups = spacePrincessStudySet(round, '').available
    const cells = groups.flatMap(
      ({ key }) => spacePrincessStudySet(round, key).cells,
    )
    assert.equal(groups.length, round === 1 ? 4 : 12)
    assert.equal(cells.length, round === 1 ? 100 : 60)
    assert.ok(cells.every(({ checkpoint }) => checkpoint))
    return cells
  })
  assert.equal(new Set(all.map(({ imageId }) => imageId)).size, 160)
})

test('the default is the five exact Pearl Seahorse finalists, not a user-selected image id', () => {
  const result = spacePrincessStudySet(2, '../../291798')
  assert.equal(result.selected.label, 'Pearl Seahorse boss')
  assert.deepEqual(
    result.cells.map(({ imageId }) => imageId),
    [291972, 291973, 291974, 291975, 291976],
  )
  assert.ok(
    result.cells.every(({ checkpoint }) => checkpoint === 'Krea 2 Turbo'),
  )
  assert.equal(spacePrincessStudySet(1, 'boss-front').cells.length, 25)
})
