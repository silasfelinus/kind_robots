import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isChatDeleteSwipe } from '../utils/chatDeleteSwipe'

test('only a deliberate left swipe opens the delete prompt', () => {
  assert.equal(isChatDeleteSwipe(-65, 20), true)
  assert.equal(isChatDeleteSwipe(-64, 0), true)
  for (const [dx, dy] of [
    [0, 0],
    [-63, 0],
    [100, 2],
    [-68, 67],
    [-70, 120],
  ])
    assert.equal(isChatDeleteSwipe(dx!, dy!), false)
})
