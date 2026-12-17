export type HolodeckCatalogMeta = {
  actorId: number | null
  count: number
}

type CatalogLocation = {
  id: number
  dreamType: string
  isActive: boolean
  isMature: boolean
}

// Fail closed if the ordinary public Dream list, a partial catalog, or a
// stale actor's receipt is returned instead of the authorized location set.
export function readHolodeckCatalog<T extends CatalogLocation>(
  response: {
    success: boolean
    data?: T[]
    meta?: HolodeckCatalogMeta
  },
  actorId: number,
): T[] {
  if (
    !response.success ||
    !Array.isArray(response.data) ||
    response.meta?.actorId !== actorId ||
    response.meta.count !== response.data.length
  ) {
    throw new Error('Authorized location catalog unavailable')
  }
  const ids = new Set<number>()
  for (const location of response.data) {
    if (
      !location ||
      !Number.isSafeInteger(location.id) ||
      location.id <= 0 ||
      ids.has(location.id) ||
      location.dreamType !== 'LOCATION' ||
      location.isActive !== true ||
      location.isMature !== false
    ) {
      throw new Error('Invalid authorized location catalog')
    }
    ids.add(location.id)
  }
  return response.data
}
