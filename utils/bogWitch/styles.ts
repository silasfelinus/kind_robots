// The style studies Bog Witch's look was chosen from. Each one paints the same
// subjects, so the files in every folder share their names.
export interface BogStyle {
  id: string
  name: string
  line: string
  verdict: 'chosen' | 'passed'
}

export interface BogSample {
  file: string
  name: string
  kind: 'card' | 'witch' | 'frame' | 'icon' | 'splash'
}

export const BOG_STYLES: readonly BogStyle[] = [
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

export const bogSampleSource = (style: BogStyle, sample: BogSample) =>
  `/bog-witch/styles/${style.id}/${sample.file}.webp`
