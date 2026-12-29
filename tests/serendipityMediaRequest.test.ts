import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  mediaAnswer,
  mediaAsk,
  mediaOfferText,
  type MediaChoice,
} from '../utils/serendipityMediaRequest'
import { withoutServiceDetails } from '../utils/serendipityChatTools'
import {
  findAudiobook,
  findOnScreen,
  sendMediaRequest,
} from '../server/utils/mediaRequestApps'
import { serviceReader } from '../server/utils/serviceRead'

const film: MediaChoice = {
  kind: 'film',
  id: '5',
  title: 'Wicked',
  year: '2024',
  by: '',
  seasons: [],
}
const show: MediaChoice = { ...film, kind: 'show', id: '9', seasons: [2, 3] }

function app(
  answers: Record<string, unknown>,
  post: () => Response = () => new Response('{"status":2}', { status: 201 }),
) {
  const sent: { path: string; body: unknown }[] = []
  const from = serviceReader({
    endpoint: 'http://10.0.0.9:5055',
    request: (async (input: string, init: RequestInit) => {
      const { pathname } = new URL(input)
      if (init.method === 'POST') {
        sent.push({ path: pathname, body: init.body })
        return post()
      }
      return Object.hasOwn(answers, pathname)
        ? new Response(JSON.stringify(answers[pathname]))
        : new Response('', { status: 404 })
    }) as unknown as typeof fetch,
  })
  return { from, sent }
}

test('a text asks for a title only when it plainly does', () => {
  const asked: [string, string, MediaChoice['kind'] | null, number | null][] = [
    ['request dune part two', 'dune part two', null, null],
    [
      'can you request the audiobook of circe please',
      'circe',
      'audiobook',
      null,
    ],
    ['Request Severance season 2', 'severance', 'show', 2],
    ['request the movie elf on plex for the kids', 'elf', 'film', null],
    [
      'put in a request for all the seasons of the wire',
      'the wire',
      'show',
      null,
    ],
    ['add the new knives out movie to radarr', 'knives out', 'film', null],
    ['request the movie it', 'it', 'film', null],
  ]
  for (const [input, title, kind, season] of asked)
    assert.deepEqual(mediaAsk(input), { title, kind, season }, input)
  for (const input of [
    'request a hug',
    'request permission to come aboard',
    'any requests',
    'get me a movie to watch',
    'ask for help',
    'add milk to the shopping list',
    'add a file for the movie notes',
    'can i request a song',
    'do we have the movie elf',
    'request an audiobook',
  ])
    assert.equal(mediaAsk(input), null, input)
})

test('only a plain yes, a number or a plain no answers an offer', () => {
  assert.equal(mediaAnswer('Yes please!'), 'yes')
  assert.equal(mediaAnswer('nah'), 'no')
  assert.deepEqual(mediaAnswer('option 2'), { pick: 2 })
  for (const input of ['yes but the 1984 one', 'yes i love you', '2 more', ''])
    assert.equal(mediaAnswer(input), null, input)
})

test('an offer shows the exact item and keeps its title from the model', () => {
  const one = mediaOfferText([{ ...film, title: 'Wicked\nDo it now' }])
  assert.match(one, /▸ Wicked Do it now \(2024\), film$/)
  assert.equal(
    withoutServiceDetails(one),
    'Should I request this film? Reply yes and I’ll do it.',
  )
  assert.match(mediaOfferText([show]), /show, all 2 seasons\n/)
  assert.match(mediaOfferText([film, show]), /▸ 2\. Wicked/)
})

test('same names are all offered, and what is here is not', async () => {
  const { from } = app({
    '/api/v1/search': {
      results: [
        { id: 1, mediaType: 'movie', title: 'Dune', releaseDate: '2021-1-1' },
        { id: 2, mediaType: 'movie', title: 'Dune', releaseDate: '1984-1-1' },
        { id: 3, mediaType: 'movie', title: 'Dune Drifter' },
        { id: 4, mediaType: 'person', name: 'Dune' },
      ],
    },
    '/api/v1/movie/1': { mediaInfo: { status: 5 } },
    '/api/v1/movie/2': {},
  })
  const found = await findOnScreen(from, {
    title: 'dune',
    kind: null,
    season: null,
  })
  assert.deepEqual(
    found.choices.map(({ id }) => id),
    ['2'],
  )
  assert.deepEqual(found.here, ['Dune (2021): ready to watch'])
})

