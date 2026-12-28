// /server/utils/forumRoomFilms.ts
//
// Films of a private film board. Their rows are FifteenSecondsFilm rows with a
// roomId, and every file, from the first still to the finished cut, is a
// ForumRoomFilmFile: never an ArtImage, so no gallery, feed, search or public
// film page can reach one. Pages read them through readableRoom() only.
import prisma from './prisma'
import { cancelTextJob } from './textJobQueue'
import type { ArtImageBytes } from './artImageBytes'
import { filmProgress, type FilmProgress } from './fifteenSecondsFilms'
import type { ForumRoomInfo } from './forumRooms'
import type { ArtImage } from '~/prisma/generated/prisma/client'
import {
  FILM_OPEN_STATUSES,
  filmJobIds,
  parseFilmDoc,
} from '~/utils/fifteenSeconds'

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

/** What a private film's ArtJob carries, sealed, to find its way back. */
export const FORUM_FILM_TAG = 'forumFilmId'

export type FilmFilePart = 'WORK' | 'UPRIGHT' | 'WIDE' | 'POSTER'

/** Take in a still, clip or song the home computer handed in. The upload is
 * deleted by the caller, in the same transaction. */
export async function keepPrivateFilmFile(
  tx: Pick<Tx, 'fifteenSecondsFilm' | 'forumRoomFilmFile'>,
  input: { artJobId: number; filmId: number },
  uploaded: Pick<ArtImage, 'imageData' | 'fileType'>,
): Promise<void> {
  const film = await tx.fifteenSecondsFilm.findUnique({
    where: { id: input.filmId },
    select: { roomId: true, status: true },
  })
  const open = (FILM_OPEN_STATUSES as readonly string[]).includes(
    film?.status ?? '',
  )
  if (!film?.roomId || !open || !uploaded.imageData) return
  const raw = uploaded.imageData
  const base64 = raw.startsWith('data:') ? raw.slice(raw.indexOf(',') + 1) : raw
  await tx.forumRoomFilmFile.create({
    data: {
      roomId: film.roomId,
      filmId: input.filmId,
      part: 'WORK',
      artJobId: input.artJobId,
      fileType: uploaded.fileType.toLowerCase().slice(0, 8),
      data: new Uint8Array(Buffer.from(base64, 'base64')),
    },
    select: { id: true },
  })
}

/** The files that finished renders left, by ArtJob id. */
export async function privateFilmFileIds(
  filmId: number,
  jobIds: readonly number[],
): Promise<Map<number, number>> {
  const files = await prisma.forumRoomFilmFile.findMany({
    where: { filmId, artJobId: { in: [...jobIds] } },
    select: { id: true, artJobId: true },
  })
  return new Map(files.map((file) => [file.artJobId!, file.id]))
}

export async function readPrivateFilmFile(
  filmId: number,
  fileId: number | null | undefined,
): Promise<ArtImageBytes | null> {
  if (!fileId) return null
  const file = await prisma.forumRoomFilmFile.findFirst({
    where: { id: fileId, filmId },
    select: { data: true, fileType: true },
  })
  return file
    ? {
        base64: Buffer.from(file.data).toString('base64'),
        fileType: file.fileType === 'jpg' ? 'jpeg' : file.fileType,
      }
    : null
}

export async function storePrivateCut(
  film: { id: number; roomId: number },
  parts: ReadonlyArray<{ part: FilmFilePart; bytes: Buffer; fileType: string }>,
): Promise<void> {
  // A join that is done again replaces what the last one left.
  await dropPrivateCut(film.id)
  for (const { part, bytes, fileType } of parts) {
    await prisma.forumRoomFilmFile.create({
      data: {
        roomId: film.roomId,
        filmId: film.id,
        part,
        fileType,
        data: new Uint8Array(bytes),
      },
      select: { id: true },
    })
  }
}

export async function dropPrivateCut(filmId: number): Promise<void> {
  await prisma.forumRoomFilmFile.deleteMany({
    where: { filmId, part: { not: 'WORK' } },
  })
}

/** The stills, clips and song are only needed until the film is joined. */
export async function dropPrivateWork(filmId: number): Promise<void> {
  await prisma.forumRoomFilmFile.deleteMany({
    where: { filmId, part: 'WORK' },
  })
}

