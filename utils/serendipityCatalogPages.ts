type CatalogChoice = {
  kind: string
  id: string
  name: string
}

const KIND_ORDER = ['assistant', 'bot', 'character', 'radio']

export function mergeVoiceCatalogChoices<T extends CatalogChoice>(
  previous: T[],
  incoming: T[],
): T[] {
  return [
    ...new Map(
      [...previous, ...incoming].map((choice) => [
        choice.kind + ':' + choice.id,
        choice,
      ]),
    ).values(),
  ].sort(
    (a, b) =>
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  )
}

export async function visitVoiceCatalogPages<T extends { more: boolean }>(
  firstPage: number,
  isCurrent: () => boolean,
  readPage: (page: number) => Promise<T>,
  acceptPage: (data: T, page: number) => void,
): Promise<boolean> {
  for (let page = firstPage; page <= 99999; page++) {
    if (!isCurrent()) return false
    const data = await readPage(page)
    if (!isCurrent()) return false
    acceptPage(data, page)
    if (!data.more) return true
  }
  throw new Error('Voice catalog page range exhausted.')
}
