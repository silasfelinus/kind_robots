export const publicUserVisibility = {
  isPublic: true,
  isActive: true,
  isRestricted: false,
} as const

const guestId = 10

export function isMemberProfileId(id: number): boolean {
  return Number.isSafeInteger(id) && id > 0 && id !== guestId
}

type Relation = {
  userId: number
  relatedUserId: number
  type: string
  status: string
}

export function friendProfileCandidates(
  viewerId: number,
  relations: Relation[],
): number[] {
  if (!isMemberProfileId(viewerId)) return []
  const blocked = new Set<number>()
  const friends = new Set<number>()
  for (const row of relations) {
    if (row.type === 'BLOCK') {
      if (row.userId === viewerId) blocked.add(row.relatedUserId)
      if (row.relatedUserId === viewerId) blocked.add(row.userId)
    } else if (
      row.userId === viewerId &&
      row.type === 'FRIEND' &&
      row.status === 'ACCEPTED'
    ) {
      friends.add(row.relatedUserId)
    }
  }
  return [...friends].filter(
    (id) => id !== viewerId && isMemberProfileId(id) && !blocked.has(id),
  )
}
