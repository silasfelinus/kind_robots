// Which globes have been painted. A globe without a painting glows with its
// own light, so the laboratory never waits for a picture.
import { elementOf } from './engine'

export const LAB_ART_ROOT = '/alchemy-lab/art'

/** Ids of the elements whose painting is in the game. */
export const PAINTED: ReadonlySet<string> = new Set<string>([])

export const paintingOf = (id: string): string | null =>
  PAINTED.has(id) && elementOf(id) ? `${LAB_ART_ROOT}/globe/${id}.webp` : null
