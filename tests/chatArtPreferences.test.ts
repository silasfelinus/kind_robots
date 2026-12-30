import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawingAsk } from '../utils/chatDrawing'
import {
  applyChatArtPhrases,
  composeChatArtPayload,
  ChatArtCheckpointUnavailable,
  emptyChatArtSettings,
  orderedChatArtLoras,
  parseChatArtSettings,
  splitChatArtModel,
} from '../utils/chatArtPreferences'

import {
  DEFAULT_PRIVATE_VIDEO_PRESET,
  privateVideoInput,
} from '../utils/serendipityVideo'

test('legacy image settings keep the original clip default and reject unsupported presets', () => {
  const legacy = { enabled: false, checkpointId: null, phrases: [], loras: [] }
  assert.equal(parseChatArtSettings(legacy)?.videoPresetId, null)
  assert.equal(DEFAULT_PRIVATE_VIDEO_PRESET, 'wan-startup-webm')
  assert.equal(
    parseChatArtSettings({ ...legacy, videoPresetId: 'ltx-full-quality' }),
    null,
  )
  const settings = parseChatArtSettings({
    ...legacy,
    videoPresetId: 'wan-startup-webp',
  })
  assert.equal(settings?.videoPresetId, 'wan-startup-webp')
  const input = privateVideoInput({
    requestKey: 'serendipity-video:00000000-0000-0000-0000-000000000000',
    promptString: 'Slow tide',
    presetId: settings?.videoPresetId,
    firstImageBase64: '',
    isMature: false,
  })
  assert.equal(input.outputFormat, 'webp')
  assert.equal(input.isPublic, false)
  assert.equal(input.isMature, false)
  assert.equal(input.engine, 'wan')
  assert.equal(input.durationSeconds, 2.5)
})

test('pictured explicit Krea selection survives ordinary drawing intent parsing', () => {
  const model = splitChatArtModel(
    'Can you draw me a picture of a fox woman? Krea2?',
  )
  assert.equal(model.model, 'krea2')
  const mid = splitChatArtModel(
    'Can you draw me a picture of a fox woman? Krea2? In a garden?',
  )
  assert.equal(mid.model, 'krea2')
  assert.deepEqual(drawingAsk(mid.subject), {
    kind: 'draw',
    subject: 'a fox woman. In a garden',
  })
  assert.equal(splitChatArtModel('What can you do? Krea2?').model, null)
  assert.equal(
    splitChatArtModel('Draw a fox. A sign that says Krea2? In a garden.').model,
    null,
  )
  assert.deepEqual(drawingAsk(model.subject), {
    kind: 'draw',
    subject: 'a fox woman',
  })
  assert.equal(
    splitChatArtModel('Draw a mascot talking about Krea2').model,
    null,
  )
  assert.equal(
    splitChatArtModel('Draw a forest using checkpoint Forest Draft').model,
    'Forest Draft',
  )
})

test('only enabled settings affect bounded ordered art input', () => {
  const settings = parseChatArtSettings({
    enabled: true,
    checkpointId: 37,
    phrases: [
      { text: 'ink', enabled: true, placement: 'after' },
      { text: 'night', enabled: true, placement: 'before' },
      { text: 'skipped', enabled: false, placement: 'before' },
    ],
    loras: [
      { id: 3, enabled: true, placement: 'after' },
      { id: 4, enabled: true, placement: 'before' },
    ],
  })
  assert.ok(settings)
  assert.equal(applyChatArtPhrases('fox', settings), 'night. fox. ink')
  assert.deepEqual(orderedChatArtLoras(settings), [4, 3])
  assert.equal(applyChatArtPhrases('fox', emptyChatArtSettings()), 'fox')
  assert.equal(
    parseChatArtSettings({
      ...settings,
      loras: [...settings.loras, settings.loras[0]],
    }),
    null,
  )
  assert.equal(
    parseChatArtSettings({
      ...settings,
      phrases: [
        { text: '<lora:unsafe:1>', enabled: true, placement: 'before' },
      ],
    }),
    null,
  )
})

test('saved and explicit checkpoints use only their compatible structured LoRAs', () => {
  const settings = parseChatArtSettings({
    enabled: true,
    checkpointId: 37,
    phrases: [{ text: 'silver ink', enabled: true, placement: 'after' }],
    loras: [
      { id: 51, enabled: true, placement: 'before' },
      { id: 52, enabled: true, placement: 'after' },
    ],
  })
  assert.ok(settings)
  const inventory = {
    checkpoints: [
      { id: 37, label: 'Forest Draft', file: 'sdxl/forest.safetensors' },
    ],
    loras: [
      { id: 51, checkpointIds: [37] },
      { id: 52, checkpointIds: [null] },
    ],
  }
  const saved = composeChatArtPayload('fox', null, settings, inventory)
  assert.equal(saved.engine, 'comfy')
  assert.equal(saved.checkpoint, 'sdxl/forest.safetensors')
  assert.equal(saved.promptString, 'fox. silver ink')
  assert.deepEqual(saved.loras, [{ resourceId: 51 }])
  const explicit = composeChatArtPayload('fox', 'krea2', settings, inventory)
  assert.equal(explicit.engine, 'krea2')
  assert.equal(explicit.checkpoint, undefined)
  assert.deepEqual(explicit.loras, [{ resourceId: 52 }])
  assert.equal(explicit.skippedLoras, true)
  assert.throws(
    () => composeChatArtPayload('fox', 'missing', settings, inventory),
    ChatArtCheckpointUnavailable,
  )
})
