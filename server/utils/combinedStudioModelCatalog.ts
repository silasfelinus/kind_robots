import type {
  StudioCatalogModel,
  StudioModelProvider,
} from '../../utils/studioModelCatalog.ts'

type CatalogRecord = { path: string; sha: string; bytes: number }

const providerOrder = ['poly-haven', 'eidoverse', 'eidoverse-toolkit'] as const
type Collections = Record<StudioModelProvider, StudioCatalogModel[]>

export function exactEidoverseOverlap(
  worlds: CatalogRecord[],
  toolkit: CatalogRecord[],
) {
  const prefix = 'eidoverse/assets/models/'
  const byPath = new Map(worlds.map((item) => [item.path, item]))
  return new Set(
    toolkit.flatMap((item) => {
      const previous = byPath.get(item.path)
      if (
        !previous ||
        previous.sha !== item.sha ||
        previous.bytes !== item.bytes
      )
        return []
      return [item.path.slice(prefix.length, -4).replaceAll('/', '--')]
    }),
  )
}

export function combineStudioModelCatalogs(
  sources: Collections,
  toolkitDuplicates: ReadonlySet<string>,
  unavailable: StudioModelProvider[] = [],
) {
  const result: StudioCatalogModel[] = []
  const worldIds = new Set(sources.eidoverse.map(({ id }) => id))
  const counts = providerOrder.map((provider) => {
    const rows = sources[provider]
    const seen = new Set<string>()
    let included = 0
    for (const row of rows) {
      if (seen.has(row.id)) continue
      seen.add(row.id)
      if (
        provider === 'eidoverse-toolkit' &&
        toolkitDuplicates.has(row.id) &&
        worldIds.has(row.id)
      )
        continue
      const providers: StudioModelProvider[] =
        provider === 'eidoverse' && toolkitDuplicates.has(row.id)
          ? [provider, 'eidoverse-toolkit']
          : [provider]
      result.push({ ...row, provider, providers })
      included++
    }
    return { provider, listed: seen.size, included }
  })
  result.sort(
    (a, b) =>
      a.title.localeCompare(b.title) ||
      a.provider!.localeCompare(b.provider!) ||
      a.id.localeCompare(b.id),
  )
  return { models: result, counts, unavailable }
}
