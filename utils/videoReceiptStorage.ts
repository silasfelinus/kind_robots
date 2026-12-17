type ReceiptStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const validReceipt =
  /^(?:video-generator|serendipity-video):[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function receiptSlot(account: number): string {
  if (!Number.isSafeInteger(account) || account <= 0)
    throw new Error('Invalid receipt account.')
  return `kr:video:pending:v1:${account}`
}

export function readPendingVideoReceipt(
  storage: ReceiptStorage,
  account: number,
): string {
  const value = storage.getItem(receiptSlot(account)) ?? ''
  return validReceipt.test(value) ? value : ''
}

export function savePendingVideoReceipt(
  storage: ReceiptStorage,
  account: number,
  key: string,
): boolean {
  if (!validReceipt.test(key)) return false
  const previous = readPendingVideoReceipt(storage, account)
  if (previous && previous !== key) return false
  storage.setItem(receiptSlot(account), key)
  return readPendingVideoReceipt(storage, account) === key
}

export function clearPendingVideoReceipt(
  storage: ReceiptStorage,
  account: number,
  key: string,
): boolean {
  const previous = readPendingVideoReceipt(storage, account)
  if (previous && previous !== key) return false
  storage.removeItem(receiptSlot(account))
  return !readPendingVideoReceipt(storage, account)
}
