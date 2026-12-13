// /utils/gameCastBackfill/slimeCity.ts
//
// Slime City cast, read from the character dossiers (utils/slimeCity/dossiers,
// written 2026-12-12 to give every card and story character a real
// personality). The six crew leaders who appear only in story are crew bosses;
// other story characters get their own role. Zuzu's mercenary card is already
// linked to his canon row by the Zuzu wave, so it is left out.
//
// No picture is set: the cards are being repainted from these same dossiers,
// and a Character takes its picture once the new art is wired in. The look and
// the first-level scene go in as the art prompt for that.
import { SLIME_CITY_DOSSIERS } from '../slimeCity/dossiers'
import type { SlimeCityDossier } from '../slimeCity/dossiers'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'slime-city'
const PREFIX = 'slime-city'

/** Linked by the Zuzu wave (canon row #110) already. */
const ALREADY_LINKED = new Set(['m1-merc-zuzu-koala-assassin'])

/** The leader of each crew, who appears only in the story. */
const CREW_BOSSES = new Set([
  'story:forewoman-rivet',
  'story:the-drain-oracle',
  'story:mx-thimble-vex',
  'story:calico-nine',
  'story:saint-kaboom',
  'story:auditor-prime-gilt',
])

const CREW_NAMES: Readonly<Record<SlimeCityDossier['team'], string>> = {
  catgirls: 'Gene Riot Catgirls',
  bloodfairies: 'Queen Pin and the Bloodfairies',
  ironjaw: 'Ironjaw Chrome Lizards',
  riot: 'ANARKISS',
  undertow: 'Undertow Intelligence',
  exchange: 'Meat Exchange',
  mercenary: 'Mercenary',
}

function roleFor(dossier: SlimeCityDossier): string {
  if (CREW_BOSSES.has(dossier.id)) return 'crew-boss'
  if (dossier.id.startsWith('story:')) return 'story'
  if (dossier.team === 'mercenary') return 'mercenary'
  return 'card'
}

const matchesByName = (name: string): boolean => /\s/.test(name.trim())

function castFromDossier(dossier: SlimeCityDossier): CastCharacter {
  const id = dossier.id.replace(/^story:/, '')
  return {
    key: dossier.id,
    name: dossier.name,
    role: roleFor(dossier),
    slug: castSlug(PREFIX, id),
    matchByName: matchesByName(dossier.name),
    evidence: dossier.id.startsWith('story:')
      ? 'utils/slimeCity/dossiers/story.ts'
      : `utils/slimeCity/dossiers (${dossier.team})`,
    fields: {
      class: dossier.role,
      title: CREW_NAMES[dossier.team],
      backstory: dossier.backstory,
      personality: dossier.personality,
      voice: dossier.voice,
      sampleResponse: dossier.voice,
      quirks: dossier.quirks.join('\n'),
      drive: dossier.wants,
      presentation: dossier.look,
      artPrompt: `${dossier.look} ${dossier.scenes[0]}`,
    },
  }
}

export const SLIME_CITY_CAST_WAVE: CastWave = {
  key: 'slime-city',
  title: 'Slime City crew cards, mercenaries and story characters',
  gameKey: GAME_KEY,
  characters: SLIME_CITY_DOSSIERS.filter(
    (dossier) => !ALREADY_LINKED.has(dossier.id),
  ).map(castFromDossier),
}
