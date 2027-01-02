import catalog from './characterParts.json'
import {
  characterPart,
  PART_SLOTS,
  partsFor,
  type CharacterPart,
  type PartGroup,
  type PartSlot,
} from './characterParts'
import { exactKeys, record } from './animatorSceneRead'

/** What a character looks like, in catalog ids and numbers only. */
export type CharacterRecipe = {
  version: 1
  parts: { body: string; head: string } & Partial<Record<PartSlot, string>>
  shape: Partial<Record<CharacterShape, number>>
  colors: Record<string, string>
  makeup: number
  seed: number | null
}

type ShapeControl = { id: string; label: string; ends: string }
export const SHAPE_GROUPS = [
  {
    id: 'build',
    label: 'Build',
    controls: [
      { id: 'figure', label: 'Figure', ends: 'masculine to feminine' },
      { id: 'height', label: 'Height', ends: 'short to tall' },
      { id: 'weight', label: 'Weight', ends: 'slim to full' },
      { id: 'muscle', label: 'Muscle', ends: 'soft to strong' },
      { id: 'shoulders', label: 'Shoulders', ends: 'narrow to broad' },
      { id: 'bust', label: 'Chest', ends: 'small to full' },
      { id: 'waist', label: 'Waist', ends: 'narrow to wide' },
      { id: 'belly', label: 'Belly', ends: 'flat to round' },
      { id: 'hips', label: 'Hips', ends: 'narrow to wide' },
      { id: 'legs', label: 'Leg length', ends: 'short to long' },
    ],
  },
  {
    id: 'face',
    label: 'Face',
    controls: [
      { id: 'faceRound', label: 'Face shape', ends: 'long to round' },
      { id: 'jaw', label: 'Jaw', ends: 'narrow to wide' },
      { id: 'chin', label: 'Chin', ends: 'small to strong' },
      { id: 'cheeks', label: 'Cheeks', ends: 'hollow to full' },
      { id: 'eyeSize', label: 'Eye size', ends: 'small to large' },
      { id: 'eyeOpen', label: 'Eyelids', ends: 'sleepy to wide' },
      { id: 'eyeTilt', label: 'Eye tilt', ends: 'down to up' },
      { id: 'eyeSpacing', label: 'Eye spacing', ends: 'close to wide' },
      { id: 'browHeight', label: 'Brow height', ends: 'low to high' },
      { id: 'browAngle', label: 'Brow angle', ends: 'soft to fierce' },
      { id: 'noseSize', label: 'Nose size', ends: 'small to large' },
      { id: 'noseWidth', label: 'Nose width', ends: 'narrow to wide' },
      { id: 'noseTip', label: 'Nose tip', ends: 'down to up' },
      { id: 'mouthWidth', label: 'Mouth', ends: 'narrow to wide' },
      { id: 'lips', label: 'Lips', ends: 'thin to full' },
      { id: 'ears', label: 'Ears', ends: 'small to large' },
      { id: 'earPoint', label: 'Ear points', ends: 'round to pointed' },
      { id: 'age', label: 'Age', ends: 'young adult to elder' },
    ],
  },
] as const satisfies readonly {
  id: string
  label: string
  controls: readonly ShapeControl[]
}[]
export type CharacterShape =
  (typeof SHAPE_GROUPS)[number]['controls'][number]['id']

/** These two only go one way from the resting face. */
const ONE_WAY: readonly string[] = ['age', 'earPoint']
export const shapeMinimum = (id: string) => (ONE_WAY.includes(id) ? 0 : -1)

const SHAPE_IDS: readonly string[] = SHAPE_GROUPS.flatMap(({ controls }) =>
  controls.map(({ id }) => id),
)
const CLOTHING = PART_SLOTS.filter(
  (slot) => slot !== 'body' && slot !== 'head' && slot !== 'hair',
)
const BODY_COLORS = ['skin', 'accent', 'hair', 'eyes', 'lips', 'lids', 'base']
const COLOR_IDS: readonly string[] = [
  ...BODY_COLORS,
  'metal',
  ...CLOTHING.flatMap((slot) => [slot, `${slot}Trim`]),
]
const HEX = /^#[0-9a-f]{6}$/
export const MAX_RECIPE_JSON = 6_000

