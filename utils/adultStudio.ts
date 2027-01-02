export const ADULT_STUDIO_SET = '/holodeck/sets/adult-studio'
export const SISTER_STUDIO_SET = '/holodeck/sets/sister-studio'

export const SMOOTH_ARMS = {
  serendipity: `${ADULT_STUDIO_SET}/serendipity-smooth-arms.glb`,
  sabrina: `${ADULT_STUDIO_SET}/sabrina-smooth-arms.glb`,
  female: `${ADULT_STUDIO_SET}/female-base-smooth-arms.glb`,
  male: `${ADULT_STUDIO_SET}/male-base-smooth-arms.glb`,
} as const

export const SERENDIPITY_LOOKS = {
  serendipity: {
    id: 'serendipity',
    label: 'Serendipity',
    src: `${SISTER_STUDIO_SET}/serendipity.glb`,
  },
  'serendipity-smooth': {
    id: 'serendipity-smooth',
    label: 'Serendipity, smooth arms',
    src: SMOOTH_ARMS.serendipity,
  },
} as const
export type SerendipityLookId = keyof typeof SERENDIPITY_LOOKS

export const ADULT_BASES = {
  female: {
    id: 'female',
    label: 'Adult female base',
    shortLabel: 'Female base',
    src: `${ADULT_STUDIO_SET}/female-base.glb`,
  },
  male: {
    id: 'male',
    label: 'Adult male base',
    shortLabel: 'Male base',
    src: `${ADULT_STUDIO_SET}/male-base.glb`,
  },
  'female-front': {
    id: 'female-front',
    label: 'Adult female base, face forward',
    shortLabel: 'Female, face forward',
    src: `${ADULT_STUDIO_SET}/female-base-front.glb`,
  },
  'male-front': {
    id: 'male-front',
    label: 'Adult male base, face forward',
    shortLabel: 'Male, face forward',
    src: `${ADULT_STUDIO_SET}/male-base-front.glb`,
  },
  'female-smooth': {
    id: 'female-smooth',
    label: 'Adult female base, smooth arms',
    shortLabel: 'Female, smooth arms',
    src: SMOOTH_ARMS.female,
  },
  'male-smooth': {
    id: 'male-smooth',
    label: 'Adult male base, smooth arms',
    shortLabel: 'Male, smooth arms',
    src: SMOOTH_ARMS.male,
  },
} as const
export type AdultBaseId = keyof typeof ADULT_BASES

export const ADULT_HAIR = [
  'none',
  'bob',
  'bun',
  'curls',
  'locs',
  'pixie',
  'ponytail',
  'straight',
  'wave',
  'undercut',
  'mohawk',
] as const
export type AdultHairId = (typeof ADULT_HAIR)[number]

const HAIR_FILE: Record<Exclude<AdultHairId, 'none'>, string> = {
  bob: 'hair-bob.glb',
  bun: 'hair-buns.glb',
  curls: 'hair-curls.glb',
  locs: 'hair-locs.glb',
  pixie: 'hair-pixie.glb',
  ponytail: 'hair-ponytail.glb',
  straight: 'hair-straight.glb',
  wave: 'hair-wave.glb',
  undercut: 'hair-undercut.glb',
  mohawk: 'hair-mohawk.glb',
}

export const ADULT_GEAR_SLOTS = [
  'top',
  'bottom',
  'footwear',
  'headwear',
  'eyewear',
  'gloves',
] as const
export type AdultGearSlot = (typeof ADULT_GEAR_SLOTS)[number]

export const ADULT_GEAR: Record<
  AdultGearSlot,
  readonly { id: string; label: string; file: string; bone: string }[]
