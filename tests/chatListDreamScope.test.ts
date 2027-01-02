import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { createEvent, type H3Event } from 'h3'
import type { Prisma } from '../prisma/generated/prisma/client'
import {
  handleListChats,
  type ChatListAuthResult,
  type DreamChatTarget,
} from '../server/utils/chatList'

type ChatRow = {
  id: number
  dreamId: number | null
  projectId: number | null
  userId: number | null
  recipientId: number | null
  isPublic: boolean
  isActive: boolean
  isMature: boolean
  content: string
}

function createMockEvent(url: string, authorization?: string): H3Event {
  const req = Object.assign(new EventEmitter(), {
    url,
    method: 'GET',
    headers: authorization ? { authorization } : {},
    socket: { remoteAddress: '127.0.0.1' },
  })
  const res = {
    statusCode: 200,
    setHeader() {},
    getHeader() {
      return undefined
    },
    end() {},
  }
  return createEvent(req as never, res as never)
}

function matchesWhere(row: ChatRow, where: Prisma.ChatWhereInput): boolean {
  if (where.isActive !== undefined && row.isActive !== where.isActive) {
    return false
  }
  if (where.isMature !== undefined && row.isMature !== where.isMature) {
    return false
  }
  if (where.isPublic !== undefined && row.isPublic !== where.isPublic) {
    return false
  }
  if (where.dreamId !== undefined && row.dreamId !== where.dreamId) {
    return false
  }
  if (where.projectId !== undefined && row.projectId !== where.projectId) {
    return false
  }
  if (where.userId !== undefined && row.userId !== where.userId) {
    return false
  }
  if (
    where.recipientId !== undefined &&
    row.recipientId !== where.recipientId
  ) {
    return false
  }
  if (Array.isArray(where.OR)) {
    const matchedOr = where.OR.some((clause) => matchesWhere(row, clause))
    if (!matchedOr) return false
  }
  if (Array.isArray(where.AND)) {
    const matchedAnd = where.AND.every((clause) => matchesWhere(row, clause))
    if (!matchedAnd) return false
  }
  return true
}

const dreams: DreamChatTarget[] = [
  { id: 100, userId: 10, isPublic: true },
  { id: 200, userId: 10, isPublic: false },
  { id: 300, userId: null, isPublic: true },
]

const chats: ChatRow[] = [
  {
    id: 1,
    dreamId: 100,
    projectId: null,
    userId: 10,
    recipientId: null,
    isPublic: true,
    isActive: true,
    isMature: false,
    content: 'Owner public dream chat',
  },
  {
    id: 2,
    dreamId: 100,
    projectId: null,
    userId: 10,
    recipientId: null,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Owner private dream notes',
  },
  {
    id: 3,
    dreamId: 100,
    projectId: null,
    userId: 20,
    recipientId: null,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Participant private thread as sender',
  },
  {
    id: 4,
    dreamId: 100,
    projectId: null,
    userId: 10,
    recipientId: 20,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Private DM to participant',
  },
  {
    id: 5,
    dreamId: 100,
    projectId: null,
    userId: 30,
    recipientId: 40,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Third-party private DM',
  },
  {
    id: 6,
    dreamId: 200,
    projectId: null,
    userId: 10,
    recipientId: null,
    isPublic: true,
    isActive: true,
    isMature: false,
    content: 'Private dream public-flagged chat',
  },
  {
    id: 7,
    dreamId: 200,
    projectId: null,
    userId: 10,
    recipientId: null,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Private dream private chat',
  },
  {
    id: 8,
    dreamId: 300,
    projectId: null,
    userId: 20,
    recipientId: null,
    isPublic: true,
    isActive: true,
    isMature: false,
    content: 'Orphaned dream public chat',
  },
  {
    id: 9,
    dreamId: 300,
    projectId: null,
    userId: 30,
    recipientId: null,
    isPublic: false,
    isActive: true,
    isMature: false,
    content: 'Orphaned dream private chat',
  },
]

const tokens: Record<string, ChatListAuthResult> = {
  'Bearer owner-token': {
    isValid: true,
    user: { id: 10, Role: 'USER', roles: ['USER'] },
  },
  'Bearer participant-token': {
    isValid: true,
    user: { id: 20, Role: 'USER', roles: ['USER'] },
  },
  'Bearer outsider-token': {
    isValid: true,
    user: { id: 99, Role: 'USER', roles: ['USER'] },
  },
  'Bearer admin-token': {
    isValid: true,
    user: { id: 77, Role: 'ADMIN', roles: ['ADMIN'] },
  },
  'Bearer multirole-admin-token': {
    isValid: true,
    user: { id: 78, Role: 'FAMILY', roles: ['FAMILY', 'ADMIN'] },
  },
  'Bearer system-token': {
    isValid: true,
    user: { id: 79, Role: 'SYSTEM', roles: ['SYSTEM'] },
  },
}

async function listDreamChats(url: string, authorization?: string) {
  const event = createMockEvent(url, authorization)
  return handleListChats<ChatRow>(event, {
    validateApiKey: async () =>
      (authorization && tokens[authorization]) || { isValid: false },
    findDream: async (id) => dreams.find((dream) => dream.id === id) ?? null,
    findProject: async () => null,
    findChats: async ({ where }) =>
      chats.filter((row) => matchesWhere(row, where)),
  })
}

