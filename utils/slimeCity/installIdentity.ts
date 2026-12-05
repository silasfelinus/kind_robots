export const SLIME_CITY_MANIFEST = '/slime-city/manifest.webmanifest'
export const SLIME_CITY_TOUCH_ICON =
  '/_ipx/f_png&s_180x180&fit_cover/slime-city/link-preview.webp'

export function isSlimeCityInstallRoute(path: string): boolean {
  const normalized = path.replace(/\/+$/, '')
  return (
    normalized === '/play/slime-city' || normalized === '/play/slime-city-pvp'
  )
}

export const SLIME_CITY_APP_LAUNCH = '/play/slime-city?app=slime-city'

export function isSlimeCityAppLaunch(path: string, marker: unknown): boolean {
  return isSlimeCityInstallRoute(path) && marker === 'slime-city'
}

export function slimeCityLoginTarget(fullPath: string): string {
  const base = 'https://kindrobots.invalid'
  let target = SLIME_CITY_APP_LAUNCH
  if (fullPath.startsWith('/') && !fullPath.startsWith('//')) {
    try {
      const url = new URL(fullPath, base)
      if (url.origin === base && isSlimeCityInstallRoute(url.pathname)) {
        url.searchParams.set('app', 'slime-city')
        target = url.pathname + url.search + url.hash
      }
    } catch {
      // Invalid URLs retain the safe default game launch target.
    }
  }
  return '/login?returnTo=' + encodeURIComponent(target)
}

export function isSlimeCityNotificationLink(path: string | null | undefined) {
  return (
    typeof path === 'string' &&
    isSlimeCityInstallRoute(path.split(/[?#]/)[0] ?? '')
  )
}
