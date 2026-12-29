import { portraitArtImageId } from './forumBotPortraits'

export function characterPortraitArtId(path: string | null): number | null {
  const raw = path?.trim()
  if (!raw || raw.startsWith('//') || raw.includes('\\')) return null
  try {
    const url = new URL(raw, 'https://kindrobots.org')
    if (url.protocol !== 'https:' || url.port || url.username || url.password)
      return null
    if (url.hostname === 'kindrobots.org') {
      const deepheart = /^\/api\/deepheart\/art\/([1-9]\d{0,9})$/.exec(
        url.pathname,
      )
      const id = Number(deepheart?.[1] ?? portraitArtImageId(url.pathname))
      return id > 0 && id <= 2_147_483_647 ? id : null
    }
    if (url.hostname === 'media.acrocatranch.com') {
      const id = portraitArtImageId(url.pathname)
      return id !== null && id <= 2_147_483_647 ? id : null
    }
  } catch {
    return null
  }
  return null
}
