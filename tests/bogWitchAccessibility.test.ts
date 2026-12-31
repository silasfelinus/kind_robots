import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modalTabTarget } from '../utils/bogWitch/accessibility'

test('keyboard focus enters and wraps modal controls in either direction', () => {
  assert.equal(modalTabTarget(3, -1, false), 0)
  assert.equal(modalTabTarget(3, -1, true), 2)
  assert.equal(modalTabTarget(3, 2, false), 0)
  assert.equal(modalTabTarget(3, 0, true), 2)
  assert.equal(modalTabTarget(3, 1, false), undefined)
  assert.equal(modalTabTarget(3, 1, true), undefined)
  assert.equal(modalTabTarget(1, 0, true), 0)
  assert.equal(modalTabTarget(0, -1, false), -1)
})
