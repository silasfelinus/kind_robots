import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ownedPartnerMemoryScope } from '../utils/chatFriendMemory'
import { pickedResponder, responderChoices } from '../utils/chatResponder'
import { namedChatThreadKey } from '../utils/chatThreadProject'
import {
  VOICE_NOTE_MAX_TEXT,
  companionOfSlug,
  companionSystem,
  parseVoiceNote,
  voiceNoteNonce,
  voiceNoteTitle,
} from '../utils/voiceNote'

const requestId = 'e367dfe7-bd26-40d3-9905-123abc456def'
const note = {
  companion: 'serendipity',
  content: ' Add a\n fog machine ',
  requestId,
}

test('a voice note is words for one of the sisters, saved once per request', () => {
  assert.deepEqual(parseVoiceNote(note), {
    companion: 'serendipity',
    content: 'Add a fog machine',
    requestId,
  })
  for (const bad of [
    null,
    { ...note, companion: 'juniper' },
    { ...note, content: '  ' },
    { ...note, content: 'x'.repeat(VOICE_NOTE_MAX_TEXT + 1) },
    { ...note, requestId: 'again' },
    { ...note, audio: 'data:' },
  ])
    assert.equal(parseVoiceNote(bad), null)
  const key = namedChatThreadKey('BOT', 912, voiceNoteNonce(requestId))
  assert.ok(key.length <= 40)
  assert.ok(
    ownedPartnerMemoryScope(1, {
      id: 5,
      userId: 1,
      partnerKey: key,
      botId: 912,
      characterId: null,
    }),
    'a note keeps its own memory',
  )
})

test('a note is named after its first words', () => {
  assert.equal(
    voiceNoteTitle('Remind me about the fog machine. Also the lights.'),
    'Remind me about the fog machine',
  )
  assert.equal(
    voiceNoteTitle('No. The tablet should be lighter!'),
    'No. The tablet should be lighter',
  )
  const long = voiceNoteTitle(
    'I was walking through the city and thought that the lamps by the river need to be a warmer colour',
  )
  assert.ok(long.length <= 65 && long.endsWith('…') && !long.includes(' …'))
  assert.equal(voiceNoteTitle('...'), 'Voice note')
})

test('each sister speaks as herself', () => {
  assert.equal(companionOfSlug('companion-sabrina'), 'sabrina')
  assert.equal(companionOfSlug('serendipity-bot'), null)
  assert.match(companionSystem('sabrina'), /^You are Sabrina Casanova,/)
  assert.match(companionSystem('serendipity'), /^You are Serendipity,/)
})

test('only a model that runs now can be picked to answer', () => {
  const choices = responderChoices([
    {
      provider: 'ollama',
      model: 'qwen3:8b',
      label: 'qwen3:8b',
      served: true,
      isMature: false,
    },
    {
      provider: 'comfy',
      model: 'abc.gguf',
      label: 'unsloth/Inkling-2-Mini-GGUF/Inkling-2-Mini-UD-Q3_K_XL.gguf',
      served: false,
      isMature: false,
    },
  ])
  assert.deepEqual(
    choices.map(({ label, ready }) => [label, ready]),
    [
      ['qwen3:8b', true],
      ['Inkling 2 Mini 26B', false],
    ],
  )
  assert.equal(pickedResponder('qwen3:8b', choices), 'qwen3:8b')
  assert.equal(pickedResponder('abc.gguf', choices), null)
  assert.equal(pickedResponder('removed:1b', choices), null)
  assert.equal(pickedResponder(null, choices), null)
})
