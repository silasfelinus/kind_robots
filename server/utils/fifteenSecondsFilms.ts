// /server/utils/fifteenSecondsFilms.ts
//
// How films are read: the public shelf that Rainbow Butterflies shows, and the
// admin's view with the steps still to go.
import { createError, getRouterParam, type H3Event } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { getMediaViewerAccessContext } from './artImageAccess'
import { rainbowForumThreadUrl } from '~/utils/agentAutoPostRules'
import {
  FILM_OPEN_STATUSES,
  parseFilmDoc,
  type FilmDoc,
} from '~/utils/fifteenSeconds'

type FilmRow = Prisma.FifteenSecondsFilmGetPayload<Record<string, never>>

export const PUBLIC_FILM = {
  status: 'DONE',
  isPublic: true,
  roomId: null,
  uprightArtImageId: { not: null },
} satisfies Prisma.FifteenSecondsFilmWhereInput

export function readFilmId(event: H3Event): number {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'Invalid film id.' })
  }
  return id
}

/** A film on the public shelf, or any finished film for its owner. One from a
 * private film board is not found here, whoever asks. */
export async function viewableFilm(event: H3Event): Promise<FilmRow> {
  const film = await prisma.fifteenSecondsFilm.findFirst({
    where: {
      id: readFilmId(event),
      status: 'DONE',
      roomId: null,
      uprightArtImageId: { not: null },
    },
  })
  const allowed =
    film?.isPublic ||
    (film && (await getMediaViewerAccessContext(event)).userId === film.userId)
  if (!film || !allowed) {
    throw createError({ statusCode: 404, message: 'Film not found.' })
  }
  return film
}

function shots(doc: FilmDoc) {
  return doc.shots
    .filter((shot) => !shot.dropped)
    .map(({ picture, motion }) => ({ picture, motion }))
}

export function publicFilmDto(film: FilmRow) {
  const base = `/api/v1/fifteen-seconds/${film.id}`
  return {
    id: film.id,
    title: film.title,
    logline: film.logline,
    director: film.directorName,
    directorId: film.directorId,
    author: film.authorName,
    finishedAt: film.finishedAt,
    videoPath: `${base}/video`,
    widePath: film.wideArtImageId ? `${base}/video?shape=wide` : null,
    posterPath: film.posterArtImageId ? `${base}/poster` : null,
    ideaUrl: film.ideaChatId ? rainbowForumThreadUrl(film.ideaChatId) : null,
    threadUrl: film.chatId ? rainbowForumThreadUrl(film.chatId) : null,
    shots: shots(parseFilmDoc(film.doc)),
  }
}

export type FilmProgress = { label: string; done: number; total: number }

export function filmProgress(film: FilmRow, doc: FilmDoc): FilmProgress {
  const kept = doc.shots.filter((shot) => !shot.dropped)
  switch (film.status) {
    case 'WRITING':
      return { label: 'Writing the shots', done: 0, total: 1 }
    case 'STILLS':
      return {
        label: 'Painting the shots',
        done: kept.filter((shot) => shot.stillArtImageId).length,
        total: doc.shots.length,
      }
    case 'CLIPS':
      return {
        label: 'Bringing them to life',
        done: kept.filter((shot) => shot.clipArtImageId || shot.clipLost)
          .length,
        total: kept.length,
      }
    case 'CUTTING':
      return { label: 'Joining the film', done: 0, total: 1 }
    default:
      return { label: '', done: 1, total: 1 }
  }
}

/** Endings the film maker words itself. Anything else a film stopped on may
 * hold a path or a prompt, and is for its owner's log only. */
const OWN_WORDS =
  /^(No usable script|Too few pictures could be made for a film|None of the clips could be made|The film could not be joined|This idea can't be filmed)\b/

/** What the public forum's directors are up to: the film being made, or how
 * the newest one ended when it never became a film. */
export async function filmsNow() {
  const film = await prisma.fifteenSecondsFilm.findFirst({
    where: { roomId: null, isPublic: true, status: { not: 'CANCELLED' } },
    orderBy: { id: 'desc' },
  })
  const open = (FILM_OPEN_STATUSES as readonly string[]).includes(
    film?.status ?? '',
  )
  if (!film || (!open && film.status !== 'FAILED')) return null
  return {
    state: open ? ('MAKING' as const) : ('STOPPED' as const),
    director: film.directorName,
    directorId: film.directorId,
    startedAt: film.createdAt,
    progress: open ? filmProgress(film, parseFilmDoc(film.doc)) : null,
    reason: open
      ? null
      : (film.error?.match(OWN_WORDS)?.[0] ??
        'Something went wrong on the way'),
  }
}

export function adminFilmDto(film: FilmRow) {
  const doc = parseFilmDoc(film.doc)
  return {
    ...publicFilmDto(film),
    status: film.status,
    isPublic: film.isPublic,
    error: film.error,
    createdAt: film.createdAt,
    idea: doc.idea,
    progress: filmProgress(film, doc),
    stillIds: doc.shots
      .filter((shot) => !shot.dropped)
      .map((shot) => shot.stillArtImageId),
  }
}
