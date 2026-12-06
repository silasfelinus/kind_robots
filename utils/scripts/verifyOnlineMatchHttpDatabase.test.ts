import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createApp, createRouter, toNodeListener } from 'h3'
import { SignJWT } from 'jose'

const scratch = 'mysql://root:scratch@127.0.0.1:3306/online_match_verify'
assert.equal(process.env.ONLINE_MATCH_DB_TEST, '1')
assert.equal(process.env.DATABASE_URL, scratch)
assert.equal(process.env.MIGRATION_DATABASE_URL, scratch)

type MatchView = {
  id: string
  status: string
  revision: number
  turn: string
  legalActions: Record<string, unknown>[]
  recap: { revision: number; outcome: unknown }[]
}

async function main() {
  const jwtSecret = randomUUID()
  Reflect.set(globalThis, 'useRuntimeConfig', () => ({ jwtSecret }))
  const { default: prisma } = await import('../../server/utils/prisma')
  const { default: get } =
    await import('../../server/api/online-matches/index.get')
  const { default: post } =
    await import('../../server/api/online-matches/index.post')
  const { default: friends } =
    await import('../../server/api/online-matches/friends.get')
  const router = createRouter()
  router.get('/api/online-matches', get)
  router.post('/api/online-matches', post)
  router.get('/api/online-matches/friends', friends)
  const app = createApp().use(router)
  const server = createServer(toNodeListener(app))
  const users: number[] = []
  const matchIds: string[] = []
  const run = randomUUID()

  async function fixture(label: string) {
    const user = await prisma.user.create({
      data: { username: 'online-http-' + label + '-' + run },
      select: { id: true },
    })
    users.push(user.id)
    const token = await new SignJWT({ id: user.id })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('10m')
      .sign(new TextEncoder().encode(jwtSecret))
    return { id: user.id, token }
  }

  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const address = server.address()
    assert.ok(address && typeof address !== 'string')
    const url = 'http://127.0.0.1:' + address.port + '/api/online-matches'

    async function request<T>(
      token: string | null,
      status: number,
      body?: Record<string, unknown>,
      suffix = '',
    ): Promise<T> {
      const response = await fetch(url + suffix, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...(token ? { authorization: 'Bearer ' + token } : {}),
          ...(body ? { 'content-type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      assert.equal(response.status, status, suffix || String(body?.action))
      const payload = (await response.json()) as {
        success?: boolean
        data: T
      }
      if (status === 200) assert.equal(payload.success, true)
      return payload.data
    }

    const host = await fixture('host')
    const guest = await fixture('guest')
    const outsider = await fixture('outsider')
    await request(null, 401)
    await request(null, 401, { action: 'start', id: 'unknown' })
    await request(null, 401, undefined, '/friends')
    await request(host.token, 400, {
      action: 'create',
      game: 'game-of-captains',
      opponents: ['cpu'],
      userId: guest.id,
    })
    const create = {
      action: 'create',
      game: 'game-of-captains',
      opponents: ['cpu', guest.id],
    }
    await request(host.token, 403, create)
    await prisma.userRelation.createMany({
      data: [
        {
          userId: host.id,
          relatedUserId: guest.id,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
        {
          userId: guest.id,
          relatedUserId: host.id,
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
      ],
    })
    const eligible = await request<{ id: number }[]>(
      host.token,
      200,
      undefined,
      '/friends',
    )
    assert.deepEqual(
      eligible.map((friend) => friend.id),
      [guest.id],
    )
    const lobby = await request<MatchView>(host.token, 200, create)
    matchIds.push(lobby.id)
    assert.equal(lobby.status, 'lobby')
    const query = '?id=' + lobby.id
    await request(outsider.token, 404, undefined, query)
    await request(guest.token, 400, undefined, query + '&since=-1')
    await request(host.token, 409, { action: 'start', id: lobby.id })
    await request(guest.token, 200, { action: 'accept', id: lobby.id })
    const first = await request<MatchView>(host.token, 200, {
      action: 'start',
      id: lobby.id,
    })
    assert.equal(first.turn, 'your-turn')
    assert.ok(first.legalActions.length)
    const command = {
      action: 'command',
      id: lobby.id,
      expectedRevision: first.revision,
      requestId: 'http-retry',
      command: first.legalActions[0],
    }
    await request(guest.token, 409, command)
    const [a, b] = await Promise.all([
      request<MatchView>(host.token, 200, command),
      request<MatchView>(host.token, 200, command),
    ])
    assert.equal(a.revision, b.revision)
    assert.equal(a.revision, first.revision + 2)

    const next = await request<MatchView>(
      guest.token,
      200,
      undefined,
      query + '&since=' + first.revision,
    )
    assert.equal(next.turn, 'your-turn')
    assert.equal(next.revision, a.revision)
    assert.equal(next.recap.length, 2)
    assert.ok(next.recap.every((entry) => entry.outcome))
    for (const key of ['seed', 'events', 'config', 'requestId', 'userId']) {
      assert.ok(!JSON.stringify(next).includes('"' + key + '"'), key)
    }
    const inbox = await request<Record<string, unknown>[]>(guest.token, 200)
    const summary = inbox.find((entry) => entry.id === lobby.id)
    assert.ok(summary)
    for (const key of ['board', 'legalActions', 'result']) {
      assert.ok(!Object.hasOwn(summary, key), key)
    }
    assert.deepEqual(await request(outsider.token, 200), [])
    await request(guest.token, 409, {
      ...command,
      requestId: 'stale-guest',
      command: next.legalActions[0],
    })
    const resumed = await request<MatchView>(guest.token, 200, {
      ...command,
      expectedRevision: next.revision,
      requestId: 'guest-resume',
      command: next.legalActions[0],
    })
    assert.equal(resumed.revision, next.revision + 1)
    await request(guest.token, 200, { action: 'resign', id: lobby.id })
    const rematch = await request<MatchView>(guest.token, 200, {
      action: 'rematch',
      id: lobby.id,
    })
    matchIds.push(rematch.id)
    assert.notEqual(rematch.id, lobby.id)
    assert.equal(rematch.status, 'lobby')
    console.log('Authenticated mixed-seat HTTP lifecycle verified.')
  } finally {
    server.close()
    await prisma.asyncGameMatch.deleteMany({
      where: { id: { in: matchIds } },
    })
    await prisma.user.deleteMany({ where: { id: { in: users } } })
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
