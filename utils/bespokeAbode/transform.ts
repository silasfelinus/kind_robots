import { ABODE_ITEM_MAP } from './catalog'
import type { AbodeRoom } from './save'

/**
 * Mirror a room across its back corner diagonal: the left and right back
 * walls swap, every standing piece moves to its reflected tile and turns to
 * match, and wall pieces cross to the other wall at the same spot. Flipping
 * twice restores the room exactly.
 */
export function flipRoom(target: AbodeRoom): void {
  const width = target.width
  target.width = target.depth
  target.depth = width
  for (const item of target.items) {
    item.facing = (item.facing ^ 1) as typeof item.facing
    if (ABODE_ITEM_MAP[item.item]?.mount === 'wall') continue
    const x = item.x
    item.x = item.y
    item.y = x
  }
}
