import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MATURE_FLAGGED_TARGETS,
  MATURE_FLAGGED_TARGET_FIELDS,
  REACTION_USER_SELECT,
  buildMatureReactionExclusionWhere,
  canViewChatRowReactions,
  isMatureTargetHiddenFromViewer,
  type ChatReactionTargetRow,
} from '../server/utils/reactionPrivacy'
import {
  assertReactionContentTargetAccessible,
} from '../server/api/reactions/access'

test('REACTION_USER_SELECT exposes only minimal public reactor fields', () => {
  assert.deepEqual(Object.keys(REACTION_USER_SELECT).sort(), [
    'avatarImage',
    'id',
    'username',
  ])
  for (const forbidden of [
    'password',
    'apiKey',
    'token',
    'email',
    'googleEmail',
    'googleId',
    'phone',
    'address1',
    'address2',
    'birthday',
    'name',
    'Role',
    'isPublic',
    'stripeCustomerId',
    'brevoContactId',
  ]) {
    assert.equal(forbidden in REACTION_USER_SELECT, false)
  }
})

test(
  'MATURE_FLAGGED_TARGETS covers all 12 mature-flaggable reaction models',
  () => {
  const expectedTargets = [
    'artImage',
    'artCollection',
    'bot',
    'character',
    'chat',
    'dream',
    'facet',
    'project',
    'prompt',
    'resource',
    'reward',
    'scenario',
  ]
  for (const target of expectedTargets) {
    assert.equal(MATURE_FLAGGED_TARGETS.has(target), true, `missing ${target}`)
  }
  for (const target of expectedTargets.filter((name) => name !== 'chat')) {
    assert.equal(
      MATURE_FLAGGED_TARGET_FIELDS.has(`${target}Id`),
      true,
      `missing ${target}Id`,
    )
  }
})

test(
  'isMatureTargetHiddenFromViewer enforces child barrier and adult opt-out with own-row carve-out',
  () => {
  const matureRow = { isMature: true, userId: 7, recipientId: 9 }
  const safeRow = { isMature: false, userId: 7, recipientId: 9 }

  assert.equal(
    isMatureTargetHiddenFromViewer(safeRow, {
      userId: null,
      isAdmin: false,
      maturityRestricted: true,
      showMature: false,
    }),
    false,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(matureRow, {
      userId: null,
      isAdmin: false,
      maturityRestricted: true,
      showMature: false,
    }),
    true,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(matureRow, {
      userId: 7,
      isAdmin: true,
      maturityRestricted: true,
      showMature: true,
    }),
    true,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(matureRow, {
      userId: 42,
      isAdmin: true,
      maturityRestricted: false,
      showMature: false,
    }),
    true,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(matureRow, {
      userId: 7,
      isAdmin: false,
      maturityRestricted: false,
      showMature: false,
    }),
    false,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(
      matureRow,
      {
        userId: 9,
        isAdmin: false,
        maturityRestricted: false,
        showMature: false,
      },
      true,
    ),
    false,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(
      matureRow,
      {
        userId: 9,
        isAdmin: false,
        maturityRestricted: false,
        showMature: false,
      },
      false,
    ),
    true,
  )

  assert.equal(
    isMatureTargetHiddenFromViewer(matureRow, {
      userId: 42,
      isAdmin: false,
      maturityRestricted: false,
      showMature: true,
    }),
    false,
  )
})

