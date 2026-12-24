// Kind Robots' own: has the ward modelled and its orchestra tuned in workers
// while the page settles.
import { FITS, KIT, larder } from './sound'
import { restock } from './stock'

export const prepareWard = () =>
  restock(
    () =>
      new Worker(new URL('./stock.worker.ts', import.meta.url), {
        type: 'module',
      }),
  )
export const hireBand = () =>
  new Worker(new URL('./sound.worker.ts', import.meta.url), { type: 'module' })
/** The recordings it plays, and what is made here to go with them. */
export const stockLarder = (options: Parameters<typeof larder>[1]) =>
  larder(hireBand, { ...options, places: [`/holodeck/sets/${KIT}`] })
/** What this device can carry: a phone gets the smaller orchestra. */
export function prepareSound() {
  const small = matchMedia('(pointer: coarse)').matches
  const fits = small ? FITS.small : FITS.full
  return { fits, larder: stockLarder(fits) }
}
