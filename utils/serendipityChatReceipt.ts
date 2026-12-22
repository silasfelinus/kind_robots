import type { SerendipityChatMode } from './serendipityChatPreset'

export type AcceptedChatReceipt = {
  jobId: number
  accountId: number
  model: string
  mode: SerendipityChatMode
  message: string
}

// The home GPU answers between pictures, and one picture can take well over
// ten minutes, so a chat turn stays answerable for longer than that.
export const SERENDIPITY_CHAT_WAIT_MS = 45 * 60_000

/** Why an accepted turn has not been picked up yet. */
export type ChatWait = 'picture' | 'art-paused' | 'text-paused'

export function isChatWait(value: unknown): value is ChatWait {
  return (
    value === 'picture' || value === 'art-paused' || value === 'text-paused'
  )
}

export function chatWaitLine(
  wait: ChatWait | null,
  name: string,
  elapsedMs: number,
): string {
  if (wait === 'art-paused')
    return (
      'The Art Queue is paused, and that also stops chat. ' +
      name +
      ' answers once it is resumed.'
    )
  if (wait === 'text-paused')
    return 'Text jobs are paused. ' + name + ' answers once they are resumed.'
  if (wait === 'picture')
    return (
      'The home computer is drawing a picture. ' +
      name +
      ' answers as soon as it finishes, so you can leave this open.'
    )
  return elapsedMs > 20_000
    ? 'Still waiting for the home computer to pick this up.'
    : ''
}

/** Quick checks at first, then a slower pace for a long wait. */
export function chatPollDelay(status: string | undefined, elapsedMs: number) {
  return status === 'PENDING' && elapsedMs > 60_000 ? 3000 : 1100
}

export function chatReceiptReadPath(receipt: AcceptedChatReceipt) {
  if (!Number.isSafeInteger(receipt.jobId) || receipt.jobId <= 0)
    throw new Error('Invalid chat receipt.')
  return '/api/serendipity/chat?jobId=' + receipt.jobId
}

export function chatReceiptAccessible(
  receipt: AcceptedChatReceipt,
  accountId: number,
  matureAllowed: boolean,
) {
  return (
    receipt.accountId === accountId &&
    (receipt.mode !== 'mature' || matureAllowed)
  )
}

export function chatReceiptGone(status: number | undefined) {
  return status === 403 || status === 404
}
