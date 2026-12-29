// server/utils/alexandriaServices.ts
//
// What Serendipity may look up in the apps on the home server
// (serendipity/t-049, t-074). Each entry reads one app and says it in plain
// sentences. Nothing here changes anything. Words that come from an app go
// only into `lines`, which people see and models never do; `summary` holds
// our own words and numbers.
import { tidy } from '@/utils/serendipityLibraryTopic'
import {
  serviceReader,
  ServiceRefused,
  ServiceSilent,
  type ServiceAccess,
  type ServiceReader,
} from './serviceRead'

type Row = Record<string, unknown>

export type AlexandriaQuestion = {
  /** What they want to find, or null for an overview. */
  topic: string | null
  /** The whole question, in their words. */
  text: string
  now: Date
}

export type AlexandriaAnswer = {
  summary: string
  lines?: string[]
  partial?: boolean
}

export type AlexandriaService = {
  name: string
  label: string
  /** The start of its settings' names. */
  prefix: string
  /** The rest of the settings it can’t work without. */
  secrets: readonly string[]
  port: number
  ask: string
  use: string
  /** What `topic` may be, for services that hold a library. */
  arg?: string
  change?: 'media_control'
  /** Only Sabrina answers from it, and only where mature content is on. */
  mature?: boolean
  access: (setting: (name: string) => string) => Omit<ServiceAccess, 'endpoint'>
  read: (
    from: ServiceReader,
    question: AlexandriaQuestion,
    setting: (name: string) => string,
  ) => Promise<AlexandriaAnswer>
}

const SHOWN = 8
const ZONE = 'America/Los_Angeles'

const row = (value: unknown): Row =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Row)
    : {}
const rows = (value: unknown): Row[] => {
  if (!Array.isArray(value)) throw new ServiceSilent()
  return value.map(row)
}
/** A list, whether or not the app cut it into pages. */
const page = (value: unknown): Row[] =>
  rows(Array.isArray(value) ? value : row(value).results)
const words = (value: unknown, limit = 120): string =>
  typeof value === 'string' || typeof value === 'number'
    ? tidy(String(value)).slice(0, limit)
    : ''
const number = (value: unknown): number | null => {
  const found = typeof value === 'string' ? Number(value.trim() || NaN) : value
  return typeof found === 'number' && Number.isFinite(found) ? found : null
}
const count = (value: unknown) => Math.max(0, Math.round(number(value) ?? 0))
const names = (value: unknown, limit = 3) =>
  (Array.isArray(value) ? value : [value])
    .map((entry) => words(entry) || words(row(entry).name))
    .filter(Boolean)
    .slice(0, limit)
    .join(', ')
const many = (total: number, one: string, more = `${one}s`) =>
  `${total.toLocaleString('en-US')} ${total === 1 ? one : more}`
const about = (topic: string) => `“${topic}”`
const joined = (...parts: (string | null | false | undefined)[]) =>
  parts.filter(Boolean).join(', ')

const dayFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: ZONE,
})
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE })
function day(value: unknown): string {
  const at =
    typeof value === 'number' ? value * 1000 : Date.parse(String(value ?? ''))
  return Number.isFinite(at) && at > 0 ? dayFormat.format(new Date(at)) : ''
}
/** A date that already is a local one, such as when a photo was taken. */
function localDay(value: unknown): string {
  const at = Date.parse(String(value ?? '').slice(0, 10))
  return Number.isFinite(at) && at > 0
    ? new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(new Date(at))
    : ''
}

function duration(seconds: number): string {
  if (seconds < 90) return 'about a minute'
  if (seconds < 90 * 60) return `about ${Math.round(seconds / 60)} minutes`
  if (seconds < 36 * 3600) return `about ${Math.round(seconds / 3600)} hours`
  return `about ${Math.round(seconds / 86_400)} days`
}
/** "0:20:10" or "1:02:03:04" in seconds. */
function clock(value: unknown): number | null {
  const parts = words(value).split(':').map(Number)
  if (parts.length < 2 || parts.some((part) => !Number.isFinite(part)))
    return null
  const [seconds = 0, minutes = 0, hours = 0, days = 0] = parts.reverse()
  const total = seconds + minutes * 60 + hours * 3600 + days * 86_400
  return total > 0 ? total : null
}
const speed = (bytes: number) =>
  bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(bytes >= 10_000_000 ? 0 : 1)} MB a second`
    : `${Math.max(1, Math.round(bytes / 1000))} KB a second`
const space = (gigabytes: number) =>
  gigabytes >= 1000
    ? `${(gigabytes / 1024).toFixed(1)} TB`
    : `${Math.round(gigabytes)} GB`

const basic = (user: string, password: string) =>
  `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`

const sabnzbd: AlexandriaService = {
  name: 'sabnzbd_queue',
  label: 'SABnzbd',
  prefix: 'SERENDIPITY_SABNZBD',
  secrets: ['API_KEY'],
  port: 8080,
  ask: 'How long until SAB is done?',
  use: 'see how fast usenet downloads are going in SABnzbd and when they finish.',
  change: 'media_control',
  access: (setting) => ({
    params: { output: 'json', apikey: setting('API_KEY') },
  }),
  read: async (from, { now }) => {
    const [queued, past] = await Promise.all([
      from.get('/api', { mode: 'queue', start: 0, limit: SHOWN }),
      from.get('/api', { mode: 'history', failed_only: 1, limit: SHOWN }),
    ])
    if (/api ?key/i.test(words(row(queued).error))) throw new ServiceRefused()
    const queue = row(row(queued).queue)
    const slots = rows(queue.slots)
    const total = count(queue.noofslots_total ?? queue.noofslots)
    const rate = (number(queue.kbpersec) ?? 0) * 1024
    const left = clock(queue.timeleft)
    const failed = rows(row(row(past).history).slots).filter(
      ({ completed }) =>
        now.getTime() / 1000 - (number(completed) ?? 0) < 86_400,
    )
    const paused = words(queue.status) === 'Paused'
    return {
      summary: [
        !total
          ? 'SABnzbd has nothing to download.'
          : paused
            ? `SABnzbd is paused with ${many(total, 'download')} waiting.`
            : `SABnzbd has ${many(total, 'download')}${rate > 1000 ? ` going at ${speed(rate)}${left ? `, with ${duration(left)} left` : ''}` : ' and nothing coming in right now'}.`,
        failed.length ? `${failed.length} failed in the last day.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      lines: [
        ...slots
          .slice(0, SHOWN)
          .map(
            (slot) =>
              `${words(slot.filename)}: ${joined(words(slot.status, 20).toLowerCase(), `${count(slot.percentage)}%`)}`,
          ),
        ...failed
          .slice(0, 3)
          .map((slot) => `Failed: ${words(slot.name) || 'one download'}`),
      ],
    }
  },
}

