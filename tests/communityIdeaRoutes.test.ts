import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { test } from 'node:test'
import {
  createApp,
  createError,
  createRouter,
  getHeader,
  toNodeListener,
} from 'h3'
import {
  communityIdeaHandlers,
  type CommunityIdea,
  type CommunityIdeaBoard,
  type CommunityStore,
} from '../server/utils/communityIdeaHandlers'

test('scoped HTTP routes separate eligibility, votes, quarantine and admin publication', async () => {
  type Row = {
    board: CommunityIdeaBoard
    published: boolean
    idea: CommunityIdea
    voters: Set<number>
  }
  const rows: Row[] = []
  const audit: string[] = []
  let limit = false
  let briefs = false
  let enabled = true
  function find(board: CommunityIdeaBoard, id: number, onlyPublished = false) {
    const row = rows.find(
      (row) =>
        row.board === board &&
        row.idea.id === id &&
        (!onlyPublished || row.published),
    )
    if (!row) throw createError({ statusCode: 404, message: 'Not found' })
    return row
  }
  const store: CommunityStore = {
    async list(board, person) {
      const map = (published: boolean) =>
        rows
          .filter((row) => row.board === board && row.published === published)
          .map((row) => ({
            ...row.idea,
            viewerHasVoted: row.voters.has(person?.id ?? 0),
          }))
      return { ideas: map(true), pending: map(false) } // handler suppresses this unless administrator
    },
    async create(board, person, proposal) {
      const idea: CommunityIdea = {
        ...proposal,
        id: rows.length + 1,
        weight: 0,
        official: false,
        viewerHasVoted: false,
        createdAt: '2026-12-30T01:40:00.000Z',
        author: person
          ? { kind: 'HUMAN', displayName: person.name }
          : { kind: 'GUEST', displayName: 'Guest' },
      }
      rows.push({ board, published: !!person, idea, voters: new Set() })
      return person ? { status: 'published', idea } : { status: 'pending' }
    },
    async vote(board, id, person, voted) {
      const row = find(board, id, true)
      if (voted) row.voters.add(person.id)
      else row.voters.delete(person.id)
      row.idea.weight = row.voters.size
      return {
        idea: { ...row.idea, viewerHasVoted: row.voters.has(person.id) },
      }
    },
    async moderate(board, id, person, action) {
      assert.equal(person.admin, true)
      const row = find(board, id)
      if ('official' in action) {
        if (action.official && !row.published)
          throw createError({ statusCode: 409, message: 'Publish first' })
        row.idea.official = action.official
        audit.push('official')
      } else {
        row.published = action.published
        if (!row.published) row.idea.official = false
        audit.push('published')
      }
      return { status: row.published ? 'published' : 'pending', idea: row.idea }
    },
  }
  const handler = communityIdeaHandlers({
    enabled: () => enabled,
    briefsEnabled: () => briefs,
    isPublicBoard: async () => true,
    async person(event) {
      switch (getHeader(event, 'authorization')) {
        case 'Bearer viewer-fixture':
          return { id: 2, name: 'Jo', admin: false }
        case 'Bearer admin-fixture':
          return { id: 1, name: 'Admin', admin: true }
        case 'Bearer agent-fixture':
          throw createError({ statusCode: 403, message: 'Human required' })
        default:
          return null
      }
    },
    allowSubmit: () => !limit,
    store,
  })
  const router = createRouter()
  const publicBase = '/api/v1/forum/community-ideas'
  const adminBase = '/api/admin/forum/community-ideas'
  const film = publicBase + '/fifteen-seconds'
  const collective = publicBase + '/the-collective'
  const filmAdmin = adminBase + '/fifteen-seconds'
  router.get(publicBase + '/:board', handler.list)
  router.post(publicBase + '/:board', handler.submit)
  router.put(publicBase + '/:board/:id/vote', handler.vote)
  router.patch(adminBase + '/:board/:id', handler.moderate)
  const server = createServer(toNodeListener(createApp().use(router)))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const port = address.port
  async function call(
    path: string,
    method = 'GET',
    actor?: string,
    data?: unknown,
  ) {
    const response = await fetch('http://127.0.0.1:' + port + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(actor ? { authorization: 'Bearer ' + actor + '-fixture' } : {}),
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    })
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    return { status: response.status, data: (await response.json()).data }
  }
  try {
    enabled = false
    assert.equal((await call(film)).status, 404)
    enabled = true
    assert.equal((await call(publicBase + '/mature-private')).status, 404)
    const proposal = {
      title: 'Landmarks assemble',
      body: 'A tower and a portrait become one whimsical robot.',
    }
    assert.equal((await call(film, 'POST', 'agent', proposal)).status, 403)
    assert.equal(
      (await call(film, 'POST', undefined, { ...proposal, authorUserId: 1 }))
        .status,
      400,
    )
    assert.equal(
      (
        await call(film, 'POST', undefined, {
          ...proposal,
          body: 'x'.repeat(1001),
        })
      ).status,
      400,
    )
    limit = true
    assert.equal((await call(film, 'POST', undefined, proposal)).status, 429)
    limit = false
    assert.deepEqual(await call(film, 'POST', undefined, proposal), {
      status: 201,
      data: { status: 'pending' },
    })
    assert.deepEqual((await call(film)).data, {
      ideas: [],
      canModerate: false,
      godModeAvailable: false,
    })
    const before = await call(film, 'GET', 'admin')
    assert.equal(before.data.pending[0].author.displayName, 'Guest')
    assert.equal(before.data.pending[0].author.kind, 'GUEST')
    assert.equal(
      (await call(film + '/1/vote', 'PUT', undefined, { voted: true })).status,
      401,
    )
    assert.equal(
      (await call(film + '/1/vote', 'PUT', 'viewer', { voted: true })).status,
      404,
    )
    assert.equal(
      (await call(filmAdmin + '/1', 'PATCH', 'viewer', { published: true }))
        .status,
      403,
    )
    assert.equal(
      (await call(filmAdmin + '/1', 'PATCH', 'admin', { official: true }))
        .status,
      409,
    )
    const published = await call(filmAdmin + '/1', 'PATCH', 'admin', {
      published: true,
    })
    assert.equal(published.data.idea.official, false)
    assert.equal(
      (await call(film + '/1/vote', 'PUT', 'viewer', { voted: true })).data.idea
        .weight,
      1,
    )
    assert.equal(
      (await call(film + '/1/vote', 'PUT', 'viewer', { voted: true })).data.idea
        .weight,
      1,
    )
    assert.equal((await call(film)).data.ideas[0].official, false)
    assert.equal(
      (await call(collective + '/1/vote', 'PUT', 'viewer', { voted: true }))
        .status,
      404,
    )
    assert.equal(
      (
        await call(filmAdmin + '/1', 'PATCH', 'admin', {
          published: false,
          official: true,
        })
      ).status,
      400,
    )
    briefs = true
    assert.equal((await call(film, 'GET', 'admin')).data.godModeAvailable, true)
    assert.equal(
      (await call(filmAdmin + '/1', 'PATCH', 'admin', { official: true })).data
        .idea.official,
      true,
    )
    assert.equal(
      (await call(filmAdmin + '/1', 'PATCH', 'admin', { published: false }))
        .data.idea.official,
      false,
    )
    assert.deepEqual(audit, ['published', 'official', 'published'])
    const person = await call(collective, 'POST', 'viewer', proposal)
    assert.equal(person.data.idea.author.displayName, 'Jo')
    assert.equal(person.data.idea.author.kind, 'HUMAN')
  } finally {
    server.close()
    await once(server, 'close')
  }
})
