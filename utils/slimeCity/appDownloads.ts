/**
 * Slime City app downloads for Settings > GET THE APP (slime-city/t-119). The
 * files live as assets of one fixed GitHub release; the tab reads that
 * release from the public GitHub API, so a missing release or asset shows as
 * "not published yet" instead of a broken link. Stores come later.
 */
export const SLIME_CITY_DOWNLOAD_REPO = 'silasfelinus/kind_robots'
export const SLIME_CITY_DOWNLOAD_TAG = 'slime-city-apps'
export const SLIME_CITY_DOWNLOAD_API = `https://api.github.com/repos/${SLIME_CITY_DOWNLOAD_REPO}/releases/tags/${SLIME_CITY_DOWNLOAD_TAG}`

export type SlimeCityPlatform = 'android' | 'windows' | 'ios' | 'other'

export interface SlimeCityDownload {
  platform: Exclude<SlimeCityPlatform, 'other'>
  title: string
  /** Release asset name; null when the platform installs from the browser. */
  asset: string | null
  steps: string[]
}

export const SLIME_CITY_DOWNLOADS: SlimeCityDownload[] = [
  {
    platform: 'android',
    title: 'Android phones and tablets',
    asset: 'SlimeCity-android.apk',
    steps: [
      'Download the APK on your Android device.',
      'Open it and allow your browser or Files app to install unknown apps when asked.',
      'Updating from an older download? Uninstall that one first. Your save lives on your Kind Robots account.',
    ],
  },
  {
    platform: 'windows',
    title: 'Windows 10 and 11',
    asset: 'SlimeCity-windows-x64.zip',
    steps: [
      'Download the zip and extract it anywhere.',
      'Open the Slime City folder and run SlimeCity.exe.',
      'If Windows SmartScreen warns about an unrecognized app, choose More info, then Run anyway.',
    ],
  },
  {
    platform: 'ios',
    title: 'iPhone and iPad',
    asset: null,
    steps: [
      'Open kindrobots.org/play/slime-city in Safari.',
      'Tap Share, then Add to Home Screen.',
      'Launch Slime City from its new icon. It opens full screen like an app. An App Store version comes later.',
    ],
  },
]

export interface SlimeCityReleaseAsset {
  name: string
  size: number
  updated_at: string
  browser_download_url: string
}

/** Only https downloads from GitHub itself are offered as links. */
export function safeDownloadUrl(url: string | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname === 'github.com'
      ? parsed.href
      : null
  } catch {
    return null
  }
}

/** iPadOS Safari reports a Mac; a touch screen tells them apart. */
export function detectSlimeCityPlatform(
  userAgent: string,
  touchPoints = 0,
): SlimeCityPlatform {
  const ua = userAgent.toLowerCase()
  if (/android/.test(ua)) return 'android'
  if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && touchPoints > 1))
    return 'ios'
  if (/windows/.test(ua)) return 'windows'
  return 'other'
}

export function formatDownloadSize(bytes: number): string {
  if (!bytes) return ''
  return `${Math.max(1, Math.round(bytes / 1048576))} MB`
}
