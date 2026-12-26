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