test(
  'canViewChatRowReactions enforces private participant, active, and maturity boundaries',
  () => {
  const privateChat: ChatReactionTargetRow = {
    id: 1,
    userId: 10,
    recipientId: 20,
    isPublic: false,
    isMature: false,
    isActive: true,
  }
  const publicChat: ChatReactionTargetRow = {
    ...privateChat,
    isPublic: true,
  }
  const inactiveChat: ChatReactionTargetRow = {
    ...publicChat,
    isActive: false,
  }
  const maturePublicChat: ChatReactionTargetRow = {
    ...publicChat,
    isMature: true,
  }

  const anon = {
    userId: null,
    isAdmin: false,
    maturityRestricted: true,
    showMature: false,
  }
  const outsider = {
    userId: 99,
    isAdmin: false,
    maturityRestricted: false,
    showMature: false,
  }
  const sender = {
    userId: 10,
    isAdmin: false,
    maturityRestricted: false,
    showMature: false,
  }
  const recipient = {
    userId: 20,
    isAdmin: false,
    maturityRestricted: false,
    showMature: false,
  }
  const optedInOutsider = {
    userId: 99,
    isAdmin: false,
    maturityRestricted: false,
    showMature: true,
  }
  const childAdminParticipant = {
    userId: 10,
    isAdmin: true,
    maturityRestricted: true,
    showMature: false,
  }
  const adultAdminNoMature = {
    userId: 1,
    isAdmin: true,
    maturityRestricted: false,
    showMature: false,
  }

  assert.equal(canViewChatRowReactions(null, adultAdminNoMature), false)
  assert.equal(canViewChatRowReactions(inactiveChat, optedInOutsider), false)

  assert.equal(canViewChatRowReactions(privateChat, anon), false)
  assert.equal(canViewChatRowReactions(privateChat, outsider), false)
  assert.equal(canViewChatRowReactions(privateChat, sender), true)
  assert.equal(canViewChatRowReactions(privateChat, recipient), true)
  assert.equal(canViewChatRowReactions(privateChat, adultAdminNoMature), true)

  assert.equal(canViewChatRowReactions(publicChat, anon), true)
  assert.equal(canViewChatRowReactions(maturePublicChat, anon), false)
  assert.equal(canViewChatRowReactions(maturePublicChat, outsider), false)
  assert.equal(
    canViewChatRowReactions(maturePublicChat, childAdminParticipant),
    false,
  )
  assert.equal(
    canViewChatRowReactions(maturePublicChat, adultAdminNoMature),
    false,
  )
  assert.equal(canViewChatRowReactions(maturePublicChat, sender), true)
  assert.equal(canViewChatRowReactions(maturePublicChat, recipient), true)
  assert.equal(canViewChatRowReactions(maturePublicChat, optedInOutsider), true)
})

test(
  'buildMatureReactionExclusionWhere covers all 12 mature relations and nullable owners',
  () => {
  assert.equal(buildMatureReactionExclusionWhere(5, false, true), null)

  const childFilter = buildMatureReactionExclusionWhere(5, true, false)
  assert.ok(childFilter)
  assert.equal(childFilter.NOT.OR.length, 12)
  assert.deepEqual(childFilter.NOT.OR[5], { Dream: { isMature: true } })
  assert.deepEqual(childFilter.NOT.OR[4], { Chat: { isMature: true } })

  const adultOptOutFilter = buildMatureReactionExclusionWhere(5, false, false)
  assert.ok(adultOptOutFilter)
  assert.equal(adultOptOutFilter.NOT.OR.length, 12)
  assert.deepEqual(adultOptOutFilter.NOT.OR[5], {
    Dream: {
      isMature: true,
      OR: [{ userId: null }, { userId: { not: 5 } }],
    },
  })
  assert.deepEqual(adultOptOutFilter.NOT.OR[4], {
    Chat: {
      isMature: true,
      AND: [
        { OR: [{ userId: null }, { userId: { not: 5 } }] },
        { OR: [{ recipientId: null }, { recipientId: { not: 5 } }] },
      ],
    },
  })
})

test(
  'assertReactionContentTargetAccessible enforces mature and private target rules',
  async () => {
  await assert.rejects(
    () =>
      assertReactionContentTargetAccessible({
        find: async () => ({ userId: 10, isPublic: true, isMature: true }),
        label: 'Dream',
        targetId: 4,
        userId: 10,
        isAdmin: true,
        maturityRestricted: true,
        showMature: false,
      }),
    (err: { statusCode?: number }) => err.statusCode === 404,
  )

  await assert.rejects(
    () =>
      assertReactionContentTargetAccessible({
        find: async () => ({ userId: 10, isPublic: true, isMature: true }),
        label: 'Dream',
        targetId: 4,
        userId: 99,
        isAdmin: true,
        maturityRestricted: false,
        showMature: false,
      }),
    (err: { statusCode?: number }) => err.statusCode === 404,
  )

  await assert.doesNotReject(() =>
    assertReactionContentTargetAccessible({
      find: async () => ({ userId: 10, isPublic: false, isMature: true }),
      label: 'Dream',
      targetId: 4,
      userId: 10,
      isAdmin: false,
      maturityRestricted: false,
      showMature: false,
    }),
  )

  await assert.rejects(
    () =>
      assertReactionContentTargetAccessible({
        find: async () => ({ userId: 10, isPublic: false, isMature: false }),
        label: 'Dream',
        targetId: 4,
        userId: 99,
        isAdmin: false,
        maturityRestricted: false,
        showMature: true,
      }),
    (err: { statusCode?: number }) => err.statusCode === 403,
  )
})
