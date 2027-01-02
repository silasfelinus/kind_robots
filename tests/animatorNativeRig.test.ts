import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { debbieNativeClips } from '../utils/animatorNativeRig.ts'
import { readPinnedModel } from '../server/utils/pinnedDebbieRig.ts'

test('Debbie exposes only the native clips reported by the loaded asset', () => {
  assert.deepEqual(
    debbieNativeClips(['SwimForward', 'Idle', 'Unknown', 'TrapezeCatch']),
    [
      { name: 'Idle', label: 'Idle' },
      { name: 'SwimForward', label: 'Swim' },
      { name: 'TrapezeCatch', label: 'Trapeze catch' },
    ],
  )
  assert.deepEqual(debbieNativeClips([]), [])
})

test('the same-origin asset relay accepts the exact bounded pinned response only', async () => {
  const bytes = Buffer.from('approved bytes')
  const expected = {
    size: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  }
  assert.deepEqual(await readPinnedModel(new Response(bytes), expected), bytes)
  await assert.rejects(
    readPinnedModel(new Response('too'), expected),
    /approved release/,
  )
  await assert.rejects(
    readPinnedModel(new Response('changed bytes!'), expected),
    /approved release/,
  )
  await assert.rejects(
    readPinnedModel(new Response('unexpected append beyond cap'), expected),
    /pinned size/,
  )
  await assert.rejects(
    readPinnedModel(new Response(null, { status: 404 }), expected),
    /unavailable/,
  )
})
