// Cover pictures for the hero songs. A song without one keeps the plain layout, and a cover shows as soon as it arrives.

const COVERS = new Set([
  'mountain-king',
  'galop',
  'spoonlight-sonata',
  'rakes-of-marshmallow',
  'bovine-intervention',
  'saturday-night-heifer',
  'the-long-rest',
])
const kept = new Map<string, HTMLImageElement>()

/** A file under public/kind-band, or null while it is still on its way. */
export function picture(path: string): HTMLImageElement | null {
  let image = kept.get(path)
  if (!image) {
    image = new Image()
    image.decoding = 'async'
    image.src = `/kind-band/${path}.webp`
    kept.set(path, image)
  }
  return image.complete && image.naturalWidth > 0 ? image : null
}

/** The song's cover once it has loaded, or null. The first ask starts the download. */
export const songCover = (id: string) =>
  COVERS.has(id) ? picture(`covers/${id}`) : null

/** The poster behind the title while the stage is being set. Only the spoons have one so far. */
export const titlePoster = (instrument: string) =>
  instrument === 'spoons' ? picture('soloist-spoons') : null
