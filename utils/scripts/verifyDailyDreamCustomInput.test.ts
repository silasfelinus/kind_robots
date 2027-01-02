import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeDailyDreamPreset } from '../dailyDreamPresets'
import { normalizeDailyDreamInput } from '../dailyDreamRequest'
import { composeDailyDreamRecipeInput } from '../dailyDreamRecipeComposer'
import { readDailyDreamStoredInput } from '../dailyDreamStoredInput'

const base = {
  version: 1,
  provider: 'agent',
  pitchCount: 3,
  sharedDirection: '',
  sharedFacetIds: [],
  outputs: [
    { key: 'output-1', kind: 'Dream Vibe', direction: '', facetIds: [] },
  ],
} as const

test('Custom title and multiline concept survive draft, queue and preset parsing', () => {
  const title = 'The Paper Moon'
  const sharedDirection = 'A railway with paper lanterns.\nFloating stations.'
  const input = composeDailyDreamRecipeInput(
    normalizeDailyDreamInput({ ...base, title: '  ' + title, sharedDirection }),
  )
  assert.equal(input.title, title)
  assert.equal(input.sharedDirection, sharedDirection)
  assert.deepEqual(readDailyDreamStoredInput(input).input, input)
  const preset = normalizeDailyDreamPreset({
    input,
    name: title,
    description: sharedDirection,
    isPublic: false,
    isMature: false,
  })
  assert.equal(preset.name, title)
  assert.equal(preset.isPublic, false)
  assert.deepEqual(preset.input, input)
})

test('The title stays optional for old or untitled drafts, with a bounded length', () => {
  assert.deepEqual(
    normalizeDailyDreamInput(base),
    normalizeDailyDreamInput({ ...base, title: '  ' }),
  )
  assert.throws(
    () => normalizeDailyDreamInput({ ...base, title: 'x'.repeat(81) }),
    /at most 80/,
  )
  assert.throws(
    () => normalizeDailyDreamInput({ ...base, title: 123 }),
    /must be text/,
  )
})
