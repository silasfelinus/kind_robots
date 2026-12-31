// /utils/plainArtCopy.ts
//
// The art queue refuses a doubled full stop: two copy fields pasted together
// read as ".." and the painter gets neither sentence. Collapse runs of stops
// before a producer joins its fields.

/** One stop, never two: ".." and "..." become "." so assembled copy can pass. */
export function plainArtCopy(text: string): string {
  return text.replace(/…+/g, '.').replace(/\.{2,}/g, '.')
}
