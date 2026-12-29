// utils/serendipityLibraryTopic.ts
//
// What an ordinary question wants found in a library (serendipity/t-074):
// "do we have the book Dune" means "dune". Decided in code, like the choice
// of the tool itself, so a small model never has to guess at a title.

/** One line, with nothing that could break out of it. */
export const tidy = (value: string) =>
  value.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()

const EDGE =
  'a|about|added|as|own|pull|listen|feed|stuff|saved|all|am|an|and|any|anyone|anybody|anything|app|approval|approve|approved|are|ask|at|available|been|by|called|can|check|could|did|do|does|downloaded|episode|episodes|ever|everyone|family|find|for|from|get|gimme|give|got|had|has|have|here|how|i|if|im|in|into|is|it|kids|know|last|lately|latest|let|library|like|list|listened|listening|look|looking|made|make|many|me|middle|more|much|my|named|need|new|newest|night|now|of|on|or|our|out|people|please|read|reading|recent|recently|right|same|search|see|server|show|since|some|somewhere|somebody|someone|still|tell|that|the|their|them|there|these|they|thing|things|this|titled|to|today|tonight|u|up|using|waiting|want|was|watch|watched|watching|we|week|were|what|whats|when|where|whether|which|who|whos|with|yesterday|yet|you|your'

const NOUNS: Record<string, string> = {
  media_requests:
    'movie|movies|film|films|series|season|seasons|tv|plex|request|requests|requested|overseerr|asked',
  plex_history:
    'movie|movies|film|films|series|season|seasons|tv|plex|history|tautulli|play|played|playing',
  audiobooks:
    'audio|version|listening|book|books|audiobook|audiobooks|audiobookshelf|bookshelf|shelf|started',
  ebooks: 'book|books|ebook|ebooks|epub|calibre|e-book|e-books|kindle',
  recipes:
    'recipe|recipes|tandoor|dish|dishes|cook|cooking|cookbook|dinner|lunch|breakfast|supper|meal|meals',
  photos:
    'photo|photos|photograph|photographs|photoprism|pic|pics|picture|pictures|snapshot|snapshots|taken|took|video|videos',
  podcasts: 'podcast|podcasts|podgrab|unplayed',
  jellyfin_library: 'movie|movies|film|films|jellyfin|title|titles|sabrina',
}

const MAX_WORDS = 7

export const isLibrary = (name: string) => Object.hasOwn(NOUNS, name)

/** The title, dish or place a question names, or null for an overview. */
export function libraryTopic(name: string, question: string): string | null {
  const nouns = NOUNS[name]
  if (!nouns) return null
  const edge = new RegExp(`^(?:${EDGE}|${nouns})$`)
  // When a photo was taken is part of what is looked for.
  const kept = name === 'photos' ? /^(?:last|this|today|yesterday|week)$/ : null
  const loose = (word: string) => edge.test(word) && !kept?.test(word)
  const core = (text: string) => {
    const words = text.split(/\s+/).filter(Boolean)
    while (words.length && loose(words[0]!)) words.shift()
    while (words.length && loose(words.at(-1)!)) words.pop()
    return words.slice(0, MAX_WORDS).join(' ').slice(0, 80)
  }
  const noun = new RegExp(`\\b(?:${nouns})\\b`)
  const parts = tidy(question)
    .toLowerCase()
    .replace(/[’‘']/g, '')
    .split(/[.?!;,\n]/)
    .map((part) => part.replace(/[^\p{L}\p{N}\s:&-]+/gu, ' ').trim())
    .filter(Boolean)
  const said = (parts.find((part) => noun.test(part)) ?? parts[0] ?? '').split(
    / (?:while|because|i can|before i|at \d)/,
  )[0]!
  // "Photos from the beach" names it after the noun, "a soup recipe" before.
  const [before = '', ...rest] = said.split(noun)
  const named = core(rest.at(-1) ?? '') || core(before) || core(said)
  // "Dune by Frank Herbert": the title finds it, both together may not.
  const [title = '', ...author] = ` ${named} `.split(/ by /)
  return core(title) || core(author.join(' ')) || null
}
