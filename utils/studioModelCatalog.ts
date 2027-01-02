export type StudioModelCatalogSource =
  'poly-haven' | 'eidoverse' | 'eidoverse-toolkit'

export type StudioCatalogModel = {
  id: string
  title: string
  categories: string[]
  tags: string[]
  thumbnail: string | null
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
