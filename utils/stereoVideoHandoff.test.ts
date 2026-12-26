import assert from 'node:assert/strict'
import test from 'node:test'
import { acceptHolodeckFile } from './stereoVideoHandoff'

test('Video Gen only accepts a bounded local File from its exact initiating Holodeck and admin', () => {
  const target = {} as Window
  const image = new File(['fixture'], 'clip.png', { type: 'image/png' })
  const good = {
    origin: 'https://holodeck.kindrobots.org',
    source: target,
    data: {
      protocol: 'kindrobots:video-gen:v1',
      nonce: 'fixture',
      actor: 7,
      phase: 'file',
      media: image,
    },
  }
  assert.equal(acceptHolodeckFile(good, target, 'fixture', 7, 100), image)
  assert.equal(acceptHolodeckFile(good, target, 'fixture', 8, 100), undefined)
  assert.equal(acceptHolodeckFile(good, target, 'fixture', 7, 1), undefined)
  assert.equal(
    acceptHolodeckFile(
      { ...good, source: {} as Window },
      target,
      'fixture',
      7,
      100,
    ),
    undefined,
  )
  assert.equal(
    acceptHolodeckFile(
      { ...good, origin: 'https://example.org' },
      target,
      'fixture',
      7,
      100,
    ),
    undefined,
  )
  assert.equal(
    acceptHolodeckFile(
      { ...good, data: { ...good.data, media: 'https://example.org/private' } },
      target,
      'fixture',
      7,
      100,
    ),
    undefined,
  )
})
