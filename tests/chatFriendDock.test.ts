import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  badgeText,
  headerIconShown,
  isFullChatPage,
  parseHeaderIconChoice,
} from '../utils/chatFriendDock'

const shown = (
  stored: string | null,
  accountDefault: boolean | null | undefined = true,
  allowed = true,
) =>
  headerIconShown({
    allowed,
    deviceChoice: parseHeaderIconChoice(stored),
    accountDefault,
  })

test('the header icon starts from the older account setting', () => {
  assert.equal(shown(null), true)
  assert.equal(shown(null, undefined), true)
  assert.equal(shown(null, false), false)
  assert.equal(shown('nonsense', false), false)
})

test("this device's own choice beats the account setting", () => {
  assert.equal(shown('off', true), false)
  assert.equal(shown('on', false), true)
})

test('accounts without chats never see the icon', () => {
  assert.equal(shown('on', true, false), false)
})

test('the drawer gives way to the full chat page', () => {
  assert.equal(isFullChatPage('/admin/serendipity/?chat=3'), true)
  assert.equal(isFullChatPage('/play/slime-city'), false)
  assert.equal(isFullChatPage('/artjob'), false)
})

test('the unread mark hides at zero and stops counting at 99', () => {
  assert.equal(badgeText(0), '')
  assert.equal(badgeText(4), '4')
  assert.equal(badgeText(120), '99+')
})
