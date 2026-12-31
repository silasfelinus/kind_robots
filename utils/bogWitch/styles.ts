// What the art room shows: the pictures in the game, then the style studies its
// look was chosen from. Each study paints the same subjects, so the files in
// every folder share their names.
import { BOG_ICONS, bogArt } from './art'
import { CARDS } from './cards'
import { CPU_WITCHES } from './cpu'

export interface BogStyle {
  id: string
  name: string
  line: string
  verdict: 'live' | 'chosen' | 'passed'
  /** Only these pictures exist; left out, the style has the full set. */
  files?: readonly string[]
}

export interface BogSample {
  file: string
  name: string
  kind: 'card' | 'painting' | 'witch' | 'frame' | 'icon' | 'splash' | 'lesson'
}

export const BOG_STYLES: readonly BogStyle[] = [
  {
    id: 'game',
    name: 'In the game',
    line: 'Every picture the game shows now, in pen and wash.',
    verdict: 'live',
  },
  {
    id: 'recipe-pen',
    name: 'Recipe Pen and Wash',
    line: 'Rotten Herbal loosened up: scratchy brown pen under the washes.',
    verdict: 'chosen',
    files: ['splash', 'witch', 'art-toadness', 'art-moonshine'],
  },
  {
    id: 'recipe-watercolor',
    name: 'Recipe Watercolor',
    line: 'Rotten Herbal loosened up: pencil and wet washes on rag paper.',
    verdict: 'passed',
    files: [
      'splash',
      'witch',
      'art-toadness',
      'art-moonshine',
      'icon-mushroom',
      'icon-toad',
      'icon-bogweed',
      'icon-bone',
      'icon-wisp',
      'icon-curse',
    ],
  },
  {
    id: 'rotten-herbal',
    name: 'Rotten Herbal',
    line: "A hand-colored engraving from a mildewed witch's herbal.",
    verdict: 'passed',
  },
  {
    id: 'lantern-gouache',
    name: 'Lantern Gouache',
    line: 'Thick paint, lamplight and glowing water.',
    verdict: 'passed',
  },
  {
    id: 'midnight-linocut',
    name: 'Midnight Linocut',
    line: 'Folk prints carved out of black.',
    verdict: 'passed',
  },
]

export const BOG_SAMPLES: readonly BogSample[] = [
  { file: 'splash', name: 'Splash screen', kind: 'splash' },
  { file: 'witch', name: 'Granny Rot', kind: 'witch' },
  { file: 'card-toadness', name: 'His Royal Toadness', kind: 'card' },
  { file: 'card-moonshine', name: 'Moonshine of the Damned', kind: 'card' },
  { file: 'card-boot', name: 'The Inconvenient Boot', kind: 'card' },
  { file: 'art-toadness', name: 'His Royal Toadness', kind: 'painting' },
  { file: 'art-moonshine', name: 'Moonshine of the Damned', kind: 'painting' },
  { file: 'icon-mushroom', name: 'Mushroom', kind: 'icon' },
  { file: 'icon-toad', name: 'Toad', kind: 'icon' },
  { file: 'icon-bogweed', name: 'Bogweed', kind: 'icon' },
  { file: 'icon-bone', name: 'Bone', kind: 'icon' },
  { file: 'icon-wisp', name: "Will-o'-the-wisp", kind: 'icon' },
  { file: 'icon-curse', name: 'Curse', kind: 'icon' },
  { file: 'frame-familiar', name: 'Familiar frame', kind: 'frame' },
  { file: 'frame-potion', name: 'Potion frame', kind: 'frame' },
  { file: 'frame-hex', name: 'Hex frame', kind: 'frame' },
]

const GAME_SAMPLES: readonly BogSample[] = [
  { file: 'scene/splash', name: 'Title screen', kind: 'splash' },
  ...CARDS.map(({ id, name }): BogSample => ({
    file: `card/${id}`,
    name,
    kind: 'painting',
  })),
  ...[...CPU_WITCHES, { id: 'you', name: 'You' }].map(
    ({ id, name }): BogSample => ({
      file: `witch/${id}/calm`,
      name,
      kind: 'witch',
    }),
  ),
  ...BOG_SAMPLES.filter(({ kind }) => kind === 'icon').map(
    (sample): BogSample => ({
      ...sample,
      file: sample.file.replace('icon-', 'ingredient/'),
    }),
  ),
  { file: 'scene/title', name: 'Title lettering', kind: 'splash' },
  { file: 'layer/bog', name: 'The bog at dusk', kind: 'splash' },
  { file: 'layer/planks', name: 'The table', kind: 'splash' },
  { file: 'back/bog', name: 'Bog deck back', kind: 'frame' },
  { file: 'back/market', name: 'Market deck back', kind: 'frame' },
  { file: 'frame/ingredient', name: 'Ingredient frame', kind: 'frame' },
  { file: 'frame/familiar', name: 'Familiar frame', kind: 'frame' },
  { file: 'frame/potion', name: 'Potion frame', kind: 'frame' },
  { file: 'frame/hex', name: 'Hex frame', kind: 'frame' },
  { file: 'button/purple', name: 'Forage sign', kind: 'lesson' },
  { file: 'button/moss', name: 'Keep sign', kind: 'lesson' },
  { file: 'button/wood', name: 'Plain sign', kind: 'lesson' },
  ...BOG_ICONS.map((id): BogSample => ({
    file: `icon/${id}`,
    name: `${id[0]?.toUpperCase()}${id.slice(1)}`,
    kind: 'icon',
  })),
  { file: 'step/forage', name: 'Forage', kind: 'lesson' },
  { file: 'step/draft', name: 'Draft', kind: 'lesson' },
  { file: 'step/bewitch', name: 'Bewitch', kind: 'lesson' },
]

/** The full set has finished cards, not the bare paintings behind them. */
export const bogSamplesOf = (style: BogStyle) =>
  style.verdict === 'live'
    ? GAME_SAMPLES.filter(({ file }) => bogArt(file))
    : BOG_SAMPLES.filter(({ file, kind }) =>
        style.files ? style.files.includes(file) : kind !== 'painting',
      )

export const bogSampleSource = (style: BogStyle, sample: BogSample) =>
  (style.verdict === 'live' && bogArt(sample.file)) ||
  `/bog-witch/styles/${style.id}/${sample.file}.webp`

export const bogStyleFace = (style: BogStyle) =>
  (style.verdict === 'live' && bogArt('witch/granny-rot/calm')) ||
  `/bog-witch/styles/${style.id}/witch.webp`
