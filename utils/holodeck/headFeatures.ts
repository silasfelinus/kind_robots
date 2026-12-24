// Public-safe IDs for original head geometry on the shared Holodeck rig.
// Older appearances omit head, retaining the character's signature hairstyle.
export const HEAD_FEATURES = {
  hairstyle: [
    'signature',
    'bald',
    'buzz',
    'bob',
    'curls',
    'ponytail',
    'mohawk',
    'buns',
    'wave',
    'bouffant',
    'pixie',
    'fingerwaves',
    'beehive',
    'boxbraids',
    'locs',
    'shag',
    'straight',
    'victoryrolls',
    'flip',
    'sidecut',
    'undercut',
    'crownbraid',
    'pigtails',
    'bantuknots',
    'mullet',
    'dreads',
    'dreadtail',
    'sidetail',
    'hime',
    'fluffy',
  ],
  eyes: ['classic', 'round', 'narrow'],
  brows: ['classic', 'bold', 'arched'],
  nose: ['classic', 'button', 'long'],
  mouth: ['classic', 'smile', 'full'],
  beard: ['none', 'mustache', 'goatee', 'beard'],
  iris: ['dark', 'brown', 'blue', 'green', 'violet'],
} as const
export type HeadSlot = keyof typeof HEAD_FEATURES
export type HeadFeatures = {
  [S in HeadSlot]: (typeof HEAD_FEATURES)[S][number]
}
export const DEFAULT_HEAD_FEATURES: HeadFeatures = {
  hairstyle: 'signature',
  eyes: 'classic',
  brows: 'classic',
  nose: 'classic',
  mouth: 'classic',
  beard: 'none',
  iris: 'dark',
}

export function parseHeadFeatures(value: unknown): HeadFeatures {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid head features.')
  const row = value as Record<string, unknown>
  const slots = Object.keys(HEAD_FEATURES) as HeadSlot[]
  if (
    Object.keys(row).length !== slots.length ||
    slots.some(
      (slot) =>
        !Object.hasOwn(row, slot) ||
        !(HEAD_FEATURES[slot] as readonly unknown[]).includes(row[slot]),
    )
  )
    throw new Error('Unsupported head feature.')
  return {
    hairstyle: row.hairstyle as HeadFeatures['hairstyle'],
    eyes: row.eyes as HeadFeatures['eyes'],
    brows: row.brows as HeadFeatures['brows'],
    nose: row.nose as HeadFeatures['nose'],
    mouth: row.mouth as HeadFeatures['mouth'],
    beard: row.beard as HeadFeatures['beard'],
    iris: row.iris as HeadFeatures['iris'],
  }
}
