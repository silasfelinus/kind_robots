// Every picture the game can show, by name. A name with no path shows a plain
// stand-in, so finished pictures can arrive one at a time and nothing else has
// to change. Pictures never carry words, costs or numbers.
//
//   card/<card id>            12:11 illustration, shown square to very wide
//   frame/<category>          card frame, clear in the middle
//   back/bog, back/market     card backs
//   ingredient/<kind>         transparent icon, `curse` included
//   witch/<id>/<mood>         portrait; `calm` stands in for missing moods
//   step/<forage|draft|bewitch>
//   scene/<splash|table>
import { CARDS } from './cards'
import { CPU_WITCHES } from './cpu'
import { INGREDIENTS } from './types'

export type BogMood =
  'calm' | 'tempted' | 'smug' | 'cursed' | 'burst' | 'crowned'

const at = (file: string) => `/bog-witch/art/${file}.webp`

export const BOG_ART: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    CARDS.map(({ id }) => [`card/${id}`, at(`card/${id}`)]),
  ),
  ...Object.fromEntries(
    [...INGREDIENTS, 'curse'].map((kind) => [
      `ingredient/${kind}`,
      at(`ingredient/${kind}`),
    ]),
  ),
  ...Object.fromEntries(
    ['you', ...CPU_WITCHES.map(({ id }) => id)].map((id) => [
      `witch/${id}/calm`,
      at(`witch/${id}`),
    ]),
  ),
  'back/bog': at('back/bog'),
  'frame/familiar': at('frame/familiar'),
  'frame/potion': at('frame/potion'),
  'frame/hex': at('frame/hex'),
  'step/forage': at('step/forage'),
  'step/draft': at('step/draft'),
  'step/bewitch': at('step/bewitch'),
  'scene/splash': at('scene/splash'),
}

export function bogArt(name: string): string | null {
  const exact = BOG_ART[name]
  if (exact) return exact
  const [kind, id] = name.split('/')
  return kind === 'witch' ? (BOG_ART[`witch/${id}/calm`] ?? null) : null
}
