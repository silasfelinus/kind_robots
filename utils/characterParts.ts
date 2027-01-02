import catalog from './characterParts.json'

export const PART_SET = '/holodeck/sets/character-parts'
const WIG_SET = '/holodeck/sets/sister-studio'

export type PartGroup = 'human' | 'animal' | 'robot'
export const PART_SLOTS = [
  'body',
  'head',
  'hair',
  'headwear',
  'eyewear',
  'onepiece',
  'top',
  'bottom',
  'outer',
  'belt',
  'gloves',
  'shoes',
  'tail',
  'wings',
] as const
export type PartSlot = (typeof PART_SLOTS)[number]

export const SLOT_LABELS: Record<PartSlot, string> = {
  body: 'Body',
  head: 'Head',
  hair: 'Hair',
  headwear: 'Hats and ears',
  eyewear: 'Glasses',
  onepiece: 'Suits and dresses',
  top: 'Tops',
  bottom: 'Bottoms',
  outer: 'Jackets and capes',
  belt: 'Belts',
  gloves: 'Gloves',
  shoes: 'Shoes',
  tail: 'Tails',
  wings: 'Wings',
}

type Range = [number, number]
/** `plain` wigs have a dark texture, which is left out so they can be dyed. */
type WigFit = { scale: number; lift: number; forward: number; plain?: boolean }
export type CharacterPart = {
  id: string
  slot: PartSlot
  label: string
  src: string
  thumb: string
  /** The paint slots this part has, such as `main` and `trim`. */
  colors: string[]
  triangles: number
  group?: PartGroup
  /** Stretches of arm and leg this part covers, so the skin there is dropped. */
  hide: { arm?: Range; leg?: Range }
  /** A wig from the sister studio, which is fitted to the skull when worn. */
  wig?: WigFit
}
export type CharacterBone = {
  name: string
  parent: string | null
  at: [number, number, number]
  shapes: Partial<Record<string, [number, number, number]>>
}

const WIGS = {
  bantuknots: 'Bantu knots',
  bob: 'Bob',
  bouffant: 'Bouffant',
  boxbraids: 'Box braids',
  buns: 'Space buns',
  crownbraid: 'Crown braid',
  curls: 'Curls',
  dreads: 'Short dreads',
  dreadtail: 'Dread ponytail',
  fingerwaves: 'Finger waves',
  flip: 'Flip',
  fluffy: 'Fluffy',
  hime: 'Long with bangs',
  locs: 'Locs',
  mullet: 'Mullet',
  pigtails: 'Pigtails',
  pixie: 'Pixie',
  ponytail: 'Ponytail',
  shag: 'Shag',
  sidecut: 'Side cut',
  sidetail: 'Side ponytail',
  straight: 'Long straight',
  undercut: 'Undercut',
  victoryrolls: 'Victory rolls',
  wave: 'Long waves',
} as const

/** How each wig sits on the skull cap, in widths of the cap. */
const WIG_FIT: WigFit = { scale: 1.34, lift: 0.33, forward: -0.2 }
const WIG_FITS: Partial<Record<keyof typeof WIGS, Partial<WigFit>>> = {
  bob: { lift: 0.39 },
  crownbraid: { lift: 0.47 },
  fluffy: { lift: 0.6 },
  hime: { lift: 0.46 },
  pixie: { lift: 0.5 },
  ponytail: { scale: 1.44, lift: 0.39 },
  wave: { plain: true },
}

const wigs: CharacterPart[] = Object.entries(WIGS).map(([name, label]) => ({
  id: `wig-${name}`,
  slot: 'hair',
  label,
  src: `${WIG_SET}/hair-${name}.glb`,
  thumb: `${PART_SET}/thumbs/wig-${name}.webp`,
  colors: ['hair'],
  triangles: 6500,
  hide: {},
  wig: { ...WIG_FIT, ...WIG_FITS[name as keyof typeof WIGS] },
}))

export const CHARACTER_BONES = catalog.bones as unknown as CharacterBone[]
export const CHARACTER_EXPRESSIONS: readonly string[] = catalog.expressions
export const CHARACTER_PARTS: readonly CharacterPart[] = [
  ...catalog.parts.map((part) => ({
    id: part.id,
    slot: part.slot as PartSlot,
    label: part.label,
    src: `${PART_SET}/${part.id}.glb`,
    thumb: `${PART_SET}/thumbs/${part.id}.webp`,
    colors: part.colors,
    triangles: part.triangles,
    group: part.group as PartGroup | undefined,
    hide: (part.hide ?? {}) as CharacterPart['hide'],
  })),
  ...wigs,
]

const byId = new Map(CHARACTER_PARTS.map((part) => [part.id, part]))

export function characterPart(id: string | undefined): CharacterPart | null {
  return (id && byId.get(id)) || null
}

export function partsFor(slot: PartSlot): CharacterPart[] {
  return CHARACTER_PARTS.filter((part) => part.slot === slot)
}
