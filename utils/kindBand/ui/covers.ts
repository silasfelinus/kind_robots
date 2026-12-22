// Cover pictures for the hero songs. A song without one keeps the plain layout, and a cover shows as soon as it arrives.

const COVERS = new Set([
  'spoonlight-sonata',
  'rakes-of-marshmallow',
  'bovine-intervention',
  'saturday-night-heifer',
  'the-long-rest',
])
const kept = new Map<string, HTMLImageElement>()

/** The song's cover once it has loaded, or null. The first ask starts the download. */
export function songCover(id: string): HTMLImageElement | null {
  if (!COVERS.has(id)) return null
  let image = kept.get(id)
  if (!image) {
    image = new Image()
    image.decoding = 'async'
    image.src = `/kind-band/covers/${id}.webp`
    kept.set(id, image)
  }
  return image.complete && image.naturalWidth > 0 ? image : null
}
