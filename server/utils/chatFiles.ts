// server/utils/chatFiles.ts
//
// The files of someone's chats. The bytes live in the private kindrobots folder
// (chatFileFolder.ts) and the row of the text holds the name and where it is.
import prisma from './prisma'
import {
  refuseFile,
  writeChatFile,
  type CheckedChatFile,
} from './chatFileFolder'
import {
  CHAT_FILE_MAX_COUNT,
  CHAT_FILE_MAX_TOTAL_BYTES,
  CHAT_FILE_TURNS,
} from '@/utils/chatFile'

async function requireRoom(userId: number, added: number) {
  const kept = await prisma.chatMessageAttachment.aggregate({
    where: { message: { thread: { userId } } },
    _count: true,
    _sum: { sizeBytes: true },
  })
  if (
    kept._count >= CHAT_FILE_MAX_COUNT ||
    (kept._sum.sizeBytes ?? 0) + added > CHAT_FILE_MAX_TOTAL_BYTES
  )
    throw refuseFile(
      409,
      'Your chats already hold as many files as they can. Delete some first.',
    )
}

/** Writes the file and returns its row, ready to save with the text. Whoever
 * calls this removes the file again when the text could not be saved. */
export async function keepChatFile(userId: number, file: CheckedChatFile) {
  await requireRoom(userId, file.bytes.length)
  return {
    kind: file.kind,
    fileName: file.fileName,
    sizeBytes: file.bytes.length,
    isMature: file.isMature,
    storageKey: await writeChatFile(userId, file),
  }
}

/** Whether one of the newest messages came with a file. */
export async function recentChatFile(threadId: number) {
  const recent = await prisma.chatMessage.findMany({
    where: { threadId, sender: { in: ['USER', 'PARTNER'] } },
    orderBy: { id: 'desc' },
    take: CHAT_FILE_TURNS,
    select: { attachment: { select: { messageId: true } } },
  })
  return recent.some((row) => row.attachment)
}