const TORRENT_BROKEN = new Set(['error', 'missingFiles'])
const TORRENT_COMING =
  /^(?:downloading|forcedDL|metaDL|forcedMetaDL|stalledDL|queuedDL|checkingDL|allocating)$/

const qbittorrent: AlexandriaService = {
  name: 'qbittorrent_queue',
  label: 'qBittorrent',
  prefix: 'SERENDIPITY_QBITTORRENT',
  secrets: ['USERNAME', 'PASSWORD'],
  port: 8080,
  ask: 'Are any torrents stuck?',
  use: 'see torrent downloads in qBittorrent, including stalled ones.',
  change: 'media_control',
  access: () => ({}),
  read: async (from, _question, setting) => {
    const signIn = await from.send('/api/v2/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        username: setting('USERNAME'),
        password: setting('PASSWORD'),
      }).toString(),
    })
    const said = await signIn.text().catch(() => '')
    const cookie = signIn.headers
      .getSetCookie()
      .map((entry) => entry.split(';')[0]!)
      .find((entry) => /^(?:QBT_)?SID/i.test(entry))
    if (/fail/i.test(said) || !cookie) throw new ServiceRefused()
    const headers = { Cookie: cookie }
    try {
      const list = await from.send('/api/v2/torrents/info', {
        method: 'GET',
        headers,
        params: { sort: 'added_on', reverse: 'true', limit: 500 },
      })
      const all = rows(await list.json().catch(() => null))
      const coming = all.filter(({ state }) =>
        TORRENT_COMING.test(words(state)),
      )
      const broken = all.filter(({ state }) => TORRENT_BROKEN.has(words(state)))
      const stalled = coming.filter(({ state }) => state === 'stalledDL')
      const rate = coming.reduce(
        (sum, { dlspeed }) => sum + (number(dlspeed) ?? 0),
        0,
      )
      const shown = [...broken, ...stalled, ...coming]
      return {
        summary: [
          coming.length
            ? `qBittorrent has ${many(coming.length, 'torrent')} coming down${rate > 1000 ? ` at ${speed(rate)}` : ''}${stalled.length ? `, and ${stalled.length} of them ${stalled.length === 1 ? 'is' : 'are'} stalled` : ''}.`
            : 'qBittorrent has nothing coming down.',
          broken.length
            ? `${many(broken.length, 'torrent')} ${broken.length === 1 ? 'has' : 'have'} an error.`
            : '',
        ]
          .filter(Boolean)
          .join(' '),
        lines: [...new Set(shown)].slice(0, SHOWN).map((torrent) => {
          const state = words(torrent.state)
          return `${words(torrent.name)}: ${joined(
            TORRENT_BROKEN.has(state)
              ? 'error'
              : state === 'stalledDL'
                ? 'stalled'
                : state === 'queuedDL'
                  ? 'waiting its turn'
                  : 'downloading',
            `${Math.floor((number(torrent.progress) ?? 0) * 100)}%`,
          )}`
        }),
      }
    } finally {
      await from
        .send('/api/v2/auth/logout', { method: 'POST', headers, body: '' })
        .then((response) => response.body?.cancel())
        .catch(() => {})
    }
  },
}

const apiKey = (setting: (name: string) => string) => ({
  headers: { 'X-Api-Key': setting('API_KEY') },
})

const prowlarr: AlexandriaService = {
  name: 'prowlarr_health',
  label: 'Prowlarr',
  prefix: 'SERENDIPITY_PROWLARR',
  secrets: ['API_KEY'],
  port: 9696,
  ask: 'Are my indexers working?',
  use: 'check whether the indexers, the sites downloads are searched on, are working in Prowlarr.',
  access: apiKey,
  read: async (from, { now }) => {
    const [indexers, statuses, health] = await Promise.all([
      from.get('/api/v1/indexer').then(rows),
      from.get('/api/v1/indexerstatus').then(rows),
      from.get('/api/v1/health').then(rows),
    ])
    const enabled = indexers.filter(({ enable }) => enable === true)
    const resting = new Map(
      statuses
        .filter(
          ({ disabledTill }) =>
            Date.parse(String(disabledTill ?? '')) > now.getTime(),
        )
        .map(({ indexerId }) => [indexerId, true]),
    )
    const down = enabled.filter(({ id }) => resting.has(id))
    const troubles = health.filter(({ type }) =>
      /^(?:warning|error)$/i.test(words(type)),
    )
    return {
      summary: !enabled.length
        ? 'Prowlarr has no indexers switched on.'
        : down.length
          ? `${enabled.length - down.length} of Prowlarr’s ${many(enabled.length, 'indexer')} ${enabled.length - down.length === 1 ? 'is' : 'are'} working. The rest are resting after failures.`
          : `All ${enabled.length} of Prowlarr’s indexers are working.`.replace(
              /^All 1 of Prowlarr’s indexers are/,
              'Prowlarr’s one indexer is',
            ),
      lines: [
        ...down
          .slice(0, SHOWN)
          .map((indexer) => `${words(indexer.name)}: resting after failures`),
        ...troubles.slice(0, 4).map(({ message }) => words(message, 180)),
      ],
    }
  },
}

