import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  createToolHealthTracker,
  TOOL_HEALTH_STALE_MS,
  toolHealthKey,
  toolHealthMessage,
  toolConnectionLabel,
} from '../utils/serendipityToolHealth'

test('configuration presence is not a successful connection', () => {
  const tracker = createToolHealthTracker()
  assert.equal(tracker.read('a', 0, true).state, 'never_checked')
  assert.equal(tracker.read('a', 0, false).state, 'unconfigured')
  assert.equal(tracker.read('a', 0, null).lastSuccessfulAt, null)
})

test('failure, degradation and recovery preserve the last full success', () => {
  const tracker = createToolHealthTracker()
  tracker.finish(tracker.begin('a'), 'ok', 10)
  tracker.finish(tracker.begin('a'), 'unauthorized', 20)
  assert.equal(tracker.read('a', 20, true).state, 'unauthorized')
  assert.equal(
    tracker.read('a', 20, true).lastSuccessfulAt,
    new Date(10).toISOString(),
  )
  tracker.finish(tracker.begin('a'), 'degraded', 30)
  assert.equal(tracker.read('a', 30, true).state, 'degraded')
  tracker.finish(tracker.begin('a'), 'ok', 40)
  const stale = tracker.read('a', 40 + TOOL_HEALTH_STALE_MS, true)
  assert.equal(stale.stale, true)
  assert.match(toolHealthMessage(stale), /stale/)
  assert.equal(tracker.read('a', 40, false).state, 'unconfigured')
})

test('older in-flight checks cannot overwrite a newer result', () => {
  const tracker = createToolHealthTracker()
  const old = tracker.begin('a')
  tracker.finish(tracker.begin('a'), 'unavailable', 20)
  tracker.finish(old, 'ok', 30)
  assert.equal(tracker.read('a', 30, true).state, 'unavailable')
  assert.equal(tracker.read('a', 30, true).lastSuccessfulAt, null)
})

test('observations are bounded and scoped by account and role', () => {
  const tracker = createToolHealthTracker(2)
  const admin = toolHealthKey({ userId: 10, isAdmin: true }, 'plex')
  const family = toolHealthKey({ userId: 10, isAdmin: false }, 'plex')
  const other = toolHealthKey({ userId: 11, isAdmin: true }, 'plex')
  tracker.finish(tracker.begin(admin), 'ok', 10)
  assert.equal(tracker.read(family, 10, true).state, 'never_checked')
  assert.equal(tracker.read(other, 10, true).state, 'never_checked')
  tracker.finish(tracker.begin(family), 'unavailable', 20)
  tracker.finish(tracker.begin(other), 'ok', 30)
  assert.equal(tracker.read(admin, 30, true).state, 'never_checked')
})

test('connection labels distinguish stale, missing, failed and unchecked', () => {
  const tracker = createToolHealthTracker()
  assert.equal(
    toolConnectionLabel(tracker.read('a', 0, true), 0),
    'Never checked',
  )
  assert.equal(
    toolConnectionLabel(tracker.read('a', 0, false), 0),
    'Not configured',
  )
  tracker.finish(tracker.begin('a'), 'ok', 1000)
  const working = tracker.read('a', 1000, true)
  assert.equal(toolConnectionLabel(working, 1000), 'Last read succeeded')
  assert.equal(
    toolConnectionLabel(working, 1000 + TOOL_HEALTH_STALE_MS),
    'Stale — check again',
  )
  tracker.finish(tracker.begin('a'), 'unauthorized', 2000)
  assert.equal(
    toolConnectionLabel(tracker.read('a', 2000, true), 2000),
    'Authorization refused',
  )
  tracker.finish(tracker.begin('a'), 'unavailable', 3000)
  assert.equal(
    toolConnectionLabel(tracker.read('a', 3000, true), 3000),
    'Unavailable',
  )
})
