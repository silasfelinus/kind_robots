import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawingAsk } from '../utils/chatDrawing'
import {
  applyChatArtPhrases,
  emptyChatArtSettings,
  orderedChatArtLoras,
  parseChatArtSettings,
  splitChatArtModel,
} from '../utils/chatArtPreferences'

test('pictured explicit Krea selection survives ordinary drawing intent parsing', () => {
  const model = splitChatArtModel(
    'Can you draw me a picture of a fox woman? Krea2?',
  )
  assert.equal(model.model, 'krea2')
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
