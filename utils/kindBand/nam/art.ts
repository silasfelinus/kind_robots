// The night's painted pictures. Each is asked for by what it is, and is null
// until its file has arrived, so every screen stands without it.
import { picture } from '../ui/covers'

/** Kept renders of Conductor's kind-band/art/NAM-ROUND ledgers. */
const PAINTED = new Set<string>([
  'title-wide',
  'title-tall',
  'act-1',
  'act-2',
  'act-3',
  'act-4',
  'act-5',
  'act-6',
  'programme-cover',
  'programme-spread',
  'album',
  'papers/sheet',
  'papers/stars-0',
  'papers/stars-1',
  'papers/stars-2',
  'papers/stars-3',
  'papers/stars-4',
  'papers/stars-5',
])

const painted = (name: string) =>
  PAINTED.has(name) ? picture(`nam/${name}`) : null

const ACTS: Record<string, string> = {
  debut: 'act-1',
  quiet: 'act-2',
  marsh: 'act-3',
  village: 'act-4',
  perimeter: 'act-5',
  finale: 'act-6',
}

export const titlePicture = (tall: boolean) =>
  painted(tall ? 'title-tall' : 'title-wide')
/** The picture for one movement, by its id. */
export const actPicture = (movement: string) =>
  ACTS[movement] ? painted(ACTS[movement]) : null
export const programmeCover = () => painted('programme-cover')
export const programmeSpread = () => painted('programme-spread')
export const albumCover = () => painted('album')
export const newsSheet = () => painted('papers/sheet')
/** The engraving that runs with the review for this many stars. */
export const newsPicture = (stars: number) => painted(`papers/stars-${stars}`)
