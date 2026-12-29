// Every picture the game can show, by name. A name with no path shows a plain
// stand-in, so finished pictures can arrive one at a time and nothing else has
// to change. Pictures never carry words, costs or numbers.
//
//   card/<card id>            2:3 illustration
//   frame/<category>          transparent card frame
//   back/bog, back/market     card backs
//   ingredient/<kind>         transparent icon, `curse` included
//   witch/<id>/<mood>         portrait; `calm` stands in for missing moods
//   step/<forage|draft|bewitch>
//   scene/<splash|table>
export type BogMood =
  'calm' | 'tempted' | 'smug' | 'cursed' | 'burst' | 'crowned'

export const BOG_ART: Readonly<Record<string, string>> = {}

export function bogArt(name: string): string | null {
  const exact = BOG_ART[name]
  if (exact) return exact
  const [kind, id] = name.split('/')
  return kind === 'witch' ? (BOG_ART[`witch/${id}/calm`] ?? null) : null
}
