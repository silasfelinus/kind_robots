export const DECK_CATALOG_SOURCES = [
  'bots',
  'dream-locations',
  'scenarios',
] as const
export type DeckCatalogSource = (typeof DECK_CATALOG_SOURCES)[number]

const LAST_DATABASE_ID = 2_147_483_647
export const DECK_CATALOG_PAGE_SIZE = 128
const CARD_LABEL_LIMIT = 100

export function parseDeckCatalogQuery(query: Record<string, unknown>) {
  if (Object.keys(query).some((key) => key !== 'source' && key !== 'after'))
    return null

  const source = DECK_CATALOG_SOURCES.find((option) => option === query.source)
  if (!source) return null
  if (query.after === undefined) return { source, after: 0 }

  if (typeof query.after !== 'string' || !/^[0-9]{1,10}$/.test(query.after))
    return null
  const after = Number(query.after)
  return after <= LAST_DATABASE_ID ? { source, after } : null
}

// A short, active, non-mature card list is narrower than the full galleries.
// Admin authority does not expand the viewer's private card library.
export function deckCatalogFilter(actorId: number | null, after: number) {
  return {
    id: { gt: after },
    isActive: true as const,
    isMature: false as const,
    ...(actorId === null
      ? { isPublic: true }
      : { OR: [{ isPublic: true }, { userId: actorId }] }),
  }
}

export function deckCatalogPage(
  rows: readonly { id: number; label: string }[],
  source: DeckCatalogSource,
  actorId: number | null,
) {
  const page = rows.slice(0, DECK_CATALOG_PAGE_SIZE)
  return {
    source,
    actorId,
    next:
      rows.length > DECK_CATALOG_PAGE_SIZE ? (page.at(-1)?.id ?? null) : null,
    cards: page.flatMap((row) => {
      const label = row.label.trim().slice(0, CARD_LABEL_LIMIT)
      return label ? [{ id: row.id, label }] : []
    }),
  }
}
