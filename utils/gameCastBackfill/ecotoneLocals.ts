// /utils/gameCastBackfill/ecotoneLocals.ts
//
// Ecotone's mystery locals: the people you meet inside the twelve mystery
// cases before each case's reveal, from the hand-transcribed table in
// ecotoneLocalsData.ts. A separate wave from the guides and backgrounds
// (ecotone.ts) because that wave's migration has already shipped.
import { MYSTERIES } from '../ecotone/mysteries/catalog'
import { ECOTONE_LOCALS } from './ecotoneLocalsData'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'ecotone'
const PREFIX = 'ecotone-local'

const SPECIES: Record<string, string> = {
  'kneeland-ram-sergeant-butters': 'Ram',
}

/** Looks that let a player guess more than the case has shown yet. */
const LOOK_LEFT_OUT = new Set(['midnight-mane-ronnie-delacroix'])

const matchesByName = (name: string): boolean => /\s/.test(name.trim())

function locals(): CastCharacter[] {
  return ECOTONE_LOCALS.map((local) => {
    const mystery = MYSTERIES.find((entry) => entry.id === local.caseId)
    return {
      key: local.key,
      name: local.name,
      role: 'npc',
      slug: castSlug(PREFIX, local.key),
      matchByName: matchesByName(local.name) && !local.name.includes('"'),
      evidence: local.evidence,
      fields: {
        species: SPECIES[local.key],
        class: local.role,
        title: mystery ? `Met in ${mystery.title}` : undefined,
        backstory: local.about,
        voice: local.line || undefined,
        sampleResponse: local.line || undefined,
        presentation: LOOK_LEFT_OUT.has(local.key)
          ? undefined
          : local.look || undefined,
      },
    }
  })
}

export const ECOTONE_LOCALS_CAST_WAVE: CastWave = {
  key: 'ecotone-locals',
  title: 'Ecotone mystery locals',
  gameKey: GAME_KEY,
  characters: locals(),
}
