// A makeover for a sister's own model: body sliders, makeup and what she
// wears on her skin. Bounded whole numbers and fixed names only, mirrored by
// the Holodeck (packages/scene-protocol/makeover.ts). Her hairstyle is
// head.hairstyle.

export const SHAPE_SLIDERS = [
  'height',
  'arms',
  'tone',
  'bust',
  'waist',
  'hips',
] as const
export type ShapeSlider = (typeof SHAPE_SLIDERS)[number]
/** Sliders run from -SHAPE_LIMIT to SHAPE_LIMIT; 0 is how she was made. */
export const SHAPE_LIMIT = 10
export const MAKEUPS = [
  'signature',
  'none',
  'soft',
  'rose',
  'neon',
  'noir',
  'gold',
] as const
export type Makeup = (typeof MAKEUPS)[number]
export const SKIN_EXTRAS = ['freckles', 'tattoo', 'jewelry'] as const
export type SkinExtra = (typeof SKIN_EXTRAS)[number]
export type Makeover = {
  shape: Record<ShapeSlider, number>
  makeup: Makeup
} & Record<SkinExtra, boolean>

function exact(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((k) => !Object.hasOwn(value, k))
  )
    throw Error('Invalid makeover')
  return value as Record<string, unknown>
}
export function parseMakeover(value: unknown): Makeover {
  const row = exact(value, ['shape', 'makeup', ...SKIN_EXTRAS]),
    shape = exact(row.shape, SHAPE_SLIDERS)
  if (
    !(MAKEUPS as readonly unknown[]).includes(row.makeup) ||
    SKIN_EXTRAS.some((k) => typeof row[k] !== 'boolean') ||
    SHAPE_SLIDERS.some(
      (k) =>
        !Number.isInteger(shape[k]) ||
        Math.abs(shape[k] as number) > SHAPE_LIMIT,
    )
  )
    throw Error('Invalid makeover')
  return {
    shape: Object.fromEntries(
      SHAPE_SLIDERS.map((k) => [k, (shape[k] as number) + 0 || 0]),
    ) as Record<ShapeSlider, number>,
    makeup: row.makeup as Makeup,
    freckles: row.freckles as boolean,
    tattoo: row.tattoo as boolean,
    jewelry: row.jewelry as boolean,
  }
}
