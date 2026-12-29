// server/utils/mediaRequestApps.ts
//
// The two apps that take requests (serendipity/t-072): finding the exact film,
// show or audiobook, and sending one that the owner confirmed. When to do
// either is decided in serendipityMediaRequest.ts.
import type { MediaAsk, MediaChoice } from '@/utils/serendipityMediaRequest'
import { tidy } from '@/utils/serendipityLibraryTopic'
import { mediaStanding } from './alexandriaServices'
import { ServiceRefused, type ServiceReader } from './serviceRead'

const CHOICES = 4

type Row = Record<string, unknown>
const row = (value: unknown): Row =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Row)
    : {}
const rows = (value: unknown): Row[] =>
  Array.isArray(value) ? value.map(row) : []
const text = (value: unknown) =>
  typeof value === 'string' ? tidy(value).slice(0, 160) : ''
const plain = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/^(?:the|a|an) /, '')
    .trim()

export type MediaFound = { choices: MediaChoice[]; here: string[] }

/** Exact titles first. When one fits the words exactly, the rest are noise,
 * unless it shares its name with another. */
function closest<T extends { title: string }>(items: T[], title: string) {
  const same = items.filter((item) => plain(item.title) === plain(title))
  return (same.length ? same : items).slice(0, CHOICES)
}

/** How a film or show stands, and which seasons nobody asked for yet. */
async function screenItem(
  from: ServiceReader,
  kind: 'film' | 'show',
  id: string,
  season: number | null,
) {
  const detail = row(
    await from.get(`/api/v1/${kind === 'film' ? 'movie' : 'tv'}/${id}`),
  )
  const media = row(detail.mediaInfo)
  const standing = Number(media.status) || 1
  if (kind === 'film')
    return { open: standing < 2 || standing > 5, seasons: [], media, known: [] }
  const taken = new Set([
    ...rows(media.seasons)
      .filter(({ status }) => [2, 3, 4, 5].includes(Number(status)))
      .map(({ seasonNumber }) => Number(seasonNumber)),
    ...rows(media.requests)
      .filter(({ status }) => status !== 3)
      .flatMap((request) =>
        rows(request.seasons).map(({ seasonNumber }) => Number(seasonNumber)),
      ),
  ])
  const known = rows(detail.seasons)
    .map(({ seasonNumber }) => Number(seasonNumber))
    .filter((number) => Number.isSafeInteger(number) && number > 0)
  const seasons = known.filter(
    (number) => !taken.has(number) && (season === null || number === season),
  )
  return { open: seasons.length > 0, seasons, media, known }
}

export async function findOnScreen(
  from: ServiceReader,
  ask: MediaAsk,
): Promise<MediaFound> {
  const results = rows(
    row(await from.get('/api/v1/search', { query: ask.title, page: 1 }))
      .results,
  ).flatMap((item) => {
    const kind =
      item.mediaType === 'movie'
        ? ('film' as const)
        : item.mediaType === 'tv'
          ? ('show' as const)
          : null
    const title = text(item.title) || text(item.name)
    return kind &&
      title &&
      Number.isSafeInteger(item.id) &&
      (!ask.kind || ask.kind === kind)
      ? [
          {
            kind,
            id: String(item.id),
            title,
            year: text(item.releaseDate ?? item.firstAirDate).slice(0, 4),
            by: '',
          },
        ]
      : []
  })
  const found: MediaFound = { choices: [], here: [] }
  for (const item of closest(results, ask.title)) {
    const { open, seasons, media, known } = await screenItem(
      from,
      item.kind,
      item.id,
      item.kind === 'show' ? ask.season : null,
    )
    if (open) found.choices.push({ ...item, seasons })
    else
      found.here.push(
        `${item.title}${item.year ? ` (${item.year})` : ''}: ${
          item.kind === 'show' && ask.season
            ? known.includes(ask.season)
              ? `season ${ask.season} is already here or on its way`
              : `I can’t find a season ${ask.season}`
            : mediaStanding(media)
        }`,
      )
  }
  return found
}

export async function findAudiobook(
  from: ServiceReader,
  ask: MediaAsk,
): Promise<MediaFound> {
  const [title = '', by = ''] = ask.title.split(/ by /)
  const results = rows(
    await from.get('/api/search', {
      q: `${title} ${by}`.trim(),
      num_results: 8,
    }),
  ).flatMap((entry) => {
    const book = entry.book ? row(entry.book) : entry
    const id = text(book.asin)
    return /^[A-Z0-9]{6,20}$/i.test(id) && text(book.title)
      ? [
          {
            kind: 'audiobook' as const,
            id,
            title: text(book.title),
            year: text(book.release_date).slice(0, 4),
            by: (Array.isArray(book.authors) ? book.authors : [])
              .map(text)
              .filter(Boolean)
              .slice(0, 2)
              .join(' and '),
            seasons: [],
            done: book.downloaded === true || book.fulfilled === true,
            asked: rows(entry.requests).length > 0,
          },
        ]
      : []
  })
  const found: MediaFound = { choices: [], here: [] }
  for (const { done, asked, ...item } of closest(results, title)) {
    if (done || asked)
      found.here.push(
        `${item.title}${item.by ? ` by ${item.by}` : ''}: ${done ? 'already here' : 'already requested'}`,
      )
    else found.choices.push(item)
  }
  return found
}

type Sent = { status: 'DONE' | 'FAILED'; say: string }

/** Sends one confirmed request. Anything unclear is said as unclear. */
export async function sendMediaRequest(
  from: ServiceReader,
  choice: MediaChoice,
): Promise<Sent> {
  const failed = (say: string): Sent => ({ status: 'FAILED', say })
  const audiobook = choice.kind === 'audiobook'
  const label = audiobook ? 'AudioBookRequest' : 'Overseerr'
  if (!audiobook) {
    // It may have arrived, or been asked for, since it was offered.
    try {
      const now = await screenItem(
        from,
        choice.kind as 'film' | 'show',
        choice.id,
        null,
      )
      if (
        !now.open ||
        !choice.seasons.every((season) => now.seasons.includes(season))
      )
        return failed(
          'That changed since I showed it to you, so I requested nothing. Ask me for it again.',
        )
    } catch {
      return failed(`${label} didn’t answer, so I requested nothing.`)
    }
  }
  let response: Response
  try {
    response = await from.send(
      audiobook
        ? `/api/requests/${encodeURIComponent(choice.id)}`
        : '/api/v1/request',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: audiobook
          ? ''
          : JSON.stringify({
              mediaType: choice.kind === 'film' ? 'movie' : 'tv',
              mediaId: Number(choice.id),
              ...(choice.kind === 'show' ? { seasons: choice.seasons } : {}),
            }),
        expected: [400, 403, 404, 409, 422],
      },
    )
  } catch (error) {
    return failed(
      error instanceof ServiceRefused
        ? `${label} refused my key, so nothing was requested.`
        : `${label} didn’t confirm it. It may still have gone through, so look there before you ask me again.`,
    )
  }
  if (response.status === 409)
    return failed(`${label} says that was already requested.`)
  if (!response.ok)
    return failed(
      response.status === 403
        ? `${label} doesn’t allow that request, so nothing was requested.`
        : `${label} turned that down, so nothing was requested.`,
    )
  const made = row(await response.json().catch(() => null))
  return {
    status: 'DONE',
    say:
      !audiobook && made.status === 1
        ? 'Requested. It still needs approval in Overseerr.'
        : `Requested. You can take it back in ${label}.`,
  }
}
