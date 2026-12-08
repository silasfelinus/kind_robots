// Real-input drivers for the Save the Plumber Beekeeper's Cottage (3-b): a
// left/right catching controller that reads only what is on screen (the
// falling honey lanterns and her own position), and a hands-off control.
import { HONEY_FLOOR_Y } from '../arcade/games/savePlumberLevels'
import type { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Game = ReturnType<typeof createSavePlumberPreview>

const JAR_MOUTH_FROM_FEET = 20 + 14
const DEADZONE = 5

export function frame(
  game: Game,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

/**
 * Chase the falling lantern nearest the floor that the jar can still meet,
 * holding Left or Right only, and stand still under it. Plays until the round
 * pays out and the results banner is up.
 */
export function catchHoneyRound(game: Game, limit = 3000) {
  let frames = 0
  const buttons = new Set<ArcadeButton>()
  for (; frames < limit && game.mode === 'play'; frames++) {
    const hero = game.hero
    const mouth = hero.y + 20 - JAR_MOUTH_FROM_FEET
    const target = (game.honeyRound?.falling ?? [])
      .filter((lantern) => lantern.y <= mouth + 8 && lantern.y < HONEY_FLOOR_Y)
      .sort((a, b) => b.y - a.y)[0]
    const held: ArcadeButton[] = []
    if (target) {
      const dx = target.x - hero.x
      if (Math.abs(dx) > DEADZONE) held.push(dx > 0 ? 'right' : 'left')
      else if (Math.abs(hero.vx) > 1) held.push(hero.vx > 0 ? 'left' : 'right')
    }
    for (const b of held) buttons.add(b)
    frame(game, held)
  }
  return { frames, buttons: [...buttons] }
}

/** No buttons at all until the round ends. */
export function standStill(game: Game, limit = 3000) {
  let frames = 0
  for (; frames < limit && game.mode === 'play'; frames++) frame(game)
  return { frames }
}