/** Erase films of a private board, with their files and whatever is still
 * waiting to be drawn for them. */
export async function erasePrivateFilms(
  tx: Tx,
  where: { roomIds: readonly number[] } | { filmIds: readonly number[] },
): Promise<void> {
  const films = await tx.fifteenSecondsFilm.findMany({
    where:
      'roomIds' in where
        ? { roomId: { in: [...where.roomIds] } }
        : { id: { in: [...where.filmIds] }, roomId: { not: null } },
    select: { id: true, userId: true, doc: true },
  })
  if (!films.length) return
  const ids = films.map((film) => film.id)
  await tx.artJob.updateMany({
    where: {
      id: { in: films.flatMap((film) => filmJobIds(parseFilmDoc(film.doc))) },
      userId: { in: films.map((film) => film.userId) },
      status: 'PENDING',
    },
    data: { status: 'CANCELLED' },
  })
  await tx.forumRoomFilmFile.deleteMany({ where: { filmId: { in: ids } } })
  await tx.fifteenSecondsFilm.deleteMany({ where: { id: { in: ids } } })
}

export type RoomFilmView = { id: number; title: string; hasWide: boolean }

/** The finished films that posts of one private board show, by film id. */
export async function roomFilmViews(
  roomId: number,
  filmIds: readonly number[],
): Promise<Map<number, RoomFilmView>> {
  if (!filmIds.length) return new Map()
  const [films, wide] = await Promise.all([
    prisma.fifteenSecondsFilm.findMany({
      where: { id: { in: [...filmIds] }, roomId, status: 'DONE' },
      select: { id: true, title: true },
    }),
    prisma.forumRoomFilmFile.findMany({
      where: { filmId: { in: [...filmIds] }, roomId, part: 'WIDE' },
      select: { filmId: true },
    }),
  ])
  return new Map(
    films.map((film) => [
      film.id,
      { ...film, hasWide: wide.some((file) => file.filmId === film.id) },
    ]),
  )
}

export type RoomFilmInWorks = {
  id: number
  title: string
  director: string
  progress: FilmProgress
}

/** The film being made in a private board right now, for its owner. */
export async function roomFilmInWorks(
  room: ForumRoomInfo,
): Promise<RoomFilmInWorks | null> {
  if (!room.isPrivate || !room.isFilms || !room.id) return null
  const film = await prisma.fifteenSecondsFilm.findFirst({
    where: { roomId: room.id, status: { in: [...FILM_OPEN_STATUSES] } },
    orderBy: { id: 'desc' },
  })
  return film
    ? {
        id: film.id,
        title: film.title,
        director: film.directorName,
        progress: filmProgress(film, parseFilmDoc(film.doc)),
      }
    : null
}

/** One file of a finished film in a private board its owner has open. */
export async function roomFilmFile(
  room: ForumRoomInfo,
  filmId: number,
  part: Exclude<FilmFilePart, 'WORK'>,
) {
  if (!room.isPrivate || !room.id) return null
  const film = await prisma.fifteenSecondsFilm.findFirst({
    where: { id: filmId, roomId: room.id, status: 'DONE' },
    select: { id: true, title: true },
  })
  const file = film
    ? await prisma.forumRoomFilmFile.findFirst({
        where: { filmId, roomId: room.id, part },
        select: { id: true, fileType: true },
      })
    : null
  return film && file ? { ...file, title: film.title } : null
}

/** Stop a film that is still being made. */
export async function stopRoomFilm(
  room: ForumRoomInfo,
  filmId: number,
): Promise<boolean> {
  if (!room.isPrivate || !room.id) return false
  const film = await prisma.fifteenSecondsFilm.findFirst({
    where: {
      id: filmId,
      roomId: room.id,
      status: { in: [...FILM_OPEN_STATUSES] },
    },
    select: { id: true, textJobId: true, botRunId: true },
  })
  if (!film) return false
  await prisma.$transaction(async (tx) => {
    await tx.forumBotRun.updateMany({
      where: { id: film.botRunId ?? 0, room: room.slug, outcome: 'DRAWING' },
      data: { outcome: 'SKIPPED', detail: 'It was stopped.' },
    })
    await erasePrivateFilms(tx, { filmIds: [film.id] })
  })
  if (film.textJobId) await cancelTextJob(film.textJobId).catch(() => null)
  return true
}
