// The style studies Bog Witch's look was chosen from. Each one paints the same
// subjects, so the files in every folder share their names.
export interface BogStyle {
  id: string
  name: string
  line: string
  verdict: 'comparing' | 'chosen' | 'passed'
  /** Only these pictures exist; left out, the style has the full set. */
  files?: readonly string[]
}

export interface BogSample {
  file: string
  name: string
  kind: 'card' | 'painting' | 'witch' | 'frame' | 'icon' | 'splash'
}

export const BOG_STYLES: readonly BogStyle[] = [
  {
    id: 'recipe-watercolor',
    name: 'Recipe Watercolor',
    line: 'Rotten Herbal loosened up: pencil and wet washes on rag paper.',
    verdict: 'comparing',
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
    id: 'recipe-pen',
    name: 'Recipe Pen and Wash',
    line: 'Rotten Herbal loosened up: scratchy brown pen under the washes.',
    verdict: 'comparing',
    files: ['splash', 'witch', 'art-toadness', 'art-moonshine'],
  },
  {
    id: 'rotten-herbal',
    name: 'Rotten Herbal',
    line: "A hand-colored engraving from a mildewed witch's herbal.",
    verdict: 'chosen',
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

/** The full set has finished cards, not the bare paintings behind them. */
export const bogSamplesOf = (style: BogStyle) =>
  BOG_SAMPLES.filter(({ file, kind }) =>
    style.files ? style.files.includes(file) : kind !== 'painting',
  )

export const bogSampleSource = (style: BogStyle, sample: BogSample) =>
  `/bog-witch/styles/${style.id}/${sample.file}.webp`