/** Where a film or show stands, from the numbers the request app uses. */
export function mediaStanding(media: Row, request: Row = {}): string {
  if (request.status === 1) return 'waiting for approval'
  if (request.status === 3) return 'declined'
  switch (media.status) {
    case 5:
      return 'ready to watch'
    case 4:
      return 'partly here'
    case 3:
      return 'on its way'
    case 2:
      return 'requested'
    default:
      return request.status === 2 ? 'approved, not here yet' : 'not here'
  }
}

const seerr: AlexandriaService = {
  name: 'media_requests',
  label: 'Overseerr',
  prefix: 'SERENDIPITY_OVERSEERR',
  secrets: ['API_KEY'],
  port: 5055,
  ask: 'Do we have the movie Elf?',
  use: 'check whether a film or TV show is already here, and list what the household has requested.',
  arg: 'the title of the film or show, only if one is named',
  change: 'media_control',
  access: apiKey,
  read: async (from, { topic }) => {
    if (topic) {
      const found = rows(
        row(await from.get('/api/v1/search', { query: topic, page: 1 }))
          .results,
      ).filter(({ mediaType }) => mediaType === 'movie' || mediaType === 'tv')
      const shown = found.slice(0, 5)
      const here = shown.filter(({ mediaInfo }) =>
        [4, 5].includes(number(row(mediaInfo).status) ?? 0),
      )
      return {
        summary: !shown.length
          ? `I found no film or show called ${about(topic)}.`
          : here.length
            ? `Yes, ${many(here.length, 'match', 'matches')} for ${about(topic)} ${here.length === 1 ? 'is' : 'are'} here.`
            : `No, nothing called ${about(topic)} is here yet.`,
        lines: shown.map((item) => {
          const title = words(item.title) || words(item.name)
          const year = words(item.releaseDate ?? item.firstAirDate).slice(0, 4)
          const media = row(item.mediaInfo)
          const [request] = Array.isArray(media.requests) ? media.requests : []
          return `${title}${year ? ` (${year})` : ''}, ${item.mediaType === 'tv' ? 'show' : 'film'}: ${mediaStanding(media, row(request))}`
        }),
      }
    }
    const [counts, latest] = await Promise.all([
      from.get('/api/v1/request/count').then(row),
      from
        .get('/api/v1/request', { take: 6, skip: 0, sort: 'added' })
        .then((value) => rows(row(value).results)),
    ])
    const titled = await Promise.all(
      latest.map(async (request) => {
        const media = row(request.media)
        const show = (request.type ?? media.mediaType) === 'tv'
        const id = number(media.tmdbId)
        const detail = id
          ? row(
              await from
                .get(`/api/v1/${show ? 'tv' : 'movie'}/${id}`)
                .catch(() => null),
            )
          : {}
        const title = words(detail.title) || words(detail.name)
        const who = words(row(request.requestedBy).displayName, 40)
        return `${title || (show ? 'A show' : 'A film')}: ${mediaStanding(media, request)}${who ? `, asked for by ${who}` : ''}`
      }),
    )
    const waiting = count(counts.pending)
    const coming = count(counts.processing)
    return {
      summary: !count(counts.total)
        ? 'Nobody has requested a film or show yet.'
        : `${waiting ? `${many(waiting, 'request')} ${waiting === 1 ? 'is' : 'are'} waiting for your approval` : 'No request is waiting for your approval'}, and ${coming ? `${coming.toLocaleString('en-US')} ${coming === 1 ? 'is' : 'are'} on the way` : 'none is on the way'}.`,
      lines: titled,
    }
  },
}

async function tautulliData(
  from: ServiceReader,
  params: Record<string, string | number>,
) {
  const response = row(row(await from.get('/api/v2', params)).response)
  if (response.result !== 'success') {
    if (/api ?key/i.test(words(response.message))) throw new ServiceRefused()
    throw new ServiceSilent()
  }
  return row(response.data)
}

