// Real-input drivers for the Save the Plumber Kitemaker's Loft (5-b): a
// reeling controller that reads only what is on screen (the rings riding in
// and her kite's height) and holds Up or Down to meet the next ring, and a
// hands-off control that never reels.
import { KITE_REEL, KITE_TRAIL } from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

export function frame(
  game: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

/**
 * Reel the kite to the height of the nearest ring still upwind of it,
 * holding Up or Down only, until the round pays out and its banner is up.
 */
export function flyKiteRound(game: PlumberRun, limit = 3000) {
  let frames = 0
  const buttons = new Set<ArcadeButton>()
  for (; frames < limit && game.mode === 'play'; frames++) {
    const round = game.kiteRound
    const kiteX = game.hero.x - KITE_TRAIL
    const next = (round?.rings ?? [])
      .filter((ring) => ring.x >= kiteX)
      .sort((a, b) => a.x - b.x)[0]
    const held: ArcadeButton[] = []
    if (round && next) {
      const dy = next.y - round.kiteY
      if (dy < -KITE_REEL / 2) held.push('up')
      else if (dy > KITE_REEL / 2) held.push('down')
    }
    for (const b of held) buttons.add(b)
    frame(game, held)
  }
  return { frames, buttons: [...buttons] }
}

/** No buttons at all until the round ends. */
export function holdStill(game: PlumberRun, limit = 3000) {
  let frames = 0
  for (; frames < limit && game.mode === 'play'; frames++) frame(game)
  return { frames }
}