test('anonymous caller on public dream gets only public chats', async () => {
  const result = await listDreamChats('/api/chats?dreamId=100')

  assert.equal(result.success, true)
  assert.equal(result.statusCode, 200)
  assert.deepEqual(
    result.data.map((chat) => chat.id),
    [1],
  )
})

test('non-participant on public dream gets only public chats', async () => {
  const result = await listDreamChats(
    '/api/chats?dreamId=100',
    'Bearer outsider-token',
  )

  assert.equal(result.success, true)
  assert.equal(result.statusCode, 200)
  assert.deepEqual(
    result.data.map((chat) => chat.id),
    [1],
  )
})

test('participant on public dream gets public and own chats', async () => {
  const result = await listDreamChats(
    '/api/chats?dreamId=100',
    'Bearer participant-token',
  )

  assert.equal(result.success, true)
  assert.equal(result.statusCode, 200)
  assert.deepEqual(
    result.data.map((chat) => chat.id),
    [1, 3, 4],
  )
})

test('non-owner cannot bypass public dream scope via userId', async () => {
  const anonymousFiltered = await listDreamChats(
    '/api/chats?dreamId=100&userId=10',
  )
  assert.equal(anonymousFiltered.statusCode, 200)
  assert.deepEqual(
    anonymousFiltered.data.map((chat) => chat.id),
    [1],
  )

  const participantFiltered = await listDreamChats(
    '/api/chats?dreamId=100&userId=10',
    'Bearer participant-token',
  )
  assert.equal(participantFiltered.statusCode, 200)
  assert.deepEqual(
    participantFiltered.data.map((chat) => chat.id),
    [1, 4],
  )

  const outsiderFiltered = await listDreamChats(
    '/api/chats?dreamId=100&userId=10',
    'Bearer outsider-token',
  )
  assert.equal(outsiderFiltered.statusCode, 200)
  assert.deepEqual(
    outsiderFiltered.data.map((chat) => chat.id),
    [1],
  )
})

test('dream owner retains full visibility on public dream', async () => {
  const result = await listDreamChats(
    '/api/chats?dreamId=100',
    'Bearer owner-token',
  )

  assert.equal(result.success, true)
  assert.equal(result.statusCode, 200)
  assert.deepEqual(
    result.data.map((chat) => chat.id),
    [1, 2, 3, 4, 5],
  )
})

test('admin and system viewers get all chats on public dream', async () => {
  for (const token of [
    'Bearer admin-token',
    'Bearer multirole-admin-token',
    'Bearer system-token',
  ]) {
    const result = await listDreamChats('/api/chats?dreamId=100', token)

    assert.equal(result.success, true)
    assert.equal(result.statusCode, 200)
    assert.deepEqual(
      result.data.map((chat) => chat.id),
      [1, 2, 3, 4, 5],
    )
  }
})

test('private dream enforces auth and keeps owner/admin access', async () => {
  const anon = await listDreamChats('/api/chats?dreamId=200')
  assert.equal(anon.success, false)
  assert.equal(anon.statusCode, 401)
  assert.deepEqual(anon.data, [])

  const outsider = await listDreamChats(
    '/api/chats?dreamId=200',
    'Bearer outsider-token',
  )
  assert.equal(outsider.success, false)
  assert.equal(outsider.statusCode, 403)
  assert.deepEqual(outsider.data, [])

  const owner = await listDreamChats(
    '/api/chats?dreamId=200',
    'Bearer owner-token',
  )
  assert.equal(owner.success, true)
  assert.equal(owner.statusCode, 200)
  assert.deepEqual(
    owner.data.map((chat) => chat.id),
    [6, 7],
  )

  const admin = await listDreamChats(
    '/api/chats?dreamId=200',
    'Bearer admin-token',
  )
  assert.equal(admin.success, true)
  assert.equal(admin.statusCode, 200)
  assert.deepEqual(
    admin.data.map((chat) => chat.id),
    [6, 7],
  )
})

test('orphaned public dream scopes non-admins to public chats', async () => {
  const anon = await listDreamChats('/api/chats?dreamId=300')
  assert.equal(anon.statusCode, 200)
  assert.deepEqual(
    anon.data.map((chat) => chat.id),
    [8],
  )

  const admin = await listDreamChats(
    '/api/chats?dreamId=300',
    'Bearer admin-token',
  )
  assert.equal(admin.statusCode, 200)
  assert.deepEqual(
    admin.data.map((chat) => chat.id),
    [8, 9],
  )
})

test('missing dream returns 404', async () => {
  const result = await listDreamChats('/api/chats?dreamId=9999')

  assert.equal(result.success, false)
  assert.equal(result.statusCode, 404)
  assert.deepEqual(result.data, [])
})

test('invalid bearer token on public dream gets only public chats', async () => {
  const result = await listDreamChats(
    '/api/chats?dreamId=100',
    'Bearer invalid-token',
  )

  assert.equal(result.success, true)
  assert.equal(result.statusCode, 200)
  assert.deepEqual(
    result.data.map((chat) => chat.id),
    [1],
  )
})
