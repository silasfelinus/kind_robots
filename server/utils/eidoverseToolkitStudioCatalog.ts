import type { StudioCatalogModel } from '../../utils/studioModelCatalog.ts'
import type { EidoverseGeometryLookup } from './eidoverseGeometryPreviews.ts'

const repo = 'SkyeShark/eidoverse-video'
const pathPrefix = 'eidoverse/assets/models/'
const pinnedRef = /^[a-f0-9]{40}$/
const relativeModel = /^(?:[A-Za-z0-9_-]{1,140}\/)?[A-Za-z0-9_-]{1,180}\.glb$/

type AssetRef = { path: string; sha: string; bytes: number }
type ModelManifest = {
  repository: string
  commit: string
  models: (AssetRef & { preview: AssetRef | null })[]
}

function trustedRef(ref: AssetRef, min: number, max: number) {
  return (
    pinnedRef.test(ref.sha) &&
    Number.isSafeInteger(ref.bytes) &&
    ref.bytes >= min &&
    ref.bytes <= max
  )
}

export function readEidoverseToolkitModels(
  source: ModelManifest,
  geometry: EidoverseGeometryLookup = () => null,
): StudioCatalogModel[] {
  if (source.repository !== repo || !pinnedRef.test(source.commit))
    throw new Error('Invalid Eidoverse Toolkit source pin.')
  const seen = new Set<string>()
  const models: StudioCatalogModel[] = []
  for (const model of source.models) {
    const relative = model.path.slice(pathPrefix.length)
    if (
      model.path !== pathPrefix + relative ||
      !relativeModel.test(relative) ||
      !trustedRef(model, 20, 150_000_000)
    )
      throw new Error('Invalid Eidoverse Toolkit model entry.')
    const preview = model.preview
    if (
      preview &&
      (preview.path !== model.path.slice(0, -4) + '_preview.jpg' ||
        !trustedRef(preview, 4, 1_000_000))
    )
      throw new Error('Invalid Eidoverse Toolkit thumbnail entry.')
    const parts = relative.slice(0, -4).split('/')
    const id = parts.join('--')
    if (seen.has(id)) throw new Error('Duplicate Eidoverse Toolkit model ID.')
    seen.add(id)
    const name = parts.at(-1)!.replace(/[_-]+/g, ' ')
    const local = preview ? null : geometry(id, model.sha)
    models.push({
      id,
      title: name.charAt(0).toUpperCase() + name.slice(1),
      categories: parts.length === 2 ? [parts[0]!.replace(/[_-]+/g, ' ')] : [],
      tags: [],
      thumbnail: preview
        ? 'https://raw.githubusercontent.com/' +
          repo +
          '/' +
          source.commit +
          '/' +
          preview.path
        : null,
      ...(local ?? {}),
      sourceUrl:
        'https://github.com/' +
        repo +
        '/blob/' +
        source.commit +
        '/' +
        model.path,
    })
  }
  if (!models.length) throw new Error('Empty Eidoverse Toolkit model manifest.')
  return models.sort(
    (a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id),
  )
}
