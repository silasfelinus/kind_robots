// /utils/gameCastBackfill/ecotone.ts
//
// Ecotone (Weird Humboldt) cast, read from utils/ecotone/content.ts: the four
// guides who travel with you and the seven backgrounds you can play. The
// locals inside the twelve mystery cases only sign a text or a voicemail, with
// no write-up of their own, so they stay out.
import {
  ARCHETYPES,
  COMPANIONS,
  SKILLS,
  artUrl,
  type Skills,
} from '../ecotone/content'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'ecotone'
const PREFIX = 'ecotone'

const sentence = (text: string): string => {
  const trimmed = text.trim()
  const clean = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
  return /[.!?…”"’)]$/.test(clean) ? clean : `${clean}.`
}

const paragraphs = (...parts: Array<string | null | undefined | false>) =>
  parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .map(sentence)
    .join('\n\n')

const strongestSkills = (skills: Skills): string =>
  SKILLS.filter((skill) => skills[skill.id] >= 2)
    .map((skill) => skill.label)
    .join(', ')

const matchesByName = (name: string): boolean => /\s/.test(name.trim())

function companions(): CastCharacter[] {
  return COMPANIONS.map((companion) => ({
    key: companion.id,
    name: companion.name,
    role: 'companion',
    slug: castSlug(PREFIX, companion.name),
    matchByName: matchesByName(companion.name),
    evidence: 'utils/ecotone/content.ts COMPANIONS',
    fields: {
      class: companion.role,
      title: `Met at ${companion.meetAt}`,
      backstory: companion.bio,
      personality: paragraphs(
        companion.bio.split(/(?<=\.)\s/)[0],
        `The strange thing in their life: ${companion.anomaly}`,
      ),
      quirks: `Motif: ${companion.motif}`,
      voice: companion.line,
      sampleResponse: companion.line,
      imagePath: artUrl(companion.art) ?? undefined,
    },
  }))
}

function archetypes(): CastCharacter[] {
  return ARCHETYPES.map((archetype) => ({
    key: archetype.id,
    name: archetype.name,
    role: 'archetype',
    slug: castSlug(PREFIX, archetype.name),
    matchByName: matchesByName(archetype.name),
    evidence: 'utils/ecotone/content.ts ARCHETYPES',
    fields: {
      class: 'Player background',
      personality: archetype.vantage,
      quirks: archetype.perk,
      drive: `Strongest skills: ${strongestSkills(archetype.skills)}`,
    },
  }))
}

export const ECOTONE_CAST_WAVE: CastWave = {
  key: 'ecotone',
  title: 'Ecotone guides and player backgrounds',
  gameKey: GAME_KEY,
  characters: [...companions(), ...archetypes()],
}
