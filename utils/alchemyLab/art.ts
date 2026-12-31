// Which globes have been painted. A globe without a painting glows with its
// own light, so the laboratory never waits for a picture.
import { elementOf } from './engine'

export const LAB_ART_ROOT = '/alchemy-lab/art'

/** Ids of the elements whose painting is in the game. */
export const PAINTED: ReadonlySet<string> = new Set(
  `
    earth air fire water steam mud cloud lava stone sand glass rain dust smoke
    ash wind ice snow storm energy lightning thunder metal salt crystal pressure
    light shadow plasma life ocean river mountain volcano cave valley desert
    beach island glacier geyser earthquake tsunami sky rainbow aurora night
    space star sun moon planet meteor comet constellation galaxy nebula
    supernova black-hole eclipse algae moss seed plant grass flower tree forest
    jungle bog mushroom spore fairy-ring glowcap puppeteer-fungus cactus kelp
    bamboo ivy rose sunflower flytrap moonflower dandelion clover fruit pumpkin
    wheat coffee redwood fish insect bee butterfly ant spider frog lizard snake
    turtle dinosaur bird egg chicken duck bat wolf dog tiger cat horse cow sheep
    pig monkey rabbit elephant octopus jellyfish human family house village city
    farmer farm garden campfire brick bread buttered-toast cheese pizza honey
    wine yarn gold monarch castle knight market road bridge graveyard pyramid
    ruins library school astronaut tool machine sword boat book hourglass clock
    candle magnet lightbulb engine car airplane hot-air-balloon rocket lens
    mirror telescope microscope camera radio television computer internet robot
    fireworks story love friendship dream nightmare fear courage idea language
    music drum dance theater cinema joke comedy painting mathematics science
    philosophy chess
  `
    .trim()
    .split(/\s+/),
)

export const paintingOf = (id: string): string | null =>
  PAINTED.has(id) && elementOf(id) ? `${LAB_ART_ROOT}/globe/${id}.webp` : null
