// /server/utils/forumRoomPictures.ts
//
// Pictures of private forums. They never stay in ArtImage: when the home
// computer hands one in, its bytes move here in the same transaction that
// deletes the upload.
import sharp from 'sharp'
import type prisma from './prisma'
import type { ArtImage, ArtJob } from '~/prisma/generated/prisma/client'

const WEBP_QUALITY = 86

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0]

export async function keepPrivateForumPicture(
  tx: Pick<Tx, 'forumBotRun' | 'forumRoom' | 'forumRoomPicture'>,
  job: Pick<ArtJob, 'id'>,
  uploaded: Pick<ArtImage, 'imageData' | 'promptString'>,
): Promise<void> {
  const run = await tx.forumBotRun.findFirst({
    where: { artJobId: job.id },
    select: { room: true, botId: true },
  })
  const room = run
    ? await tx.forumRoom.findUnique({
        where: { slug: run.room },
        select: { id: true, isPrivate: true },
      })
    : null
  if (!run || !room?.isPrivate || !uploaded.imageData) return
  const raw = uploaded.imageData
  const base64 = raw.startsWith('data:') ? raw.slice(raw.indexOf(',') + 1) : raw
  const data = await sharp(Buffer.from(base64, 'base64'))
    .webp({ quality: WEBP_QUALITY })
    .toBuffer()
  await tx.forumRoomPicture.create({
    data: {
      roomId: room.id,
      botId: run.botId,
      artJobId: job.id,
      prompt: uploaded.promptString ?? '',
      mimeType: 'image/webp',
      data: new Uint8Array(data),
    },
  })
}

/** Delete what handing in a private forum's file left outside that forum: the
 * upload, and the Prompt row that saving any picture writes its words to. An
 * older Prompt with the same words is somebody's own and stays. */
export async function forgetPrivateUpload(
  tx: Pick<Tx, 'artImage' | 'prompt'>,
  upload: { id: number; isPublic?: boolean; promptString?: string },
  claimedAt: Date | null,
): Promise<void> {
  const mine = await tx.artImage.count({ where: upload })
  if (!mine) return
  await tx.prompt.deleteMany({
    where: {
      artImageId: upload.id,
      createdAt: { gte: claimedAt ?? new Date() },
    },
  })
  await tx.artImage.delete({ where: { id: upload.id } })
}
