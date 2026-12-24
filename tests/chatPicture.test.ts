import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CHAT_PICTURE_MAX_BYTES,
  parseChatPicture,
  withPicture,
} from '../utils/chatPicture'
import { pictureResponder, responderChoices } from '../utils/chatResponder'
import {
  parseStoredTextJobRequest,
  parseTextJobEnqueue,
} from '../server/utils/textJobContract'

const jpeg = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(20),
]).toString('base64')

test('only a small JPEG counts as a picture', () => {
  assert.equal(parseChatPicture(undefined), null)
  assert.deepEqual(parseChatPicture({ jpeg, isMature: false }), {
    jpeg,
    isMature: false,
  })
  const large = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff]),
    Buffer.alloc(CHAT_PICTURE_MAX_BYTES + 3),
  ]).toString('base64')
  for (const bad of [
    'text',
    { jpeg },
    { jpeg: 'iVBORw0KGgo=', isMature: false },
    { jpeg: jpeg + ' ', isMature: false },
    { jpeg: 'https://example.test/a.jpg', isMature: false },
    { jpeg: large, isMature: false },
    { jpeg, isMature: false, url: 'x' },
  ])
    assert.equal(parseChatPicture(bad), undefined)
})

test('the picture goes with the last words of the viewer', () => {
  const sent = withPicture(
    [
      { role: 'system', content: 's' },
      { role: 'user', content: 'one' },
      { role: 'assistant', content: 'two' },
      { role: 'user', content: 'three' },
    ],
    jpeg,
  )
  assert.deepEqual(
    sent.map((message) => message.images?.length ?? 0),
    [0, 0, 0, 1],
  )
})

test('a picture is answered by a model that reads pictures, or by none', () => {
  const row = (model: string, provider = 'ollama') => ({
    provider,
    model,
    label: model,
    served: provider === 'ollama',
    isMature: false,
  })
  const text = responderChoices([row('qwen3:8b'), row('abc.gguf', 'comfy')])
  assert.equal(pictureResponder('qwen3:8b', text), null)
  const both = responderChoices([row('qwen3:8b'), row('qwen3-vl:8b-instruct')])
  assert.equal(pictureResponder('qwen3:8b', both), 'qwen3-vl:8b-instruct')
  assert.equal(pictureResponder(null, both), 'qwen3-vl:8b-instruct')
})

test('nobody can name a picture in a job of their own', () => {
  const parsed = parseTextJobEnqueue(
    { provider: 'ollama', model: 'qwen3:8b', prompt: 'Hi', pictureId: 4 },
    { provider: 'ollama', models: {} },
  )
  assert.equal('pictureId' in parsed.request, false)
  const stored = JSON.stringify({ ...parsed.request, pictureId: 4 })
  assert.equal(parseStoredTextJobRequest(stored).pictureId, 4)
  assert.equal(
    parseStoredTextJobRequest(
      JSON.stringify({ ...parsed.request, pictureId: 'x' }),
    ).pictureId,
    undefined,
  )
})
