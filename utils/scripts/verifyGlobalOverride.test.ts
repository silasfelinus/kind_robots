import assert from 'node:assert/strict'
import {
  activeOverride,
  effectiveOverride,
  parseOverridePreset,
  previewOverride,
  simulateOverride,
  type OverrideState,
} from '../globalOverride'

const now = 100_000
const owner = { id: 7, isAdmin: true }
const initial: OverrideState = { revision: 0, active: null }
const personal = { muteAudio: false, reduceMotion: true }
const preset = {
  name: 'Quiet hour',
  audience: 'site-wide',
  durationMinutes: 10,
  message: 'Quiet mode',
  settings: { muteAudio: true },
}
const apply = {
  kind: 'apply' as const,
  preset,
  confirmed: true,
  expectedRevision: 0,
}
assert.equal(previewOverride(preset, now).expiresAt, now + 600_000)
const result = simulateOverride(initial, apply, owner, 7, now)
assert.equal(result.audit.simulated, true)
assert.equal(result.audit.actorId, 7)
assert.equal(result.state.revision, 1)
assert.deepEqual(effectiveOverride(personal, result.state, now, true), {
  muteAudio: true,
  reduceMotion: true,
})
assert.deepEqual(
  effectiveOverride(personal, result.state, now, false),
  personal,
)
assert.deepEqual(
  effectiveOverride(personal, result.state, now + 600_000, true),
  personal,
)
assert.equal(activeOverride(result.state, now - 1), null)
assert.deepEqual(initial, { revision: 0, active: null })
assert.deepEqual(personal, { muteAudio: false, reduceMotion: true })
assert.throws(() =>
  simulateOverride(initial, apply, { id: 8, isAdmin: true }, 7, now),
)
assert.throws(() =>
  simulateOverride(initial, apply, { id: 7, isAdmin: false }, 7, now),
)
assert.throws(() =>
  simulateOverride(initial, { ...apply, confirmed: false }, owner, 7, now),
)
assert.throws(() => simulateOverride(result.state, apply, owner, 7, now))
assert.throws(() =>
  simulateOverride(
    result.state,
    { ...apply, expectedRevision: 1 },
    owner,
    7,
    now,
  ),
)
const restored = simulateOverride(
  result.state,
  { kind: 'restore', confirmed: true, expectedRevision: 1 },
  owner,
  7,
  now + 1000,
)
assert.equal(restored.state.active, null)
assert.equal(restored.state.revision, 2)
assert.deepEqual(
  effectiveOverride(personal, restored.state, now + 1000, true),
  personal,
)
for (const bad of [
  { ...preset, durationMinutes: 0 },
  { ...preset, durationMinutes: 61 },
  { ...preset, durationMinutes: 1.5 },
  { ...preset, audience: 'everyone?' },
  { ...preset, settings: { muteAudio: false } },
  { ...preset, settings: { showMature: true } },
  { ...preset, settings: { reduceMotion: true, admin: true } },
  { ...preset, settings: JSON.parse('{"__proto__":{"admin":true}}') },
  { ...preset, message: '', settings: {} },
  { ...preset, message: 'x'.repeat(241) },
])
  assert.throws(() => parseOverridePreset(bad))
console.log('Simulated global override contract: ok')
