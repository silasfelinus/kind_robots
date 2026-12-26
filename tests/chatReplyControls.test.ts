import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chatReplyTokens,
  parseChatReplyControls,
} from '../utils/chatReplyControls'
import { replyTokenBudget } from '../utils/serendipityChatPreset'
import { VOICE_NOTE_ORIGIN } from '../utils/voiceNote'
import { pickedResponder } from '../utils/chatResponder'

test('model and token edits are independent, bounded, and can be reset', () => {
  assert.deepEqual(parseChatReplyControls({ responder: 'qwen3:8b' }), {
    responder: 'qwen3:8b',
  })
  assert.deepEqual(parseChatReplyControls({ replyTokens: 900 }), {
    replyTokens: 900,
  })
  assert.deepEqual(
    parseChatReplyControls({ responder: null, replyTokens: null }),
    { responder: null, replyTokens: null },
  )
  assert.deepEqual(parseChatReplyControls({ replyTokens: 2048 }), {
    replyTokens: 2048,
  })
  for (const bad of [
    null,
    [],
    {},
    { replyTokens: 31 },
    { replyTokens: 2049 },
    { replyTokens: 34.5 },
    { replyTokens: '900' },
    { replyTokens: Infinity },
    { provider: 'openai', responder: 'qwen3:8b' },
    { responder: 'https://not-local.example/model' },
    { responder: '' },
  ])
    assert.equal(parseChatReplyControls(bad), null)
})

test('a persisted reply cap reaches the local request while missing values preserve old behavior', () => {
  assert.equal(chatReplyTokens(null), 220)
  assert.equal(chatReplyTokens(undefined, VOICE_NOTE_ORIGIN), 500)
  assert.equal(chatReplyTokens(2049), 220)
  assert.equal(replyTokenBudget('qwen3:8b', chatReplyTokens(900)), 900)
  assert.equal(replyTokenBudget('qwen3:4b', chatReplyTokens(2048)), 3584)
})

test('a saved model that is no longer served cannot become a local override', () => {
  const ready = {
    model: 'qwen3:8b',
    label: 'Qwen',
    ready: true,
    pictures: false,
    isMature: false,
  }
  assert.equal(pickedResponder(ready.model, [ready]), ready.model)
  assert.equal(pickedResponder(ready.model, [{ ...ready, ready: false }]), null)
  assert.equal(pickedResponder('unregistered:latest', [ready]), null)
})
