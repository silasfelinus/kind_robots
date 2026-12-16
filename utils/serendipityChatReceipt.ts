import type { SerendipityChatMode } from './serendipityChatPreset'

export type AcceptedChatReceipt = {
  jobId: number
  accountId: number
  model: string
  mode: SerendipityChatMode
  message: string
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
