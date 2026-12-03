/**
 * Device-only record that this browser has finished or skipped the Slime
 * City tutorial. Signed-in players also carry it in their story save.
 */
const TUTORIAL_KEY = 'kr-slime-city-tutorial-v1'

export function readTutorialDone(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === 'done'
  } catch {
    return false
  }
}

export function writeTutorialDone(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(TUTORIAL_KEY, 'done')
  } catch {
    // Storage can be disabled; the tutorial is simply offered again.
  }
}
