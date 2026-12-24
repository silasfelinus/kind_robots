// Kind Robots' own: has the ward modelled in a worker while the page settles.
import { restock } from './stock'

export const prepareWard = () =>
  restock(
    () =>
      new Worker(new URL('./stock.worker.ts', import.meta.url), {
        type: 'module',
      }),
  )