export const DEFAULT_COLORS: Record<string, string> = {
  skin: '#d99a72',
  accent: '#f4e6d2',
  hair: '#2a1a1f',
  eyes: '#2f7f79',
  lips: '#9c2740',
  lids: '#7d56a0',
  base: '#4b3160',
  metal: '#e0a53f',
  headwear: '#5f3577',
  headwearTrim: '#3b9898',
  eyewear: '#2a1a2e',
  eyewearTrim: '#e07aa6',
  onepiece: '#5f3577',
  onepieceTrim: '#3b9898',
  top: '#3b9898',
  topTrim: '#ecb458',
  bottom: '#5f3577',
  bottomTrim: '#3b9898',
  outer: '#b5451f',
  outerTrim: '#ecb458',
  belt: '#2c2030',
  beltTrim: '#68bab3',
  gloves: '#7b212d',
  glovesTrim: '#cf8b28',
  shoes: '#5f3577',
  shoesTrim: '#3b9898',
  tail: '#2a1a1f',
  tailTrim: '#f4e6d2',
  wings: '#7d56a0',
  wingsTrim: '#2c2030',
}

/** A suit or dress takes the place of a top and a bottom, and back again. */
const REPLACES: Partial<Record<PartSlot, PartSlot[]>> = {
  onepiece: ['top', 'bottom'],
  top: ['onepiece'],
  bottom: ['onepiece'],
}

export function partGroup(recipe: CharacterRecipe): PartGroup {
  return characterPart(recipe.parts.head)?.group ?? 'human'
}

/** Why a part cannot be worn with the rest of this character, or null. */
export function partConflict(
  recipe: Pick<CharacterRecipe, 'parts'>,
  part: CharacterPart,
): string | null {
  const head = characterPart(recipe.parts.head)
  if (part.slot === 'hair' && head?.group !== 'human')
    return 'Hair needs a person’s head.'
  return part.slot === 'eyewear' && head?.id === 'frog-head'
    ? 'The frog’s eyes are too high up for glasses.'
    : null
}

function settled(parts: CharacterRecipe['parts']): CharacterRecipe['parts'] {
  return Object.fromEntries(
    Object.entries(parts).filter(([, id]) => {
      const part = characterPart(id)
      return part && !partConflict({ parts }, part)
    }),
  ) as CharacterRecipe['parts']
}

function without(
  parts: CharacterRecipe['parts'],
  slots: PartSlot[],
): CharacterRecipe['parts'] {
  return Object.fromEntries(
    Object.entries(parts).filter(([slot]) => !slots.includes(slot as PartSlot)),
  ) as CharacterRecipe['parts']
}

export function wearPart(recipe: CharacterRecipe, id: string): CharacterRecipe {
  const part = characterPart(id)
  if (!part || partConflict(recipe, part)) return recipe
  const parts = without(recipe.parts, REPLACES[part.slot] ?? [])
  return { ...recipe, parts: settled({ ...parts, [part.slot]: part.id }) }
}

export function removePart(
  recipe: CharacterRecipe,
  slot: PartSlot,
): CharacterRecipe {
  if (slot === 'body' || slot === 'head') return recipe
  return { ...recipe, parts: without(recipe.parts, [slot]) }
}

export function defaultCharacter(): CharacterRecipe {
  return {
    version: 1,
    parts: {
      body: 'human-body',
      head: 'human-head',
      hair: 'wig-curls',
      onepiece: 'space-jumpsuit',
      belt: 'round-belt',
      shoes: 'gogo-boots',
    },
    shape: { figure: 0.6 },
    colors: { ...DEFAULT_COLORS },
    makeup: 0.8,
    seed: null,
  }
}

function readParts(value: unknown): CharacterRecipe['parts'] | null {
  if (!record(value)) return null
  const parts: Partial<Record<PartSlot, string>> = {}
  for (const [slot, id] of Object.entries(value)) {
    const part = typeof id === 'string' ? characterPart(id) : null
    if (!part || part.slot !== slot) return null
    parts[part.slot] = part.id
  }
  const { body, head, onepiece, top, bottom } = parts
  if (!body || !head || (onepiece && (top || bottom))) return null
  const whole = { ...parts, body, head }
  return Object.values(whole).some((id) =>
    partConflict({ parts: whole }, characterPart(id)!),
  )
    ? null
    : whole
}