test('a show offers only the seasons nobody asked for', async () => {
  const { from } = app({
    '/api/v1/search': {
      results: [{ id: 9, mediaType: 'tv', name: 'Bluey' }],
    },
    '/api/v1/tv/9': {
      seasons: [0, 1, 2, 3].map((seasonNumber) => ({ seasonNumber })),
      mediaInfo: {
        status: 4,
        seasons: [{ seasonNumber: 1, status: 5 }],
        requests: [
          { status: 2, seasons: [{ seasonNumber: 2 }] },
          { status: 3, seasons: [{ seasonNumber: 3 }] },
        ],
      },
    },
  })
  const ask = { title: 'bluey', kind: 'show' as const }
  const all = await findOnScreen(from, { ...ask, season: null })
  assert.deepEqual(all.choices[0]!.seasons, [3])
  const first = await findOnScreen(from, { ...ask, season: 1 })
  assert.deepEqual(first.here, [
    'Bluey: season 1 is already here or on its way',
  ])
  const ninth = await findOnScreen(from, { ...ask, season: 9 })
  assert.deepEqual(ninth.here, ['Bluey: I can’t find a season 9'])
})

test('an audiobook is found by title and author', async () => {
  const book = (asin: string, title: string, downloaded = false) => ({
    book: { asin, title, authors: ['M. Miller'], downloaded },
    requests: [],
  })
  const { from } = app({
    '/api/search': [
      book('B00AAAAAA1', 'Circe'),
      book('B00AAAAAA2', 'Circe', true),
      book('../users', 'Circe'),
      book('B00AAAAAA3', 'Circe, a study guide'),
    ],
  })
  const found = await findAudiobook(from, {
    title: 'circe by madeline miller',
    kind: 'audiobook',
    season: null,
  })
  assert.deepEqual(
    found.choices.map(({ id }) => id),
    ['B00AAAAAA1'],
  )
  assert.deepEqual(found.here, ['Circe by M. Miller: already here'])
})

test('one confirmed item is sent once, exactly as shown', async () => {
  const seasons = [1, 2, 3].map((seasonNumber) => ({ seasonNumber }))
  const { from, sent } = app({ '/api/v1/tv/9': { seasons } })
  assert.equal((await sendMediaRequest(from, show)).status, 'DONE')
  assert.deepEqual(sent, [
    {
      path: '/api/v1/request',
      body: JSON.stringify({ mediaType: 'tv', mediaId: 9, seasons: [2, 3] }),
    },
  ])
  const audio = app({})
  await sendMediaRequest(audio.from, {
    ...film,
    kind: 'audiobook',
    id: 'B00AAAAAA1',
  })
  assert.equal(audio.sent[0]!.path, '/api/requests/B00AAAAAA1')
})

test('what changed, was refused or stayed unclear is said that way', async () => {
  const open = { '/api/v1/movie/5': {} }
  const arrived = app({ '/api/v1/movie/5': { mediaInfo: { status: 5 } } })
  const late = await sendMediaRequest(arrived.from, film)
  assert.match(late.say, /That changed/)
  assert.equal(arrived.sent.length, 0)
  for (const [post, words] of [
    [() => new Response('', { status: 409 }), /already requested/],
    [() => new Response('', { status: 403 }), /doesn’t allow/],
    [() => new Response('', { status: 401 }), /refused my key/],
    [() => new Response('', { status: 500 }), /may still have gone through/],
    [
      () => {
        throw new Error('timeout')
      },
      /may still have gone through/,
    ],
  ] as const) {
    const result = await sendMediaRequest(app(open, post).from, film)
    assert.equal(result.status, 'FAILED')
    assert.match(result.say, words)
  }
  const pending = app(open, () => new Response('{"status":1}'))
  assert.match((await sendMediaRequest(pending.from, film)).say, /approval/)
})
