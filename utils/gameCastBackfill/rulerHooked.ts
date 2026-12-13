// /utils/gameCastBackfill/rulerHooked.ts
//
// The Ruler Is Hooked cast, read from RULER_HOOKED_CONTENT.characters
// (utils/rulerHooked/content.ts) with each character's look and portrait
// prompt from utils/rulerHooked/artPrompts.ts. The data has no court or
// petitioner flag, so the split follows each character's role: the steward,
// the tax collector, the guard captain and the ruler's child are the court,
// and everyone who comes to the throne with a request is a petitioner. The
// catch are fish species, not characters, so they stay out. Portraits are
// served from the media origin, not public/, so no imagePath is set.
import { RULER_HOOKED_CONTENT } from '../rulerHooked/content'
import { CAST_LOOK, CHARACTER_PROMPTS } from '../rulerHooked/artPrompts'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'ruler-hooked'
const PREFIX = 'ruler-hooked'

const COURT = new Set([
  'steward-quill',
  'taxman-gristle',
  'captain-cordelia',
  'heir-robin',
])

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

function characters(): CastCharacter[] {
  return RULER_HOOKED_CONTENT.characters.map((character) => {
    const fullName = character.honorific
      ? `${character.name} ${character.honorific}`
      : character.name
    const role = character.role ? capitalize(character.role) : undefined
    return {
      key: character.slug,
      name: character.name,
      role: COURT.has(character.slug) ? 'court' : 'petitioner',
      slug: castSlug(PREFIX, character.slug),
      matchByName: false,
      evidence: 'utils/rulerHooked/content.ts RULER_HOOKED_CONTENT.characters',
      fields: {
        class: role,
        title: character.honorific,
        backstory: [
          `${fullName}${character.role ? `, ${character.role}` : ''}, at the lakeside court of The Ruler Is Hooked.`,
          character.drive && `Wants ${character.drive}.`,
        ]
          .filter(Boolean)
          .join(' '),
        personality: character.alignment
          ? capitalize(character.alignment.replace(/-/g, ', '))
          : undefined,
        quirks: character.quirks ? capitalize(character.quirks) : undefined,
        drive: character.drive ? capitalize(character.drive) : undefined,
        presentation: CAST_LOOK[character.slug],
        artPrompt: CHARACTER_PROMPTS[character.slug],
      },
    }
  })
}

export const RULER_HOOKED_CAST_WAVE: CastWave = {
  key: 'ruler-hooked',
  title: 'The Ruler Is Hooked court and petitioners',
  gameKey: GAME_KEY,
  characters: characters(),
}