function readShape(value: unknown): CharacterRecipe['shape'] | null {
  if (!record(value)) return null
  const shape: Record<string, number> = {}
  for (const [id, amount] of Object.entries(value)) {
    if (
      !SHAPE_IDS.includes(id) ||
      typeof amount !== 'number' ||
      !(amount >= shapeMinimum(id) && amount <= 1)
    )
      return null
    if (amount) shape[id] = Math.round(amount * 100) / 100
  }
  return shape
}

function readColors(value: unknown): Record<string, string> | null {
  if (!record(value)) return null
  for (const [id, color] of Object.entries(value))
    if (
      !COLOR_IDS.includes(id) ||
      typeof color !== 'string' ||
      !HEX.test(color)
    )
      return null
  return { ...DEFAULT_COLORS, ...(value as Record<string, string>) }
}

/** Reads a recipe from anywhere. Anything unknown makes the whole thing null. */
export function readCharacterRecipe(value: unknown): CharacterRecipe | null {
  if (
    !record(value) ||
    !exactKeys(value, [
      'version',
      'parts',
      'shape',
      'colors',
      'makeup',
      'seed',
    ]) ||
    value.version !== 1
  )
    return null
  const { makeup, seed } = value
  const parts = readParts(value.parts)
  const shape = readShape(value.shape)
  const colors = readColors(value.colors)
  return parts &&
    shape &&
    colors &&
    typeof makeup === 'number' &&
    makeup >= 0 &&
    makeup <= 1 &&
    (seed === null ||
      (Number.isInteger(seed) &&
        (seed as number) >= 0 &&
        (seed as number) < 2 ** 32))
    ? { version: 1, parts, shape, colors, makeup, seed: seed as number | null }
    : null
}

