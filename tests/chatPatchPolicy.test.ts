import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  assertChatPatchFieldsAllowed,
  resolveChatPatchPermission,
  resolveChatReadAt,
  type ChatPatchTarget,
} from '../server/utils/chatPatchPolicy'

const directMessage: ChatPatchTarget = {
  userId: 10,
  recipientId: 20,
  isActive: true,
  isMature: false,
}

test('chat sender and admins receive full patch permission', () => {
  const ownerPermission = resolveChatPatchPermission(directMessage, {
    userId: 10,
    canManageAny: false,
    viewerCanSeeMature: false,
  })
  assert.equal(ownerPermission, 'full')
  assert.doesNotThrow(() =>
    assertChatPatchFieldsAllowed(ownerPermission, ['content', 'isRead']),
  )

  const adminPermission = resolveChatPatchPermission(
    { ...directMessage, userId: null, isActive: false, isMature: true },
    {
      userId: 99,
      canManageAny: true,
      viewerCanSeeMature: false,
    },
  )
  assert.equal(adminPermission, 'full')
  assert.doesNotThrow(() =>
    assertChatPatchFieldsAllowed(adminPermission, ['content', 'isActive']),
  )
})

test('recipient can only update isRead on an active permitted chat', () => {
  const recipientPermission = resolveChatPatchPermission(directMessage, {
    userId: 20,
    canManageAny: false,
    viewerCanSeeMature: false,
  })
  assert.equal(recipientPermission, 'recipient-read-only')

  assert.doesNotThrow(() =>
    assertChatPatchFieldsAllowed(recipientPermission, ['isRead']),
  )

  assert.throws(
    () => assertChatPatchFieldsAllowed(recipientPermission, ['content']),
    { statusCode: 403 },
  )

  assert.throws(
    () =>
      assertChatPatchFieldsAllowed(recipientPermission, ['isRead', 'content']),
    { statusCode: 403 },
  )
})

test('recipient is blocked from inactive or maturity-restricted chats', () => {
  assert.throws(
    () =>
      resolveChatPatchPermission(
        { ...directMessage, isActive: false },
        {
          userId: 20,
          canManageAny: false,
          viewerCanSeeMature: true,
        },
      ),
    { statusCode: 403 },
  )

  assert.throws(
    () =>
      resolveChatPatchPermission(
        { ...directMessage, isMature: true },
        {
          userId: 20,
          canManageAny: false,
          viewerCanSeeMature: false,
        },
      ),
    { statusCode: 403 },
  )

  const matureAllowed = resolveChatPatchPermission(
    { ...directMessage, isMature: true },
    {
      userId: 20,
      canManageAny: false,
      viewerCanSeeMature: true,
    },
  )
  assert.equal(matureAllowed, 'recipient-read-only')
})

test('unrelated users are rejected with 403', () => {
  assert.throws(
    () =>
      resolveChatPatchPermission(directMessage, {
        userId: 30,
        canManageAny: false,
        viewerCanSeeMature: true,
      }),
    { statusCode: 403 },
  )

  assert.throws(
    () =>
      resolveChatPatchPermission(
        { ...directMessage, recipientId: null },
        {
          userId: 30,
          canManageAny: false,
          viewerCanSeeMature: true,
        },
      ),
    { statusCode: 403 },
  )
})

test('resolveChatReadAt sets, clears, or omits readAt', () => {
  const now = new Date('2027-01-02T08:45:00.000Z')
  assert.equal(resolveChatReadAt(true, now), now)
  assert.equal(resolveChatReadAt(false, now), null)
  assert.equal(resolveChatReadAt(undefined, now), undefined)
})
