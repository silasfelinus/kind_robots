import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import {
  debbieNativeClips,
  requestDebbieNativeRig,
} from '../utils/animatorNativeRig.ts'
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

test('admin credentials go only to the exact same-origin route with redirects refused', async () => {
  const request: typeof fetch = async (url, options) => {
    assert.equal(url, '/api/art/meshes/built-in/debbie-v1.glb')
    assert.equal(options?.redirect, 'error')
    assert.equal(
      new Headers(options?.headers).get('Authorization'),
      'Bearer sample',
    )
    return new Response('buffer', {
      headers: { 'Content-Type': 'model/gltf-binary' },
    })
  }
  assert.equal(
    Buffer.from(await requestDebbieNativeRig('sample', request)).toString(),
    'buffer',
  )
  await assert.rejects(
    requestDebbieNativeRig('', request),
    /administrator session/,
  )
  await assert.rejects(
    requestDebbieNativeRig('sample', async () => new Response('HTML')),
    /unavailable/,
  )
})
