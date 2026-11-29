import receiptData from './renderedArtReceipts.json'
import jobData from './renderedArtPendingJobs.json'

const receipts: Readonly<Record<string, number>> = receiptData
const jobs: Readonly<Record<string, number>> = jobData

function lookup(
  path: string,
  index: Readonly<Record<string, number>>,
): number | null {
  const match =
    /^\/crystal-street\/((?:scenes|outcomes|endings|items)\/[a-z0-9][a-z0-9-]+)\.webp$/.exec(
      path,
    )
  if (!match?.[1] || !Object.hasOwn(index, match[1])) return null
  const id = index[match[1]]
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
    ? id
    : null
}

export const renderedArtReceiptCount = Object.keys(receipts).length
export function renderedArtImageId(path: string): number | null {
  return lookup(path, receipts)
}

export function renderedArtJobId(path: string): number | null {
  return lookup(path, jobs)
}