/** Mulberry32: the same seed gives the same character in every browser. */
function generator(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

const SKINS = [
  '#f6d3b8',
  '#eebd97',
  '#d99a72',
  '#c07f55',
  '#9a5f3c',
  '#7a452b',
  '#5a3120',
  '#8fc7a4',
  '#9db5e6',
]
const FURS = ['#c9732d', '#8a6b57', '#5d5a66', '#e8dccb', '#2f2b33', '#d9a257']
const METALS = [
  '#b9c2cc',
  '#d99a4e',
  '#68bab3',
  '#c9566b',
  '#8f7bc4',
  '#f0ead8',
]
const HAIRS = [
  '#17131c',
  '#2f1a14',
  '#6a3a1e',
  '#b5451f',
  '#e3b45a',
  '#bfbac0',
  '#d1447e',
  '#3b9898',
  '#6c4bb4',
]
const PALETTES = [
  ['#5f3577', '#3b9898', '#ecb458'],
  ['#7b212d', '#cf8b28', '#f4e6d2'],
  ['#1f4f74', '#f0913a', '#f4e6d2'],
  ['#2f6b4a', '#f2c84b', '#8c2f39'],
  ['#d1447e', '#33276b', '#68bab3'],
  ['#e0702f', '#5b2a4f', '#f2d59b'],
]

/** Builds a whole character from one number, within one family. */
export function randomCharacter(
  seed: number,
  family: PartGroup,
): CharacterRecipe {
  const next = generator(seed)
  const pick = <T>(list: readonly T[]) =>
    list[Math.floor(next() * list.length)]!
  const maybe = (slot: PartSlot, chance: number) =>
    next() < chance ? pick(partsFor(slot)).id : undefined
  const spread = (size: number) =>
    Math.round((next() + next() - 1) * size * 100) / 100
  const heads = partsFor('head').filter((part) => part.group === family)
  const bodies = partsFor('body').filter(
    (part) => part.group === (family === 'robot' ? 'robot' : 'human'),
  )
  const dressed = family === 'robot' ? 0.5 : 1
  const suit = next() < 0.45
  const worn: Partial<Record<PartSlot, string>> = {
    hair: family === 'human' ? pick(partsFor('hair')).id : undefined,
    onepiece: suit ? maybe('onepiece', dressed) : undefined,
    top: suit ? undefined : maybe('top', dressed),
    bottom: suit ? undefined : maybe('bottom', dressed),
    outer: maybe('outer', 0.25),
    belt: maybe('belt', 0.3),
    shoes: maybe('shoes', family === 'robot' ? 0.2 : 0.9),
    gloves: maybe('gloves', 0.2),
    headwear: maybe('headwear', family === 'human' ? 0.2 : 0.15),
    eyewear: maybe('eyewear', 0.2),
    tail: maybe('tail', family === 'animal' ? 0.85 : 0.04),
    wings: maybe('wings', 0.06),
  }
  const shape: Record<string, number> = {}
  for (const id of SHAPE_IDS)
    shape[id] = Math.max(shapeMinimum(id), spread(id === 'figure' ? 1 : 0.7))
  if (next() > 0.15) shape.earPoint = 0
  if (next() > 0.3) shape.age = 0
  const hair = pick(family === 'animal' ? FURS : HAIRS)
  const colors: Record<string, string> = {
    ...DEFAULT_COLORS,
    skin: pick({ human: SKINS, animal: FURS, robot: METALS }[family]),
    hair,
    eyes: pick(['#2f7f79', '#3a2a22', '#4d7fb8', '#5c8f3b', '#8a5a2b']),
    lids: pick(['#7d56a0', '#3b9898', '#c9566b', '#cf8b28']),
    lips: pick(['#9c2740', '#c25a52', '#7a2f5b', '#a8503a']),
  }
  const palette = pick(PALETTES)
  for (const slot of CLOTHING) {
    const main = Math.floor(next() * palette.length)
    colors[slot] = palette[main]!
    colors[`${slot}Trim`] = palette[(main + 1) % palette.length]!
  }
  colors.tail = family === 'animal' ? colors.skin! : hair
  return readCharacterRecipe({
    version: 1,
    parts: settled({
      body: pick(bodies).id,
      head: pick(heads).id,
      ...Object.fromEntries(
        Object.entries(worn).filter(([, id]) => id !== undefined),
      ),
    }),
    shape,
    colors,
    makeup: Math.round(next() * 100) / 100,
    seed: seed >>> 0,
  })!
}

/** The colors that change something on this character, in picking order. */
export function usedColors(
  recipe: CharacterRecipe,
): { id: string; label: string }[] {
  const worn = PART_SLOTS.flatMap((slot) => {
    const part = characterPart(recipe.parts[slot])
    return part ? [{ slot, part }] : []
  })
  const has = (paint: string) =>
    worn.some(({ part }) => part.colors.includes(paint))
  const group = partGroup(recipe)
  const list = [
    {
      id: 'skin',
      label: { human: 'Skin', animal: 'Fur', robot: 'Shell' }[group],
    },
    ...(has('fur2') ? [{ id: 'accent', label: 'Muzzle' }] : []),
    ...(has('hair') ? [{ id: 'hair', label: 'Hair' }] : []),
    { id: 'eyes', label: has('lamp') ? 'Lights' : 'Eyes' },
    ...(group === 'human' ? [{ id: 'lips', label: 'Lips' }] : []),
    ...(group === 'robot' ? [] : [{ id: 'lids', label: 'Eyelids' }]),
    ...(has('base') ? [{ id: 'base', label: 'Undersuit' }] : []),
    ...(has('metal') ? [{ id: 'metal', label: 'Metal' }] : []),
  ]
  for (const { slot, part } of worn) {
    if (!(CLOTHING as PartSlot[]).includes(slot)) continue
    if (part.colors.includes('main') || slot === 'tail')
      list.push({ id: slot, label: part.label })
    if (part.colors.some((paint) => paint === 'trim' || paint === 'sole'))
      list.push({ id: `${slot}Trim`, label: `${part.label}, trim` })
  }
  return list
}

const CARTOON_FACE: readonly string[] = [
  'faceRound',
  'eyeOpen',
  'eyeSpacing',
  'browHeight',
  'browAngle',
  'ears',
]

/** The sliders that change something on this kind of character. */
export function shapeControls(family: PartGroup) {
  return SHAPE_GROUPS.map(({ id, label, controls }) => ({
    id,
    label,
    controls: (
      controls as readonly (ShapeControl & { id: CharacterShape })[]
    ).filter(
      (control) =>
        id === 'build' ||
        family === 'human' ||
        CARTOON_FACE.includes(control.id),
    ),
  }))
}

export const CATALOG_SHAPES: readonly string[] = catalog.shapes
