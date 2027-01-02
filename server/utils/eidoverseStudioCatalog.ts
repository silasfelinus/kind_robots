import type { StudioCatalogModel } from '../../utils/studioModelCatalog.ts'
import type { EidoverseGeometryLookup } from './eidoverseGeometryPreviews.ts'

const repository = 'https://github.com/anima-research/eidoverse-video'
const pathPrefix = 'eidoverse/assets/models/'
const pinnedRef = /^[a-f0-9]{40}$/
const filename = /^[A-Za-z0-9_-]{1,160}$/

type Entry = { path: string; sha: string; bytes: number }
type ModelSource = {
  repository: string
  treeSha: string
  entries: (Entry & { kind: string; status: string })[]
  modelPreviews: Entry[]
}

export function readEidoverseStudioModels(
  source: ModelSource,
  geometry: EidoverseGeometryLookup = () => null,
): StudioCatalogModel[] {
  if (source.repository !== repository || !pinnedRef.test(source.treeSha))
    throw new Error('Invalid Eidoverse model provenance.')
  const previewByName = new Map<string, Entry>()
  for (const preview of source.modelPreviews) {
    const name = preview.path.slice(pathPrefix.length, -'_preview.jpg'.length)
    if (
      preview.path !== pathPrefix + name + '_preview.jpg' ||
      !filename.test(name) ||
      !pinnedRef.test(preview.sha) ||
      !Number.isSafeInteger(preview.bytes) ||
      preview.bytes < 4 ||
      preview.bytes > 1_000_000 ||
      previewByName.has(name)
    )
      throw new Error('Invalid Eidoverse model preview.')
    previewByName.set(name, preview)
  }
  const models: StudioCatalogModel[] = []
  const seen = new Set<string>()
  for (const entry of source.entries) {
    if (entry.kind !== 'glb' || entry.status !== 'curation-candidate') continue
    const id = entry.path.slice(pathPrefix.length, -'.glb'.length)
    if (
      entry.path !== pathPrefix + id + '.glb' ||
      !filename.test(id) ||
      !pinnedRef.test(entry.sha) ||
      !Number.isSafeInteger(entry.bytes) ||
      entry.bytes < 20 ||
      seen.has(id)
    )
      throw new Error('Invalid Eidoverse model entry.')
    seen.add(id)
    const name = id.replace(/[_-]+/g, ' ')
    const preview = previewByName.get(id)
    const local = preview ? null : geometry(id, entry.sha)
    models.push({
      id,
      title: name.charAt(0).toUpperCase() + name.slice(1),
      categories: [],
      tags: [],
      thumbnail: preview
        ? 'https://raw.githubusercontent.com/anima-research/eidoverse-video/' +
          source.treeSha +
          '/' +
          preview.path
        : null,
      ...(local ?? {}),
      sourceUrl: repository + '/blob/' + source.treeSha + '/' + entry.path,
    })
  }
  if (
    !models.length ||
    [...previewByName.keys()].some((name) => !seen.has(name))
  )
    throw new Error('Eidoverse model and preview indexes do not match.')
  return models.sort((a, b) => a.title.localeCompare(b.title))
}
