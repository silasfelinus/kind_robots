export const CHANNEL_ARTWORK_FALLBACKS: Record<string, string> = {
  arcade: '/arcade/arcade-attract-splash.webp',
  projects: '/images/botcafe.webp',
  admin: '/art-archive/link-preview.webp',
}

export function resolveNavigationArtwork(
  image: string | undefined,
  channelImage: string | undefined,
  channelKey: string,
  failed: ReadonlySet<string>,
): string {
  const candidates = [
    image,
    channelImage,
    CHANNEL_ARTWORK_FALLBACKS[channelKey],
    ...(channelKey === 'arcade' || channelKey === 'projects'
      ? []
      : ['/arcade/link-preview.webp']),
  ]

  return (
    candidates.find((candidate) => candidate && !failed.has(candidate)) || ''
  )
}
