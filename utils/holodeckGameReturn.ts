export const HOLODECK_ORIGIN = 'https://holodeck.kindrobots.org'
export const HOLODECK_GAME_RETURN = HOLODECK_ORIGIN + '/?resume=game'

const gamePaths = new Set([
  '/play/arcade',
  '/play/aquarium',
  '/play/bespoke-abode',
  '/play/bhop-ring',
  '/play/checkmate-chaos',
  '/play/chessweeper',
  '/play/comet-city-academy',
  '/play/crystal-street',
  '/play/deepheart',
  '/play/ecotone',
  '/play/emperor-of-dust',
  '/play/game-of-captains',
  '/play/hopeful-hues',
  '/play/memory',
  '/play/monstrique',
  '/play/rainbow-bullet-hell-space-princess',
  '/admin/rainbow-bullet-hell-space-princess',
  '/play/ruler-hooked',
  '/play/save-the-plumber',
  '/play/shifting-desks',
  '/play/sliding-tile-gallery',
  '/play/slime-city',
  '/play/superfamous',
  '/play/tarot',
  '/play/zuzu-gamebook',
  '/play/zuzu-ghost-trail',
  '/play/zuzu-pinball',
  '/play/zuzu-shifting-lands',
  '/play/zuzu-showdown',
])

export function showHolodeckGameReturn(path: string, marker: unknown): boolean {
  return marker === 'holodeck' && gamePaths.has(path.replace(/\/$/, ''))
}

export function canReturnToHolodeckHistory(
  referrer: string,
  routerBack: unknown,
  historyLength: number,
): boolean {
  if (routerBack != null || historyLength < 2) return false
  try {
    const url = new URL(referrer)
    return url.origin === HOLODECK_ORIGIN && !url.username && !url.password
  } catch {
    return false
  }
}
