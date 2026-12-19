/**
 * Device-only record of the Slime City tutorial on this browser: whether it
 * was finished or skipped, whether its first-visit offer was already turned
 * down, and whether the player switched its offers off. Signed-in players
 * also carry "done" in their story save.
 */
const TUTORIAL_KEY = 'kr-slime-city-tutorial-v1'
const OFFERS_KEY = 'kr-slime-city-tutorial-offers-v1'
const GAMES_KEY = 'kr-slime-city-vs-games-v1'

export type TutorialDeviceState = 'new' | 'offered' | 'done'

function read(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Storage can be disabled; the preference simply does not stick.
  }
}

export function readTutorialState(): TutorialDeviceState {
  const saved = read(TUTORIAL_KEY)
  return saved === 'done' || saved === 'offered' ? saved : 'new'
}

export function writeTutorialState(state: TutorialDeviceState): void {
  write(TUTORIAL_KEY, state)
}

export function readTutorialOffers(): boolean {
  return read(OFFERS_KEY) !== 'off'
}

export function writeTutorialOffers(on: boolean): void {
  write(OFFERS_KEY, on ? 'on' : 'off')
}

/** VS matches finished on this device, against the CPU or a player. */
export function readVsGames(): number {
  const count = Number(read(GAMES_KEY))
  return Number.isInteger(count) && count > 0 ? count : 0
}

export function writeVsGames(count: number): void {
  write(GAMES_KEY, String(count))
}
