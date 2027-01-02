export type StudioModelProvider =
  'poly-haven' | 'eidoverse' | 'eidoverse-toolkit'

export type StudioModelCatalogSource = StudioModelProvider | 'all'
export type StudioModelSourceCount = {
  provider: StudioModelProvider
  listed: number
  included: number
}

export type StudioCatalogModel = {
  provider?: StudioModelProvider
  providers?: StudioModelProvider[]
  id: string
  title: string
  categories: string[]
  tags: string[]
  thumbnail: string | null
  previewKind?: 'geometry' | 'geometry-detail'
  sourceUrl: string
}

export const STUDIO_CATALOG_PAGE_SIZE = 24

export function filterStudioCatalog(
  models: StudioCatalogModel[],
  query: string,
  category: string,
) {
  const search = query.trim().toLowerCase()
  return models.filter((model) => {
    if (category && !model.categories.includes(category)) return false
    const searchable = [
      model.title,
      model.id,
      ...model.categories,
      ...model.tags,
    ]
      .join(' ')
      .toLowerCase()
    return search.split(/\s+/).every((part) => searchable.includes(part))
  })
}
