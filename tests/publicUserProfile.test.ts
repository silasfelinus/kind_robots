import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  friendProfileCandidates,
  isMemberProfileId,
  publicUserVisibility,
} from '../server/utils/publicUserVisibility'

test('only real and explicitly public, active, unrestricted members can have public profiles', () => {
  assert.deepEqual(publicUserVisibility, {
    isPublic: true,
    isActive: true,
    isRestricted: false,
  })
  for (const id of [0, -1, NaN, 1.5, 10, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(isMemberProfileId(id), false)
  }
  assert.equal(isMemberProfileId(11), true)
})

test('friend profile lookup excludes pending, declined, blocked, unrelated, and guest accounts', () => {
  const row = (
    userId: number,
    relatedUserId: number,
    type = 'FRIEND',
    status = 'ACCEPTED',
  ) => ({
    userId,
    relatedUserId,
    type,
    status,
  })
  const relations = [
    row(1, 2),
    row(1, 2),
    row(1, 3, 'FRIEND', 'PENDING'),
    row(1, 4, 'FRIEND', 'DECLINED'),
    row(1, 5),
    row(5, 1, 'BLOCK'),
    row(1, 6),
    row(1, 6, 'BLOCK'),
    row(1, 7, 'PARENT'),
    row(1, 10),
    row(8, 9),
    row(11, 1),
    row(1, 1),
  ]
  assert.deepEqual(friendProfileCandidates(1, relations), [2])
  assert.deepEqual(friendProfileCandidates(10, relations), [])
})
