import { createError } from 'h3'

export type ChatPatchTarget = {
  userId: number | null
  recipientId: number | null
  isActive: boolean
  isMature: boolean
}

export type ChatPatchActor = {
  userId: number
  canManageAny: boolean
  viewerCanSeeMature: boolean
}

export type ChatPatchPermission = 'full' | 'recipient-read-only'

export function resolveChatPatchPermission(
  chat: ChatPatchTarget,
  actor: ChatPatchActor,
): ChatPatchPermission {
  if (actor.canManageAny || chat.userId === actor.userId) {
    return 'full'
  }

  const isRecipient =
    chat.recipientId !== null && chat.recipientId === actor.userId

  if (
    isRecipient &&
    chat.isActive &&
    (!chat.isMature || actor.viewerCanSeeMature)
  ) {
    return 'recipient-read-only'
  }

  throw createError({
    statusCode: 403,
    message: 'You do not have permission to update this chat.',
  })
}

export function assertChatPatchFieldsAllowed(
  permission: ChatPatchPermission,
  fieldNames: string[],
): void {
  if (permission === 'full') return

  if (fieldNames.length === 1 && fieldNames[0] === 'isRead') {
    return
  }

  throw createError({
    statusCode: 403,
    message: 'Recipients can only update the read state of a chat.',
  })
}

export function resolveChatReadAt(
  isRead: boolean | undefined,
  now: Date = new Date(),
): Date | null | undefined {
  if (typeof isRead !== 'boolean') return undefined
  return isRead ? now : null
}
