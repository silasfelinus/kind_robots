import { normalizeMediaPath } from './artImageSource'

export const SERENDIPITY_PORTRAIT = '/title-art/admin-serendipity.webp'
export const DEFAULT_SERENDIPITY_KEY = 'assistant:serendipity'

export function catalogPortrait(
  ...paths: (string | null | undefined)[]
): string {
  for (const path of paths) {
    const normalized = normalizeMediaPath(path)
    if (
      /^\/(?:images|title-art)\/[a-z0-9_./ -]+\.(?:webp|png|jpe?g|avif|gif)$/i.test(
        normalized,
      ) &&
      !normalized.includes('..')
    )
      return normalized
  }
  return ''
}