> = {
  top: [
    { id: 'jacket', label: 'Jacket', file: 'jacket.glb', bone: 'Spine' },
    { id: 'tunic', label: 'Tunic', file: 'tunic.glb', bone: 'Spine' },
  ],
  bottom: [
    { id: 'trousers', label: 'Trousers', file: 'trousers.glb', bone: 'Hips' },
    { id: 'skirt', label: 'Skirt', file: 'skirt.glb', bone: 'Hips' },
  ],
  footwear: [
    { id: 'shoes', label: 'Shoes', file: 'shoes.glb', bone: 'Hips' },
    { id: 'boots', label: 'Boots', file: 'boots.glb', bone: 'Hips' },
  ],
  headwear: [
    { id: 'beret', label: 'Beret', file: 'beret.glb', bone: 'Head' },
    { id: 'top-hat', label: 'Top hat', file: 'top-hat.glb', bone: 'Head' },
  ],
  eyewear: [
    { id: 'glasses', label: 'Glasses', file: 'glasses.glb', bone: 'Head' },
  ],
  gloves: [
    { id: 'gloves', label: 'Gloves', file: 'gloves.glb', bone: 'Spine' },
  ],
}

export const ADULT_INSERTABLES = [
  { id: 'wand', label: 'Wand', bone: 'Hips' },
  { id: 'curve', label: 'Curve', bone: 'Hips' },
  { id: 'plug', label: 'Plug', bone: 'Hips' },
] as const
export type AdultInsertableId = (typeof ADULT_INSERTABLES)[number]['id']

export type AdultLook = {
  base: AdultBaseId | SerendipityLookId
  hair: AdultHairId
  gear: Partial<Record<AdultGearSlot, string>>
  insertable: AdultInsertableId | ''
}

export const DEFAULT_ADULT_LOOK: AdultLook = {
  base: 'serendipity',
  hair: 'curls',
  gear: {},
  insertable: '',
}

export function isSerendipityLook(
  base: AdultLook['base'],
): base is SerendipityLookId {
  return Object.hasOwn(SERENDIPITY_LOOKS, base)
}

export function hairSrc(hair: AdultHairId): string {
  if (hair === 'none') return ''
  return `${SISTER_STUDIO_SET}/${HAIR_FILE[hair]}`
}

export function gearPiece(slot: AdultGearSlot, id: string) {
  return ADULT_GEAR[slot].find((piece) => piece.id === id) ?? null
}

export function gearSrc(slot: AdultGearSlot, id: string): string {
  const piece = gearPiece(slot, id)
  return piece ? `${ADULT_STUDIO_SET}/gear/${piece.file}` : ''
}

export function visibleInsertables(showMature: boolean) {
  return showMature ? ADULT_INSERTABLES : []
}

export function parseAdultLook(value: unknown, showMature: boolean): AdultLook {
  const row =
    value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  const base =
    typeof row.base === 'string' &&
    (Object.hasOwn(ADULT_BASES, row.base) ||
      Object.hasOwn(SERENDIPITY_LOOKS, row.base))
      ? (row.base as AdultLook['base'])
      : DEFAULT_ADULT_LOOK.base
  const hair = ADULT_HAIR.find((item) => item === row.hair) ?? 'none'
  const gear: AdultLook['gear'] = {}
  const rawGear =
    row.gear !== null &&
    typeof row.gear === 'object' &&
    !Array.isArray(row.gear)
      ? (row.gear as Record<string, unknown>)
      : {}
  for (const slot of ADULT_GEAR_SLOTS) {
    const id = rawGear[slot]
    if (typeof id === 'string' && gearPiece(slot, id)) gear[slot] = id
  }
  const insertable =
    showMature &&
    typeof row.insertable === 'string' &&
    ADULT_INSERTABLES.some((item) => item.id === row.insertable)
      ? (row.insertable as AdultInsertableId)
      : ''
  return { base, hair, gear, insertable }
}

export function studioBaseCharacter(look: AdultLook) {
  if (isSerendipityLook(look.base))
    return {
      src: SERENDIPITY_LOOKS[look.base].src,
      hair: hairSrc(look.hair === 'none' ? 'curls' : look.hair),
      makeup: `${SISTER_STUDIO_SET}/serendipity-makeup-signature.webp`,
      label: SERENDIPITY_LOOKS[look.base].label,
    }
  const base = ADULT_BASES[look.base]
  return {
    src: base.src,
    hair: hairSrc(look.hair),
    makeup: '',
    label: base.label,
  }
}
