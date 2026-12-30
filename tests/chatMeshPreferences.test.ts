import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chatMeshAvailability,
  chatMeshSubmission,
  parseChatMeshDraft,
} from '../utils/chatMeshPreferences'
import { meshReferenceUsable } from '../utils/mesh3dArtJob'

const key = 'chat-mesh:00000000-0000-4000-8000-000000000001'
const now = Date.parse('2026-12-30Z')
const basic = { lastSeenAt: new Date(now - 1000), meshReady: true }
test('a fresh preflight and enabled private delivery are both required', () => {
  assert.deepEqual(chatMeshAvailability(false, [basic], now), {
    profiles: [],
    state: 'closed',
  })
  assert.deepEqual(
    chatMeshAvailability(
      true,
      [{ ...basic, lastSeenAt: new Date(now - 121_000) }],
      now,
    ),
    { profiles: [], state: 'waiting' },
  )
  assert.deepEqual(
    chatMeshAvailability(
      true,
      [{ ...basic, meshReady: false, meshColourReady: true }],
      now,
    ),
    { profiles: [], state: 'waiting' },
  )
  assert.deepEqual(chatMeshAvailability(true, [basic], now), {
    profiles: ['mv-turbo'],
    state: 'ready',
  })
  assert.deepEqual(
    chatMeshAvailability(true, [{ ...basic, meshColourReady: true }], now),
    { profiles: ['mv-turbo', 'trellis2'], state: 'ready' },
  )
})
test('only approved profiles and an existing ArtImage ID reach the versioned queue contract', () => {
  assert.equal(
    parseChatMeshDraft({
      requestKey: key,
      referenceArtImageId: 91,
      profile: 'v2.1',
    }),
    null,
  )
  assert.equal(
    parseChatMeshDraft({
      requestKey: key,
      referenceArtImageId: 91,
      profile: 'mv-turbo',
      isPublic: true,
    }),
    null,
  )
  assert.equal(
    parseChatMeshDraft({
      requestKey: key,
      referenceArtImageId: -1,
      profile: null,
    }),
    null,
  )
  const draft = parseChatMeshDraft({
    requestKey: key,
    referenceArtImageId: 91,
    profile: null,
  })!
  assert.equal(chatMeshSubmission(draft, null, ['mv-turbo'], 7), null)
  assert.equal(chatMeshSubmission(draft, 'trellis2', ['mv-turbo'], 7), null)
  assert.equal(
    chatMeshSubmission(draft, 'trellis2', ['mv-turbo', 'trellis2'], 7)?.payload
      .mesh3d.profile,
    'trellis2',
  )
  assert.deepEqual(
    chatMeshSubmission(
      { ...draft, profile: 'mv-turbo' },
      'trellis2',
      ['mv-turbo', 'trellis2'],
      7,
    ),
    {
      requestKey: key,
      priority: 0,
      payload: {
        media: 'mesh-3d',
        mesh3d: {
          schemaVersion: 1,
          profile: 'mv-turbo',
          referenceArtImageId: 91,
          seed: 7,
        },
      },
    },
  )
})
test('browser queue only accepts owned, active, age-eligible still images', () => {
  const person = { id: 7, isActive: true, showMature: false }
  const image = {
    userId: 7,
    isActive: true,
    isPublic: false,
    isMature: false,
    fileType: 'PNG',
  }
  assert.equal(meshReferenceUsable(image, person, true), true)
  assert.equal(
    meshReferenceUsable({ ...image, userId: 8, isPublic: true }, person, true),
    false,
  )
  assert.equal(
    meshReferenceUsable({ ...image, userId: 8, isPublic: true }, person),
    true,
    'old machine path still accepts eligible public images',
  )
  assert.equal(
    meshReferenceUsable({ ...image, isActive: false }, person, true),
    false,
  )
  assert.equal(
    meshReferenceUsable({ ...image, isMature: true }, person, true),
    false,
  )
  assert.equal(
    meshReferenceUsable({ ...image, fileType: 'mp4' }, person, true),
    false,
  )
})
