// Every picture the game can show, by name. A name with no path shows a plain
// stand-in, so finished pictures can arrive one at a time and nothing else has
// to change. Pictures never carry words, costs or numbers.
//
//   card/<card id>            12:11 illustration, shown square to very wide
//   frame/<category>          card frame, clear in the middle; `ingredient` too
//   edge/<category>           slim border for cards on the table
//   back/bog, back/market     card backs
//   ingredient/<kind>         transparent icon, `curse` included
//   witch/<id>/<mood>         portrait; `calm` stands in for missing moods
//   step/<forage|draft|bewitch>
//   scene/<splash|title>
//   layer/<name>              the bog behind the table, back to front
//   panel/<paper|paper-lit|sheet>  the paper every note is written on
//   button/<purple|moss|wood> painted signs
//   icon/<name>               interface icons
import { CARDS } from './cards'
import { CPU_WITCHES } from './cpu'
import { INGREDIENTS } from './types'

export type BogMood =
  'calm' | 'tempted' | 'smug' | 'cursed' | 'burst' | 'crowned'

export const BOG_ICONS = [
  'hand',
  'basket',
  'hat',
  'cauldron',
  'candle',
  'jar',
  'burst',
  'crown',
  'cat',
  'nail',
  'moon',
  'feather',
] as const
export type BogIcon = (typeof BOG_ICONS)[number]

const LAYERS = ['bog', 'planks', 'moss', 'clump', 'reeds']
const CATEGORIES = ['familiar', 'potion', 'hex']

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
  ...Object.fromEntries(
    [
      ...['bog', 'market'].map((id) => `back/${id}`),
      ...[...CATEGORIES, 'ingredient'].map((id) => `frame/${id}`),
      ...CATEGORIES.map((id) => `edge/${id}`),
      ...LAYERS.map((id) => `layer/${id}`),
      ...['paper', 'paper-lit', 'sheet'].map((id) => `panel/${id}`),
      ...['purple', 'moss', 'wood'].map((id) => `button/${id}`),
      ...BOG_ICONS.map((id) => `icon/${id}`),
    ].map((name) => [name, at(name)]),
  ),
  'step/forage': at('step/forage'),
  'step/draft': at('step/draft'),
  'step/bewitch': at('step/bewitch'),
  'scene/splash': at('scene/splash'),
  'scene/title': at('scene/title'),
}

export function bogArt(name: string): string | null {
  const exact = BOG_ART[name]
  if (exact) return exact
  const [kind, id] = name.split('/')
  return kind === 'witch' ? (BOG_ART[`witch/${id}/calm`] ?? null) : null
}
