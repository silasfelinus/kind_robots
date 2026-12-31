// Which globes have been painted. A globe without a painting glows with its
// own light, so the laboratory never waits for a picture.
import { elementOf } from './engine'

export const LAB_ART_ROOT = '/alchemy-lab/art'

/** Ids of the elements whose painting is in the game. */
export const PAINTED: ReadonlySet<string> = new Set(
  `
    earth air fire water steam mud cloud lava stone sand glass rain smoke ash
    wind ice snow storm energy lightning thunder metal crystal pressure light
    shadow plasma life ocean river mountain volcano valley desert beach island
    glacier earthquake tsunami sky aurora night sun moon constellation supernova
    algae seed grass flower tree forest jungle bog mushroom fairy-ring glowcap
    puppeteer-fungus kelp bamboo ivy rose sunflower
  `
    .trim()
    .split(/\s+/),
)

export const paintingOf = (id: string): string | null =>
  PAINTED.has(id) && elementOf(id) ? `${LAB_ART_ROOT}/globe/${id}.webp` : null
