import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reviewedOllamaEntry } from '../server/utils/ollamaRegistryDiscovery'
import { pictureResponder, responderChoices } from '../utils/chatResponder'
import { REVIEWED_OLLAMA_TAGS } from '../utils/languageModelDiscovery'

test('the reviewed Ollama picker offers three picture models', () => {
  const vision = REVIEWED_OLLAMA_TAGS.filter(({ label }) =>
    label.includes('Reads pictures'),
  )
  assert.deepEqual(
    vision.map(({ tag }) => tag),
    ['qwen3-vl:2b-instruct', 'qwen3-vl:4b-instruct', 'qwen3-vl:8b-instruct'],
  )
  for (const { tag } of vision) {
    assert.equal(reviewedOllamaEntry(tag).licenseId, 'apache-2.0')
  }
  assert.throws(() => reviewedOllamaEntry('qwen3-vl:70b'), /reviewed/)
})

test('a listed picture model is not used until Ollama can serve it', () => {
  for (const model of ['qwen3-vl:2b-instruct', 'qwen3-vl:4b-instruct']) {
    const row = { model, label: model, provider: 'ollama', isMature: false }
    assert.equal(
      pictureResponder(model, responderChoices([{ ...row, served: false }])),
      null,
    )
    assert.equal(
      pictureResponder(model, responderChoices([{ ...row, served: true }])),
      model,
    )
  }
})
