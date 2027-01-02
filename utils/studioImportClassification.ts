export const studioImportClasses = {
  unclassified: 'Unclassified',
  humanoid: 'Humanoid',
  cat: 'Cat',
  prop: 'Prop',
  other: 'Other',
} as const

export type StudioImportClass = keyof typeof studioImportClasses

export function parseStudioImportClass(
  value: unknown,
): StudioImportClass | null {
  return typeof value === 'string' && Object.hasOwn(studioImportClasses, value)
    ? (value as StudioImportClass)
    : null
}
