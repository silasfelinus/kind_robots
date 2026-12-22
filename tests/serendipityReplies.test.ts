import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanReply } from '../utils/chatFriend'
import { replyParts } from '../utils/chatFriendEncounter'
import { companionCards } from '../utils/chatFriendPartners'
import type { CharacterVoiceProfile } from '../utils/characterVoiceProfile'
import { withoutReasoning } from '../utils/replyReasoning'
import {
  chatModelChoices,
  replyTokenBudget,
} from '../utils/serendipityChatPreset'
import {
  replyVoiceFor,
  replyVoicePreference,
} from '../utils/serendipityReplySpeech'

const LEAKED =
  'Okay, the user said "hello". I need to respond as Serendipity. Let me think about how to be friendly.\n\nI should reply warmly.\n\n"Hello! I\'m Serendipity, your friendly, imaginative helper."\n\nWait, does that make any claims?'

test('reasoning never reaches a reply', () => {
  assert.equal(withoutReasoning(LEAKED), '')
  assert.equal(cleanReply(LEAKED).content, '')
  assert.deepEqual(
    replyParts(LEAKED, { origin: 'DIRECT', scene: null }).parts,
    [],
  )
  assert.equal(
    withoutReasoning(LEAKED + '\n</think>\n\nHello!').trim(),
    'Hello!',
  )
  assert.equal(withoutReasoning('<think>quietly</think>Hi there'), 'Hi there')
  assert.equal(withoutReasoning('<think>cut off before the end'), '')
  assert.equal(
    withoutReasoning('We need to respond as Sabrina, staying dry.'),
    '',
  )
})

test('ordinary replies are left alone', () => {
  for (const line of [
    'Hello! 👋 I’m Serendipity. How can I make your day brighter?',
    'Let me think about that. Purple, definitely purple.',
    'I need to answer the door, one second!',
    'Okay, so the user manual says to hold the button for five seconds.',
    'I should reply to that letter before the moon does.',
  ])
    assert.equal(withoutReasoning(line), line)
})

test('chat avoids the thinking-only model when another is registered', () => {
  const model = (name: string, isMature = false) => ({
    model: name,
    provider: 'ollama',
    isMature,
  })
  const order = [undefined, 'qwen3:4b', 'qwen3:8b', 'qwen3:4b']
  const both = [model('qwen3:4b'), model('qwen3:8b')]
  assert.equal(chatModelChoices(both, false, order).standard, 'qwen3:8b')
  assert.equal(
    chatModelChoices([model('qwen3:4b')], false, order).standard,
    'qwen3:4b',
  )
  assert.equal(
    chatModelChoices([model('qwen3:8b', true)], false, order).standard,
    null,
  )
  assert.equal(replyTokenBudget('qwen3:8b', 256), 256)
  assert.ok(replyTokenBudget('qwen3:4b', 256) > 1000)
})

const saved = (
  engine: CharacterVoiceProfile['engine'],
  id = 'serendipity',
): CharacterVoiceProfile => ({
  version: 1,
  revision: 4,
  subject: { kind: 'assistant', id },
  displayName: 'Serendipity',
  engine,
  instructions: '',
  language: 'en',
  rate: 1.1,
  pitch: 1,
})

test('a reply is spoken in the saved voice with nothing picked first', () => {
  const sky = saved({ kind: 'kokoro', voiceId: 'af_sky' })
  const nothing = replyVoicePreference(null)
  const spoken = { kind: 'kokoro', voiceId: 'af_sky', rate: 1.1 }
  assert.deepEqual(replyVoiceFor(nothing, sky, [], 'serendipity'), spoken)
  const older = replyVoicePreference({ enabled: true, voiceId: 'David' })
  assert.deepEqual(
    replyVoiceFor(older, sky, [{ id: 'David' }], 'serendipity'),
    spoken,
  )
  const picked = replyVoicePreference({ voiceId: 'David', override: true })
  assert.equal(
    replyVoiceFor(picked, sky, [{ id: 'David' }], 'serendipity').kind,
    'device',
  )
  assert.deepEqual(replyVoiceFor(picked, sky, [], 'serendipity'), spoken)
  assert.equal(
    replyVoiceFor(nothing, null, [], 'serendipity').voiceId,
    'af_heart',
  )
  assert.equal(replyVoicePreference({ enabled: true }).enabled, true)
})

test('Sabrina is offered only with the mature setting', () => {
  const names = (mature: boolean) =>
    companionCards({ serendipity: 'blob:a' }, mature).map((card) => card.name)
  assert.deepEqual(names(false), ['Serendipity'])
  assert.deepEqual(names(true), ['Serendipity', 'Sabrina Casanova'])
})
