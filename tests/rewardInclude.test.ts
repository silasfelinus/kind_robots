import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  REWARD_DETAIL_CHARACTER_LIMIT,
  REWARD_DETAIL_DREAM_LIMIT,
  REWARD_DETAIL_REACTION_LIMIT,
  rewardInclude,
} from '../server/api/rewards/selects'
import { withholdMature } from '../server/utils/matureBarrier'

const FORBIDDEN_ART_IMAGE_BLOBS = [
  'imageData',
  'thumbnailData',
  'cardData',
  'heroData',
  'iconData',
] as const

test('rewardInclude.ArtImage excludes blob columns and keeps paths', () => {
  assert.equal(typeof rewardInclude.ArtImage, 'object')
  assert.ok(rewardInclude.ArtImage && 'select' in rewardInclude.ArtImage)

  const select = rewardInclude.ArtImage.select as Record<string, unknown>

  for (const blobField of FORBIDDEN_ART_IMAGE_BLOBS) {
    assert.equal(
      select[blobField],
      undefined,
      `rewardInclude.ArtImage.select must not select ${blobField}`,
    )
  }

  for (const requiredField of [
    'id',
    'imagePath',
    'path',
    'thumbnailPath',
    'cardPath',
    'heroPath',
    'iconPath',
    'fileName',
    'fileType',
    'isMature',
  ]) {
    assert.equal(
      select[requiredField],
      true,
      `rewardInclude.ArtImage.select must select ${requiredField}`,
    )
  }
})

test('rewardInclude bounds Characters, Dreams, and Reactions', () => {
  assert.equal(rewardInclude.Characters.take, REWARD_DETAIL_CHARACTER_LIMIT)
  assert.ok(rewardInclude.Characters.take > 0)
  assert.equal(rewardInclude.Dreams.take, REWARD_DETAIL_DREAM_LIMIT)
  assert.ok(rewardInclude.Dreams.take > 0)
  assert.equal(rewardInclude.Reactions.take, REWARD_DETAIL_REACTION_LIMIT)
  assert.ok(rewardInclude.Reactions.take > 0)

  const characterSelect = rewardInclude.Characters.select as Record<
    string,
    unknown
  >
  assert.equal(characterSelect.id, true)
  assert.equal(characterSelect.name, true)
  assert.equal(characterSelect.artImageId, true)
  assert.equal(characterSelect.isMature, true)
  assert.equal(characterSelect.backstory, undefined)
  assert.equal(characterSelect.awayLines, undefined)

  const dreamSelect = rewardInclude.Dreams.select as Record<string, unknown>
  assert.equal(dreamSelect.id, true)
  assert.equal(dreamSelect.title, true)
  assert.equal(dreamSelect.artImageId, true)
  assert.equal(dreamSelect.isMature, true)
  assert.equal(dreamSelect.examples, undefined)

  const reactionSelect = rewardInclude.Reactions.select as Record<
    string,
    unknown
  >
  assert.equal(reactionSelect.id, true)
  assert.equal(reactionSelect.reactionType, true)
  assert.equal(reactionSelect.rating, true)
  assert.equal(reactionSelect.comment, true)
})

test('withholdMature scrubs mature relations from rewardInclude shapes', () => {
  const payload = {
    id: 42,
    name: 'Crystal Key',
    imagePath: '/images/rewards/item/crystal-key.webp',
    artImageId: 100,
    isMature: false,
    ArtImage: {
      id: 100,
      imagePath: '/images/art/mature.webp',
      isMature: true,
    },
    Characters: [
      { id: 1, name: 'Safe Hero', artImageId: 10, isMature: false },
      { id: 2, name: 'Mature Villain', artImageId: 11, isMature: true },
    ],
    Dreams: [
      { id: 3, title: 'Safe Dream', artImageId: 12, isMature: false },
      { id: 4, title: 'Mature Dream', artImageId: 13, isMature: true },
    ],
    Reactions: [{ id: 5, reactionType: 'LOVE', rating: 5, comment: 'Neat' }],
    User: { id: 7, username: 'tester' },
  }

  const scrubbed = withholdMature(payload, true)

  assert.equal(scrubbed.ArtImage, null)
  assert.deepEqual(
    scrubbed.Characters.map((c) => c.id),
    [1],
  )
  assert.deepEqual(
    scrubbed.Dreams.map((d) => d.id),
    [3],
  )
  assert.equal(scrubbed.Reactions.length, 1)
})
