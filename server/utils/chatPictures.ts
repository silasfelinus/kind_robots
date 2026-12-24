// server/utils/chatPictures.ts
//
// Screenshots sent along with a text (utils/chatPicture.ts). Each is written
// anew here, so nothing but the picture itself is kept, and only its thread's
// owner can read it back.
import { createError } from 'h3'
import sharp from 'sharp'
import prisma from './prisma'
import { chatResponders } from './serendipityChatModels'
import {
  CHAT_PICTURE_MAX_BYTES,
  CHAT_PICTURE_TURNS,
  parseChatPicture,
  type ChatPictureInput,
} from '@/utils/chatPicture'
import { pictureResponder } from '@/utils/chatResponder'

const LONGEST = 1280

/** The picture of a request, ready to save. Refused before anything is saved
 * when it is not a picture or nothing here could read it. */
export async function acceptChatPicture(
  value: unknown,
  viewer: { isAdmin: boolean; eligible: boolean; responder?: string | null },
) {
  const input: ChatPictureInput | null | undefined = parseChatPicture(value)
  if (input === null) return null
  if (!viewer.isAdmin)
    throw createError({
      statusCode: 403,
      message: 'Administrator access is required to send a picture.',
    })
  if (input === undefined)
    throw createError({
      statusCode: 400,
      message: 'That is not a picture that can be sent.',
    })
  if (input.isMature && !viewer.eligible)
    throw createError({
      statusCode: 403,
      message: 'Mature content is off for this account.',
    })
  if (
    !pictureResponder(viewer.responder, await chatResponders(viewer.eligible))
  )
    throw createError({
      statusCode: 409,
      message: 'No local model that reads pictures is set up yet.',
    })
  try {
    const { data, info } = await sharp(Buffer.from(input.jpeg, 'base64'), {
      limitInputPixels: 40_000_000,
    })
      .rotate()
      .resize(LONGEST, LONGEST, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer({ resolveWithObject: true })
    if (data.length > CHAT_PICTURE_MAX_BYTES * 2) throw new Error('too large')
    return {
      jpeg: new Uint8Array(data),
      width: info.width,
      height: info.height,
      isMature: input.isMature,
    }
  } catch {
    throw createError({
      statusCode: 400,
      message: 'That is not a picture that can be sent.',
    })
  }
}

/** The newest picture that is still part of the talk, if any. */
export async function recentChatPicture(threadId: number, eligible: boolean) {
  const recent = await prisma.chatMessage.findMany({
    where: { threadId, sender: { in: ['USER', 'PARTNER'] } },
    orderBy: { id: 'desc' },
    take: CHAT_PICTURE_TURNS,
    select: { picture: { select: { id: true, isMature: true } } },
  })
  const picture = recent.find((row) => row.picture)?.picture
  return picture && (eligible || !picture.isMature) ? picture.id : null
}

/** A picture for the worker that claimed the reply; null once it is gone. */
export async function chatPictureForJob(id: number, userId: number) {
  const row = await prisma.chatMessagePicture.findFirst({
    where: { id, message: { thread: { userId } } },
    select: { jpeg: true },
  })
  return row ? Buffer.from(row.jpeg).toString('base64') : null
}
