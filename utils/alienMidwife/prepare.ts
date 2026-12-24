// Kind Robots' own: has the ward modelled and its orchestra tuned in workers
// while the page settles.
import { FITS, larder } from './sound'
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
/** What this device can carry: a phone gets the smaller orchestra. */
export function prepareSound() {
  const small = matchMedia('(pointer: coarse)').matches
  const fits = small ? FITS.small : FITS.full
  return { fits, larder: larder(hireBand, fits) }
}
