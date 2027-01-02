import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  friendProfileCandidates,
  isMemberProfileId,
  publicUserListSelect,
  publicUserVisibility,
  queryPublicUserList,
  queryUsernameList,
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

test('public user list enforces visibility filter and projects only minimal public fields', async () => {
  const privateFields = [
    'name',
    'birthday',
    'city',
    'state',
    'country',
    'timezone',
    'email',
    'emailVerified',
    'showMature',
    'mana',
    'tokens',
    'earnedTokens',
    'password',
    'apiKey',
    'token',
  ]

  for (const field of privateFields) {
    assert.equal(
      field in publicUserListSelect,
      false,
      `${field} must not be selected for public user list`,
    )
  }

  const rows = [
    {
      id: 1,
      username: 'visible-member',
      designerName: 'Visible',
      avatarImage: '/avatar.webp',
      artImageId: 42,
      Role: 'USER',
      isPublic: true,
      isActive: true,
      isRestricted: false,
      name: 'Secret Full Name',
      birthday: new Date('1990-01-01T00:00:00.000Z'),
      city: 'Portland',
      state: 'OR',
      country: 'US',
      timezone: 'America/Los_Angeles',
      emailVerified: new Date('2026-01-01T00:00:00.000Z'),
      showMature: true,
      mana: 120,
      tokens: 50,
      earnedTokens: 25,
    },
    {
      id: 2,
      username: 'private-member',
      designerName: null,
      avatarImage: null,
      artImageId: null,
      Role: 'USER',
      isPublic: false,
      isActive: true,
      isRestricted: false,
    },
    {
      id: 3,
      username: 'inactive-member',
      designerName: null,
      avatarImage: null,
      artImageId: null,
      Role: 'USER',
      isPublic: true,
      isActive: false,
      isRestricted: false,
    },
    {
      id: 4,
      username: 'restricted-member',
      designerName: null,
      avatarImage: null,
      artImageId: null,
      Role: 'USER',
      isPublic: true,
      isActive: true,
      isRestricted: true,
    },
  ]

  const result = await queryPublicUserList(async ({ where, select }) => {
    assert.deepEqual(where, publicUserVisibility)
    assert.deepEqual(select, publicUserListSelect)
    const keys = Object.keys(select) as Array<keyof typeof select>
    return rows
      .filter(
        (row) =>
          row.isPublic === where.isPublic &&
          row.isActive === where.isActive &&
          row.isRestricted === where.isRestricted,
      )
      .map((row) =>
        Object.fromEntries(
          keys.map((key) => [key, (row as Record<string, unknown>)[key]]),
        ),
      )
  })

  assert.deepEqual(result, [
    {
      id: 1,
      username: 'visible-member',
      designerName: 'Visible',
      avatarImage: '/avatar.webp',
      artImageId: 42,
      Role: 'USER',
    },
  ])
})

test('username list queries only username without loading profile rows', async () => {
  let capturedArgs: { select: { username: true } } | undefined
  const usernames = await queryUsernameList(async (args) => {
    capturedArgs = args
    return [
      { username: 'alpha' },
      { username: '' },
      { username: null },
      { username: 'beta' },
    ]
  })

  assert.deepEqual(capturedArgs, { select: { username: true } })
  assert.deepEqual(usernames, ['alpha', 'beta'])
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
