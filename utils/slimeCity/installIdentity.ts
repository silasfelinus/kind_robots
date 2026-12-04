export const SLIME_CITY_MANIFEST = '/slime-city/manifest.webmanifest'
export const SLIME_CITY_TOUCH_ICON =
  '/_ipx/f_png&s_180x180&fit_cover/slime-city/link-preview.webp'

export function isSlimeCityInstallRoute(path: string): boolean {
  const normalized = path.replace(/\/+$/, '')
  return (
    normalized === '/play/slime-city' || normalized === '/play/slime-city-pvp'
  )
}
