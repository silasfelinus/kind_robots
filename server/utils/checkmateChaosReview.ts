import { createHash } from 'node:crypto'
import {
  reviewInput,
  type ReviewReceipt,
} from '../../utils/checkmateChaos/adminReview'

export function reviewAllowed(auth: {
  isAdmin: boolean
  user: { id: number; isGuest?: boolean | null }
}) {
  return auth.isAdmin && !auth.user.isGuest && auth.user.id !== 10
}

export function reviewRecord(input: unknown, adminId: number) {
  const review = reviewInput(input)
  if (!review) return null
  const description = review.description + '\n\nSubmitted by admin #' + adminId
  const digest = createHash('sha256').update(description).digest('hex')
  return { title: review.title + ' · ' + digest, description }
}

export async function submitReview(
  record: NonNullable<ReturnType<typeof reviewRecord>>,
  transaction: (
    record: NonNullable<ReturnType<typeof reviewRecord>>,
  ) => Promise<ReviewReceipt>,
) {
  // Serializable read+insert transactions can lose a concurrent race. Retry
  // the whole operation, never merely the insert.
  for (let attempt = 0; ; attempt++) {
    try {
      return await transaction(record)
    } catch (error) {
      if (attempt >= 3 || (error as { code?: string })?.code !== 'P2034')
        throw error
    }
  }
}
