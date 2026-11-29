import prisma from './prisma'
import { parseRoom, type AbodeRoom } from '~/utils/bespokeAbode/save'

export interface AbodeShareCard {
  id: number
  title: string
  theme: string
  pieces: number
  likes: number
  visits: number
  author: string
  mine: boolean
  liked: boolean
  createdAt: string
  contestKey: string | null
  rating: number
  matches: number
  room: AbodeRoom | null
}

type ShareRow = {
  id: number
  userId: number
  title: string
  theme: string
  pieces: number
  likes: number
  visits: number
  createdAt: Date
  contestKey: string | null
  rating: number
  matches: number
  payload: string
}

export const SHARE_SELECT = {
  id: true,
  userId: true,
  title: true,
  theme: true,
  pieces: true,
  likes: true,
  visits: true,
  createdAt: true,
  contestKey: true,
  rating: true,
  matches: true,
  payload: true,
} as const

export function roomFromPayload(payload: string): AbodeRoom | null {
  try {
    return parseRoom(JSON.parse(payload))
  } catch {
    return null
  }
}

export async function shareCards(
  rows: ShareRow[],
  viewerId: number,
): Promise<AbodeShareCard[]> {
  const userIds = [...new Set(rows.map((row) => row.userId))]
  const [users, likes] = await Promise.all([
    userIds.length
      ? prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true },
        })
      : [],
    rows.length
      ? prisma.abodeLike.findMany({
          where: {
            userId: viewerId,
            shareId: { in: rows.map((row) => row.id) },
          },
          select: { shareId: true },
        })
      : [],
  ])
  const names = new Map(users.map((user) => [user.id, user.username]))
  const liked = new Set(likes.map((like) => like.shareId))
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    theme: row.theme,
    pieces: row.pieces,
    likes: row.likes,
    visits: row.visits,
    author: names.get(row.userId) || 'A decorator',
    mine: row.userId === viewerId,
    liked: liked.has(row.id),
    createdAt: row.createdAt.toISOString(),
    contestKey: row.contestKey,
    rating: Math.round(row.rating),
    matches: row.matches,
    room: roomFromPayload(row.payload),
  }))
}