const tautulli: AlexandriaService = {
  name: 'plex_history',
  label: 'Tautulli',
  prefix: 'SERENDIPITY_TAUTULLI',
  secrets: ['API_KEY'],
  port: 8181,
  ask: 'What was watched last night?',
  use: 'say what is playing on Plex, and who watched what lately.',
  arg: 'the title of the film or show, only if one is named',
  access: (setting) => ({ params: { apikey: setting('API_KEY') } }),
  read: async (from, { topic, text }) => {
    const nowPlaying =
      !topic &&
      /\b(?:right now|now|currently|at the moment|(?:are|is|s) .{0,30}watching)\b/i.test(
        text.replace(/[’']/g, ''),
      ) &&
      !/\bbeen watching\b/i.test(text)
    if (nowPlaying) {
      const sessions = rows(
        (await tautulliData(from, { cmd: 'get_activity' })).sessions ?? [],
      )
      return {
        summary: sessions.length
          ? `${many(sessions.length, 'stream')} ${sessions.length === 1 ? 'is' : 'are'} going on Plex.`
          : 'Nobody is watching Plex right now.',
        lines: sessions
          .slice(0, SHOWN)
          .map(
            (item) =>
              `${words(item.friendly_name, 40) || 'Someone'}: ${words(item.full_title)}, ${count(item.progress_percent)}% through${item.state === 'paused' ? ', paused' : ''}`,
          ),
      }
    }
    const data = await tautulliData(from, {
      cmd: 'get_history',
      length: SHOWN,
      include_activity: 0,
      ...(topic ? { search: topic } : {}),
    })
    const plays = rows(data.data)
    const total = topic ? count(data.recordsFiltered) : plays.length
    return {
      summary: topic
        ? total
          ? `Plex shows ${many(total, 'play')} matching ${about(topic)}.`
          : `Nobody has watched ${about(topic)} on Plex.`
        : plays.length
          ? `Here are the last ${plays.length} things watched on Plex.`
          : 'Plex has no watch history yet.',
      lines: plays.map(
        (item) =>
          `${words(item.friendly_name, 40) || 'Someone'}: ${words(item.full_title)} (${joined(day(number(item.date)), `${count(item.percent_complete)}% watched`)})`,
      ),
    }
  },
}

const bazarr: AlexandriaService = {
  name: 'missing_subtitles',
  label: 'Bazarr',
  prefix: 'SERENDIPITY_BAZARR',
  secrets: ['API_KEY'],
  port: 6767,
  ask: 'Are any subtitles missing?',
  use: 'count the subtitles still missing for films and shows in Bazarr.',
  access: apiKey,
  read: async (from) => {
    const [badges, episodes, movies] = await Promise.all([
      from.get('/api/badges').then(row),
      from.get('/api/episodes/wanted', { start: 0, length: 4 }).then(row),
      from.get('/api/movies/wanted', { start: 0, length: 4 }).then(row),
    ])
    if (number(badges.episodes) === null) throw new ServiceSilent()
    const shows = count(badges.episodes)
    const films = count(badges.movies)
    const resting = count(badges.providers)
    const languages = (value: unknown) => names(value, 3)
    return {
      summary: [
        shows || films
          ? `Bazarr is still looking for subtitles for ${[shows ? many(shows, 'episode') : '', films ? many(films, 'film') : ''].filter(Boolean).join(' and ')}.`
          : 'No subtitles are missing.',
        resting
          ? `${many(resting, 'subtitle site')} ${resting === 1 ? 'is' : 'are'} resting after errors.`
          : '',
      ]
        .filter(Boolean)
        .join(' '),
      lines: [
        ...rows(movies.data ?? []).map(
          (item) =>
            `${words(item.title)}: ${languages(item.missing_subtitles)}`,
        ),
        ...rows(episodes.data ?? []).map(
          (item) =>
            `${words(item.seriesTitle)} ${words(item.episode_number)}: ${languages(item.missing_subtitles)}`,
        ),
      ],
    }
  },
}

const bookLine = (item: Row, extra = '') => {
  const metadata = row(row(item.media).metadata)
  const author = words(metadata.authorName) || names(metadata.authors)
  return `${words(metadata.title)}${author ? ` by ${author}` : ''}${extra}`
}

const audiobookshelf: AlexandriaService = {
  name: 'audiobooks',
  label: 'Audiobookshelf',
  prefix: 'SERENDIPITY_AUDIOBOOKSHELF',
  secrets: ['API_KEY'],
  port: 13378,
  ask: 'Do we have Dune on audiobook?',
  use: 'find an audiobook in the library, or say which ones are being listened to and which are new.',
  arg: 'the title or author, only if one is named',
  access: (setting) => ({
    headers: { Authorization: `Bearer ${setting('API_KEY')}` },
  }),
  read: async (from, { topic }) => {
    const libraries = rows(row(await from.get('/api/libraries')).libraries)
      .filter(({ mediaType }) => mediaType === 'book')
      .slice(0, 4)
    const path = (library: Row, rest: string) =>
      `/api/libraries/${encodeURIComponent(words(library.id))}/${rest}`
    if (topic) {
      const found = (
        await Promise.all(
          libraries.map((library) =>
            from.get(path(library, 'search'), { q: topic, limit: 6 }).then(row),
          ),
        )
      ).flatMap(({ book }) =>
        rows(book ?? []).map(({ libraryItem }) => row(libraryItem)),
      )
      return {
        summary: found.length
          ? `Yes, ${many(found.length, 'audiobook')} matching ${about(topic)}.`
          : `No audiobook here matches ${about(topic)}.`,
        lines: found.slice(0, SHOWN).map((item) => bookLine(item)),
      }
    }
    const [open, newest] = await Promise.all([
      from
        .get('/api/me/items-in-progress', { limit: 5 })
        .then((value) => rows(row(value).libraryItems)),
      Promise.all(
        libraries.map((library) =>
          from
            .get(path(library, 'items'), {
              limit: 4,
              page: 0,
              sort: 'addedAt',
              desc: 1,
              minified: 1,
            })
            .then(row),
        ),
      ),
    ])
    const total = newest.reduce((sum, { total }) => sum + count(total), 0)
    return {
      summary: `${many(total, 'audiobook')} on the shelf, and you have ${open.length ? `${open.length} started` : 'none started'}.`,
      lines: [
        ...open.map((item) => bookLine(item, ', started')),
        ...newest
          .flatMap(({ results }) => rows(results ?? []))
          .slice(0, 4)
          .map((item) => bookLine(item, ', new')),
      ],
    }
  },
}

const audiobookrequest: AlexandriaService = {
  name: 'audiobook_requests',
  label: 'AudioBookRequest',
  prefix: 'SERENDIPITY_AUDIOBOOKREQUEST',
  secrets: ['API_KEY'],
  port: 8000,
  ask: 'Which audiobook requests are waiting?',
  use: 'list audiobooks that were requested and have not arrived.',
  change: 'media_control',
  access: (setting) => ({
    headers: { Authorization: `Bearer ${setting('API_KEY')}` },
  }),
  read: async (from) => {
    const waiting = rows(
      await from.get('/api/requests', { filter: 'not_downloaded' }),
    )
    return {
      summary: waiting.length
        ? `${many(waiting.length, 'audiobook request')} ${waiting.length === 1 ? 'is' : 'are'} still waiting.`
        : 'No audiobook request is waiting.',
      lines: waiting.slice(0, SHOWN).map((entry) => {
        const book = row(entry.book)
        const author = names(book.authors)
        return `${words(book.title)}${author ? ` by ${author}` : ''}`
      }),
    }
  },
}

const calibre: AlexandriaService = {
  name: 'ebooks',
  label: 'Calibre',
  prefix: 'SERENDIPITY_CALIBRE',
  secrets: [],
  port: 8081,
  ask: 'Do I have the book Neuromancer?',
  use: 'find a book in the ebook library, or say which ones are new.',
  arg: 'the title or author, only if one is named',
  access: () => ({}),
  read: async (from, { topic }) => {
    const found = row(
      await from.get('/ajax/search', {
        query: topic ?? '',
        num: SHOWN,
        offset: 0,
        sort: 'timestamp',
        sort_order: 'desc',
      }),
    )
    const total = number(found.total_num)
    if (total === null || !Array.isArray(found.book_ids))
      throw new ServiceSilent()
    const ids = found.book_ids.filter((id) => Number.isSafeInteger(id))
    const books = ids.length
      ? row(await from.get('/ajax/books', { ids: ids.join(',') }))
      : {}
    return {
      summary: topic
        ? total
          ? `Yes, ${many(total, 'book')} matching ${about(topic)}.`
          : `No book here matches ${about(topic)}.`
        : `${many(total, 'book')} in the ebook library.${total ? ' These are the newest.' : ''}`,
      lines: ids.flatMap((id) => {
        const book = row(books[String(id)])
        const title = words(book.title)
        const author = names(book.authors)
        return title ? [`${title}${author ? ` by ${author}` : ''}`] : []
      }),
    }
  },
}

function ingredientLines(recipe: Row): string[] {
  const parts = rows(recipe.steps ?? []).flatMap(({ ingredients }) =>
    rows(ingredients ?? []).flatMap((item) => {
      const food = words(row(item.food).name, 60)
      if (!food || item.is_header === true) return []
      const amount = item.no_amount === true ? 0 : (number(item.amount) ?? 0)
      const unit = words(row(item.unit).name, 20)
      return [
        [amount ? String(Number(amount.toFixed(2))) : '', unit, food]
          .filter(Boolean)
          .join(' '),
      ]
    }),
  )
  const lines: string[] = []
  for (let at = 0; at < parts.length && lines.length < 6; at += 6)
    lines.push(parts.slice(at, at + 6).join(', '))
  return lines
}

const tandoor: AlexandriaService = {
  name: 'recipes',
  label: 'Tandoor',
  prefix: 'SERENDIPITY_TANDOOR',
  secrets: ['API_KEY'],
  port: 8080,
  ask: 'Any recipes with chickpeas?',
  use: 'find a recipe, today’s planned meals or the shopping list.',
  arg: 'the dish or ingredient, only if one is named',
  access: (setting) => ({
    headers: { Authorization: `Bearer ${setting('API_KEY')}` },
  }),
  read: async (from, { topic, text, now }) => {
    if (/\b(?:shopping list|grocer(?:y|ies))\b/i.test(text)) {
      const open = page(
        await from.get('/api/shopping-list-entry/', { page_size: 100 }),
      ).filter(({ checked }) => checked !== true)
      return {
        summary: open.length
          ? `${many(open.length, 'thing')} on the shopping list.`
          : 'The shopping list is empty.',
        lines: open.slice(0, 20).map((item) => {
          const amount = number(item.amount) ?? 0
          return [
            amount ? String(Number(amount.toFixed(2))) : '',
            words(row(item.unit).name, 20),
            words(row(item.food).name, 60),
          ]
            .filter(Boolean)
            .join(' ')
        }),
      }
    }
    if (
      /\bmeal ?plan|\bfor (?:dinner|lunch|breakfast|supper)\b|\bplanned\b/i.test(
        text,
      )
    ) {
      const week = /\b(?:week|plan)\b/i.test(text)
      const today = isoDay.format(now)
      const until = isoDay.format(new Date(now.getTime() + 7 * 86_400_000))
      const plans = page(
        await from.get('/api/meal-plan/', { from_date: today, to_date: until }),
      )
        .filter(
          ({ from_date }) => week || words(from_date).slice(0, 10) <= today,
        )
        .sort((a, b) => words(a.from_date).localeCompare(words(b.from_date)))
      return {
        summary: plans.length
          ? `${many(plans.length, 'meal')} planned ${week ? 'this week' : 'today'}.`
          : `Nothing is planned ${week ? 'this week' : 'today'}.`,
        lines: plans
          .slice(0, SHOWN)
          .map(
            (plan) =>
              `${joined(week && localDay(plan.from_date), words(row(plan.meal_type).name, 40)) || 'Meal'}: ${words(row(plan.recipe).name) || words(plan.title)}`,
          ),
      }
    }
    const answer = row(
      await from.get('/api/recipe/', {
        page: 1,
        page_size: SHOWN,
        ...(topic ? { query: topic } : { sort_order: '-created_at' }),
      }),
    )
    const found = rows(answer.results)
    const total = Math.max(count(answer.count), found.length)
    const time = (recipe: Row) =>
      count(recipe.working_time) + count(recipe.waiting_time)
    const line = (recipe: Row) =>
      `${words(recipe.name)}${time(recipe) ? `, ${time(recipe)} minutes` : ''}${count(recipe.servings) ? `, serves ${count(recipe.servings)}` : ''}`
    if (topic && found.length === 1 && number(found[0]!.id)) {
      const whole = row(await from.get(`/api/recipe/${found[0]!.id}/`))
      return {
        summary: `You have one recipe matching ${about(topic)}. Here is what goes in it.`,
        lines: [line(found[0]!), ...ingredientLines(whole)],
      }
    }
    return {
      summary: topic
        ? total
          ? `${many(total, 'recipe')} matching ${about(topic)}.`
          : `No recipe here matches ${about(topic)}.`
        : `${many(total, 'recipe')} in the book.${total ? ' These are the newest.' : ''}`,
      lines: found.map(line),
    }
  },
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]
const SEASON_STARTS: Record<string, number> = {
  spring: 3,
  summer: 6,
  fall: 9,
  autumn: 9,
  winter: 12,
}
/** The three months of the season that is over, or that has begun. */
function season(which: string, name: string, now: Date) {
  const today = isoDay.format(now)
  const first = SEASON_STARTS[name]!
  const span = (year: number) =>
    [first, first + 3].map((month) =>
      new Date(Date.UTC(year, month - 1, 1)).toISOString().slice(0, 10),
    )
  let year = Number(today.slice(0, 4))
  while (span(year)[which === 'last' ? 1 : 0]! > today) year--
  const [from, until] = span(year)
  return `after:${from} before:${until}`
}
/** "beach last summer" in the photo app’s own search words. */
export function photoSearch(topic: string, now: Date): string {
  const [year = 0, month = 1] = isoDay.format(now).split('-').map(Number)
  const since = (days: number) =>
    ` after:${isoDay.format(new Date(now.getTime() - days * 86_400_000))} `
  const last = month === 1 ? 12 : month - 1
  return tidy(topic)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\blast year\b/g, `year:${year - 1}`)
    .replace(/\bthis year\b/g, `year:${year}`)
    .replace(
      /\blast month\b/g,
      `month:${last} year:${month === 1 ? year - 1 : year}`,
    )
    .replace(/\bthis month\b/g, `month:${month} year:${year}`)
    .replace(/\blast week\b/g, since(14))
    .replace(/\bthis week\b/g, since(7))
    .replace(/\b(?:today|yesterday)\b/g, since(2))
    .replace(
      /\b(last|this) (spring|summer|fall|autumn|winter)\b/g,
      (_, which: string, name: string) => season(which, name, now),
    )
    .replace(
      new RegExp(`\\blast (${MONTHS.join('|')})\\b`, 'g'),
      (_, name: string) => {
        const found = MONTHS.indexOf(name) + 1
        return `month:${found} year:${found < month ? year : year - 1}`
      },
    )
    .split(/\s+/)
    .filter((word) => word && !/^(?:in|from|of|at|the|last|this)$/.test(word))
    .map((word) => {
      const named = MONTHS.indexOf(word)
      if (named >= 0) return `month:${named + 1}`
      const first = SEASON_STARTS[word]
      if (first) return `month:${first}|${(first % 12) + 1}|${(first % 12) + 2}`
      return /^(?:19|20)\d\d$/.test(word) ? `year:${word}` : word
    })
    .join(' ')
}

const PHOTO_PAGE = 100

const photoprism: AlexandriaService = {
  name: 'photos',
  label: 'PhotoPrism',
  prefix: 'SERENDIPITY_PHOTOPRISM',
  secrets: ['API_KEY'],
  port: 2342,
  ask: 'Any photos from the beach?',
  use: 'count and date the family photos of something, someplace or some month.',
  arg: 'what, where or when, only if named',
  access: (setting) => ({
    headers: { Authorization: `Bearer ${setting('API_KEY')}` },
  }),
  read: async (from, { topic, now }) => {
    const found = rows(
      await from.get('/api/v1/photos', {
        count: topic ? PHOTO_PAGE : SHOWN,
        offset: 0,
        merged: 'true',
        order: topic ? 'newest' : 'added',
        ...(topic ? { q: photoSearch(topic, now) } : {}),
      }),
    ).filter(({ Private }) => Private !== true)
    const lines = found
      .slice(0, SHOWN)
      .map((photo) =>
        joined(
          words(photo.Title) || 'Untitled',
          localDay(photo.TakenAtLocal),
          /^unknown$/i.test(words(photo.PlaceLabel))
            ? ''
            : words(photo.PlaceLabel, 60),
        ),
      )
    if (topic)
      return {
        summary: found.length
          ? `${found.length >= PHOTO_PAGE ? `At least ${PHOTO_PAGE}` : found.length} ${found.length === 1 ? 'photo' : 'photos'} matching ${about(topic)}.${found.length > SHOWN ? ' These are the latest.' : ''}`
          : `No photo here matches ${about(topic)}.`,
        lines,
      }
    const counts = row(row(await from.get('/api/v1/config')).count)
    const total = count(counts.all) || count(counts.photos)
    return {
      summary: total
        ? `${many(total, 'photo and video', 'photos and videos')} in PhotoPrism. These were added last.`
        : found.length
          ? 'These photos were added last.'
          : 'PhotoPrism has no photos yet.',
      lines,
    }
  },
}

const podgrab: AlexandriaService = {
  name: 'podcasts',
  label: 'Podgrab',
  prefix: 'SERENDIPITY_PODGRAB',
  secrets: [],
  port: 8080,
  ask: 'Any new podcast episodes?',
  use: 'list the newest podcast episodes, or find one by its title.',
  arg: 'words from the episode’s title, only if named',
  access: (setting) =>
    setting('PASSWORD')
      ? { headers: { Authorization: basic('podgrab', setting('PASSWORD')) } }
      : {},
  read: async (from, { topic, now }) => {
    const answer = row(
      await from.get('/podcastitems', {
        page: 1,
        count: topic ? SHOWN : 20,
        sorting: 'release_desc',
        ...(topic ? { q: topic } : {}),
      }),
    )
    const episodes = rows(answer.podcastItems)
    const fresh = episodes.filter(
      ({ PubDate }) =>
        now.getTime() - Date.parse(String(PubDate ?? '')) < 7 * 86_400_000,
    )
    const total = Math.max(
      count(row(answer.filter).totalCount),
      episodes.length,
    )
    const shown = topic ? episodes : fresh.length ? fresh : episodes
    return {
      summary: topic
        ? total
          ? `${many(total, 'episode')} matching ${about(topic)}.`
          : `No podcast episode matches ${about(topic)}.`
        : fresh.length
          ? `${fresh.length >= 20 ? 'At least 20 episodes' : many(fresh.length, 'episode')} came out this week.`
          : 'No podcast episode came out this week.',
      lines: shown
        .slice(0, SHOWN)
        .map((episode) =>
          joined(
            [words(row(episode.Podcast).Title, 60), words(episode.Title)]
              .filter(Boolean)
              .join(': '),
            day(episode.PubDate),
            episode.IsPlayed === true && 'played',
          ),
        ),
    }
  },
}

const lidarr: AlexandriaService = {
  name: 'lidarr_queue',
  label: 'Lidarr',
  prefix: 'SERENDIPITY_LIDARR',
  secrets: ['API_KEY'],
  port: 8686,
  ask: 'Is any music downloading?',
  use: 'see music downloads in Lidarr, including stalled or failed ones.',
  change: 'media_control',
  access: apiKey,
  read: async (from) => {
    const answer = row(
      await from.get('/api/v1/queue', { page: 1, pageSize: 50 }),
    )
    const queue = rows(answer.records)
    const total = Math.max(count(answer.totalRecords), queue.length)
    const wrong = queue.filter(
      (item) =>
        /^(?:warning|error)$/i.test(words(item.trackedDownloadStatus)) ||
        /^failed$/i.test(words(item.status)),
    )
    return {
      summary: !total
        ? 'Lidarr has nothing in its download queue.'
        : wrong.length
          ? `Lidarr has ${many(wrong.length, 'download')} needing attention, out of ${total}.`
          : `Lidarr has ${many(total, 'download')} and none is stalled.`,
      lines: (wrong.length ? wrong : queue).slice(0, SHOWN).map((item) => {
        const size = number(item.size) ?? 0
        const left = number(item.sizeleft) ?? size
        return `${words(item.title)}: ${joined(words(item.status, 20), size > 0 && `${Math.round((1 - left / size) * 100)}%`)}`
      }),
      partial: total > queue.length,
    }
  },
}

const jellyfin: AlexandriaService = {
  name: 'jellyfin_library',
  label: 'Jellyfin',
  prefix: 'SERENDIPITY_JELLYFIN',
  secrets: ['API_KEY'],
  port: 8096,
  ask: 'Sabrina, what’s new in Jellyfin?',
  use: 'find a title in Jellyfin, or say what is new there.',
  arg: 'the title, only if one is named',
  mature: true,
  access: (setting) => ({
    headers: {
      Authorization: `MediaBrowser Token="${setting('API_KEY').replace(/[^\w-]/g, '')}"`,
    },
  }),
  read: async (from, { topic }) => {
    const answer = row(
      await from.get('/Items', {
        recursive: 'true',
        includeItemTypes: 'Movie,Series,Video',
        limit: SHOWN,
        ...(topic
          ? { searchTerm: topic }
          : { sortBy: 'DateCreated', sortOrder: 'Descending' }),
      }),
    )
    const found = rows(answer.Items)
    const total = Math.max(count(answer.TotalRecordCount), found.length)
    return {
      summary: topic
        ? total
          ? `${many(total, 'title')} in Jellyfin matching ${about(topic)}.`
          : `Nothing in Jellyfin matches ${about(topic)}.`
        : `${many(total, 'title')} in Jellyfin.${total ? ' These are the newest.' : ''}`,
      lines: found.map(
        (item) =>
          `${words(item.Name)}${count(item.ProductionYear) ? ` (${count(item.ProductionYear)})` : ''}`,
      ),
    }
  },
}

/** Warnings about the machine itself. Anything about one app, container,
 * database or website is left out, because not all of them are hers to see. */
const MACHINE =
  /^(?:system|mem|disk|disk_space|disk_inodes|md|cpu|cpufreq|nvme|smartctl|smartd|sensors|zfspool|btrfs|power_supply|timex)[._]/

const netdata: AlexandriaService = {
  name: 'server_drives',
  label: 'Netdata',
  prefix: 'SERENDIPITY_NETDATA',
  secrets: [],
  port: 19999,
  ask: 'Which drive is the fullest?',
  use: 'see how full Alexandria’s drives are, and any warnings about the machine.',
  access: () => ({}),
  read: async (from) => {
    const [charts, raised] = await Promise.all([
      from
        .get('/api/v1/allmetrics', { format: 'json', filter: 'disk_space*' })
        .then(row),
      from.get('/api/v1/alarms').then(row),
    ])
    const drives = Object.values(charts)
      .map(row)
      .flatMap((chart) => {
        const mount = /^(?:\/host(?:\/root)?)?\/mnt\/([\w-]+)$/.exec(
          words(chart.family),
        )?.[1]
        if (
          chart.context !== 'disk.space' ||
          !mount ||
          ['user0', 'disks', 'remotes', 'addons', 'rootshare'].includes(mount)
        )
          return []
        const dimension = (name: string) =>
          number(row(row(chart.dimensions)[name]).value)
        const free = dimension('avail')
        const used = dimension('used')
        return free === null || used === null || free + used <= 0
          ? []
          : [{ mount, free, total: free + used }]
      })
      .sort((a, b) => a.free / a.total - b.free / b.total)
    const whole = drives.find(({ mount }) => mount === 'user')
    const single = drives.filter(({ mount }) => mount !== 'user')
    const alarms = Object.values(row(raised.alarms))
      .map(row)
      .filter(
        ({ status, chart, context }) =>
          /^(?:WARNING|CRITICAL)$/.test(words(status)) &&
          MACHINE.test(words(context) || words(chart)),
      )
    const tight = single.filter(({ free, total }) => free / total < 0.05)
    return {
      summary: [
        whole
          ? `Alexandria has ${space(whole.free)} free of ${space(whole.total)}.`
          : single.length
            ? `I can see ${many(single.length, 'drive')} on Alexandria.`
            : 'Netdata answers, but it doesn’t show me the drives.',
        tight.length
          ? `${many(tight.length, 'drive')} ${tight.length === 1 ? 'is' : 'are'} nearly full.`
          : '',
        alarms.length
          ? `${many(alarms.length, 'warning')} about the machine.`
          : 'No warnings about the machine.',
      ]
        .filter(Boolean)
        .join(' '),
      lines: [
        ...alarms
          .slice(0, 4)
          .map(
            (alarm) =>
              `${alarm.status === 'CRITICAL' ? 'Serious' : 'Warning'}: ${words(alarm.summary) || words(alarm.info) || words(alarm.name).replace(/_/g, ' ')}${words(alarm.value_string, 30) ? ` (${words(alarm.value_string, 30)})` : ''}`,
          ),
        ...single
          .slice(0, SHOWN)
          .map(
            ({ mount, free, total }) =>
              `${mount}: ${space(free)} free of ${space(total)}`,
          ),
      ],
      partial: !drives.length,
    }
  },
}

/** Apps she may name. Everything else that runs there, such as websites and
 * databases, is left out without a word, so nothing private can slip in. */
const KNOWN_APPS =
  /(?:^|\/)(?:[\w.-]*(?:plex|jellyfin|sonarr|radarr|lidarr|prowlarr|bazarr|kapowarr|sabnzbd|qbittorrent|overseerr|jellyseerr|seerr|tautulli|audiobookshelf|audiobookrequest|calibre|calibre-web|photoprism|podgrab|komga|ubooquity|yacreader|organizr|ownfoil|netdata|dozzle|traefik|authelia|flaresolverr|kind_robots|kind-robots|rainbow_butterflies|rainbow-butterflies)[\w.-]*|vabene1111\/recipes)(?=[:@]|$)/i

export function knownApp(image: unknown): boolean {
  const name = words(image, 300)
  return (
    KNOWN_APPS.test(name) &&
    !/(?:mariadb|mysql|postgres|redis|wordpress|nginx|adminer)/i.test(name)
  )
}

const dozzle: AlexandriaService = {
  name: 'server_containers',
  label: 'Dozzle',
  prefix: 'SERENDIPITY_DOZZLE',
  secrets: [],
  port: 8080,
  ask: 'Are any containers down?',
  use: 'check whether the apps on Alexandria are running, stopped or unhealthy.',
  access: () => ({}),
  read: async (from, { now }) => {
    const apps = rows(
      await from.event('/api/events/stream', 'containers-changed'),
    )
      .filter(({ image }) => knownApp(image))
      .map((app) => ({
        name: words(app.name, 60),
        state: words(app.state, 20).toLowerCase(),
        health: words(app.health, 20).toLowerCase(),
        minutes:
          (now.getTime() - Date.parse(String(app.startedAt ?? ''))) / 60_000,
      }))
    const down = apps.filter(({ state }) => state !== 'running')
    const sick = apps.filter(
      ({ state, health }) => state === 'running' && health === 'unhealthy',
    )
    const fresh = apps.filter(
      ({ state, minutes }) => state === 'running' && minutes < 30,
    )
    return {
      summary: !apps.length
        ? 'Dozzle answers, but I don’t recognize any of the apps it shows.'
        : [
            down.length || sick.length
              ? `${apps.length - down.length - sick.length} of the ${many(apps.length, 'app')} I know on Alexandria are fine.`
              : `All ${many(apps.length, 'app')} I know on Alexandria are running.`,
            down.length
              ? `${down.length} ${down.length === 1 ? 'is' : 'are'} down.`
              : '',
            sick.length
              ? `${sick.length} ${sick.length === 1 ? 'is' : 'are'} running but unwell.`
              : '',
          ]
            .filter(Boolean)
            .join(' '),
      lines: [
        ...down.map(({ name, state }) => `${name}: ${state || 'stopped'}`),
        ...sick.map(
          ({ name }) => `${name}: running, but failing its own check`,
        ),
        ...fresh.map(({ name }) => `${name}: started in the last half hour`),
      ]
        .slice(0, 12)
        .concat('I only look at apps I know, not at websites or databases.'),
    }
  },
}

export const ALEXANDRIA_SERVICES: readonly AlexandriaService[] = [
  sabnzbd,
  qbittorrent,
  lidarr,
  prowlarr,
  seerr,
  tautulli,
  bazarr,
  audiobookshelf,
  audiobookrequest,
  calibre,
  tandoor,
  photoprism,
  podgrab,
  jellyfin,
  netdata,
  dozzle,
]

export const serviceSettings = (service: AlexandriaService) => [
  `${service.prefix}_URL`,
  ...service.secrets.map((name) => `${service.prefix}_${name}`),
]

/** The way in to one app, for the one thing the owner may confirm there. */
export function alexandriaReader(
  name: string,
  env: (name: string) => string,
  request?: typeof fetch,
) {
  const service = ALEXANDRIA_SERVICES.find((entry) => entry.name === name)
  if (!service || serviceSettings(service).some((one) => !env(one))) return null
  const setting = (one: string) => env(`${service.prefix}_${one}`)
  return serviceReader({
    ...service.access(setting),
    endpoint: setting('URL'),
    request,
  })
}

export type AlexandriaOutcome =
  | ({ state: 'ok' } & AlexandriaAnswer)
  | { state: 'unconfigured' | 'unauthorized' | 'unavailable' }

/** Asks one service one thing. Never throws. */
export async function readAlexandriaService(
  service: AlexandriaService,
  question: AlexandriaQuestion,
  env: (name: string) => string,
  request?: typeof fetch,
): Promise<AlexandriaOutcome> {
  if (serviceSettings(service).some((name) => !env(name)))
    return { state: 'unconfigured' }
  const setting = (name: string) => env(`${service.prefix}_${name}`)
  try {
    const from = alexandriaReader(service.name, env, request)!
    return { state: 'ok', ...(await service.read(from, question, setting)) }
  } catch (error) {
    return {
      state: error instanceof ServiceRefused ? 'unauthorized' : 'unavailable',
    }
  }
}
