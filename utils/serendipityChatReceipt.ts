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
const CHAT_WAITS = [
  'picture',
  'art-paused',
  'text-paused',
  'away',
  'stalled',
  'gpu-full',
  'gpu-busy',
  'gpu-stuck',
  'model-offline',
  'model-missing',
] as const
export type ChatWait = (typeof CHAT_WAITS)[number]

export function isChatWait(value: unknown): value is ChatWait {
  return (CHAT_WAITS as readonly unknown[]).includes(value)
}

/** One plain line for each reason the home computer itself can't answer. */
export function chatProblemLine(wait: ChatWait, name: string): string {
  switch (wait) {
    case 'away':
      return `The home computer isn’t checking in, so ${name} can’t answer yet. It may be off, or its relay may have stopped.`
    case 'stalled':
      return `The home computer is on, but its relay has stopped taking work. ${name} answers once the relay is working again.`
    case 'gpu-full':
      return `The home computer’s graphics card is too full for ${name} to answer. Closing a game, VR or another heavy app makes room.`
    case 'gpu-busy':
      return `Something else is using the home computer’s graphics card. ${name} answers once it finishes.`
    case 'gpu-stuck':
      return `The home computer is still clearing its graphics card. ${name} answers once that is done.`
    case 'model-offline':
      return `The chat model program on the home computer isn’t running, so ${name} can’t answer yet.`
    case 'model-missing':
      return `The home computer doesn’t have the chat model ${name} uses.`
    default:
      return ''
  }
}

/** One plain line for a reply that never came. `error` is the stored reason
 * of its TextJob, which is written for the worker log, not for a person. */
export function chatFailureLine(error: string | null | undefined): string {
  const reason = error ?? ''
  if (/deadline/i.test(reason))
    return 'The home computer didn’t get to this in time. Send it again.'
  if (/lease expired/i.test(reason))
    return 'The home computer stopped partway through this reply. Send it again.'
  if (/home engine problem/i.test(reason))
    return 'The chat model on the home computer got stuck and is clearing itself. Send it again in a minute.'
  if (/generation (attempt )?failed/i.test(reason))
    return 'The chat model on the home computer kept failing on this one. Send it again in a minute.'
  return 'This reply didn’t finish. Send it again.'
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
  if (elapsedMs <= 20_000) return ''
  return (
    (wait && chatProblemLine(wait, name)) ||
    'Still waiting for the home computer to pick this up.'
  )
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
