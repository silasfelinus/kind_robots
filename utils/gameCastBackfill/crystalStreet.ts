// /utils/gameCastBackfill/crystalStreet.ts
//
// Terrors on Crystal Street cast, read from utils/crystalStreet/: the sixteen
// avatar looks you can play (each with its six clique versions folded in from
// characters.json), the twenty-two town residents you can recruit
// (companions.json) and the twenty-three villains (villains/).
//
// The game shows a villain's name and portrait only after you have faced
// them, and every villain's backstory and central issue is the answer to its
// mystery. So villains are linked as private rows (hidden from other
// visitors) with only the logline, epithet, taunts and portrait, never the
// backstory, central issue, clues, finale or endings. Delphine Hart's bio
// states the Spring Queen mystery's answer, so her row keeps to her role, her
// perk and her greeting.
import avatarsData from '../crystalStreet/avatars.json'
import charactersData from '../crystalStreet/characters.json'
import companionsData from '../crystalStreet/companions.json'
import type {
  Avatar,
  Character,
  Companion,
  Villain,
} from '../crystalStreet/types'
import { VILLAINS } from '../crystalStreet/villains'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'crystal-street'
const PREFIX = 'crystal-street'
const AVATARS = avatarsData as Avatar[]
const CHARACTERS = charactersData as Character[]
const COMPANIONS = companionsData as Companion[]

const CLIQUES: Record<string, string> = {
  jock: 'The Jock',
  brain: 'The Brain',
  'theatre-kid': 'The Theatre Kid',
  burnout: 'The Burnout',
  prep: 'The Prep',
  weirdo: 'The Weirdo',
}

/** Bios that give away a mystery's answer. */
const SPOILER_BIOS = new Set(['delphine-hart'])

const matchesByName = (name: string): boolean => /\s/.test(name.trim())

function avatars(): CastCharacter[] {
  return AVATARS.map((avatar) => {
    const versions = CHARACTERS.filter((c) => c.avatar === avatar.id)
    return {
      key: avatar.id,
      name: avatar.name,
      role: 'avatar',
      slug: castSlug(PREFIX, avatar.name),
      matchByName: false,
      evidence: 'utils/crystalStreet/avatars.json, characters.json',
      fields: {
        class: `Avatar (${avatar.style})`,
        backstory: `A look you can play on Crystal Street in 1986. ${avatar.blurb} Each clique gives it its own story: ${versions
          .map((v) => `${v.title} (${CLIQUES[v.archetype] ?? v.archetype})`)
          .join(', ')}.`,
        personality: avatar.blurb,
        voice: versions.map((v) => v.catchphrase).join('\n'),
        sampleResponse: versions[0]?.catchphrase,
        quirks: versions.map((v) => `${v.title}: ${v.tagline}`).join('\n'),
        presentation: avatar.art,
        artPrompt: avatar.art,
        imagePath: `/crystal-street/avatars/${avatar.id}.webp`,
      },
    }
  })
}

function residents(): CastCharacter[] {
  return COMPANIONS.map((companion) => {
    const spoiler = SPOILER_BIOS.has(companion.id)
    const lines = spoiler
      ? [companion.emotions.neutral.line]
      : Object.values(companion.emotions).map((emotion) => emotion.line)
    const pronouns = companion.pronouns.replace(/\s*\([^)]*\)/g, '')
    return {
      key: companion.id,
      name: companion.name,
      role: 'resident',
      slug: castSlug(PREFIX, companion.name),
      matchByName: matchesByName(companion.name),
      evidence: 'utils/crystalStreet/companions.json',
      fields: {
        species: companion.id === 'barnaby' ? 'Basset hound' : 'Human',
        class: companion.role,
        title: companion.perk.name,
        backstory: spoiler
          ? `${companion.role} on Crystal Street. ${companion.perk.text}`
          : companion.bio,
        personality: spoiler ? undefined : companion.bio,
        voice: lines.join('\n'),
        sampleResponse: companion.emotions.neutral.line,
        quirks: `${companion.perk.name}: ${companion.perk.text}`,
        presentation:
          companion.id === 'barnaby'
            ? `Age ${companion.age}.`
            : `Pronouns: ${pronouns}. Age ${companion.age}.`,
        artPrompt: companion.poster,
        imagePath: `/crystal-street/companions/${companion.id}-neutral.webp`,
      },
    }
  })
}

function villains(): CastCharacter[] {
  return (VILLAINS as Villain[]).map((villain) => ({
    key: villain.id,
    name: villain.name,
    role: 'villain',
    slug: castSlug(PREFIX, 'villain', villain.id),
    matchByName: false,
    secret: true,
    evidence: `utils/crystalStreet/villains/${villain.id}.json (logline, epithet, taunts, portrait only)`,
    fields: {
      class: 'Villain',
      title: villain.epithet,
      personality: villain.logline,
      voice: villain.taunts.join('\n'),
      sampleResponse: villain.taunts[0],
      quirks: `A new take on ${villain.inspiration.original} from ${villain.inspiration.film} (${villain.inspiration.year}). Sigil: ${villain.sigil}.`,
      presentation: villain.portrait,
      artPrompt: villain.portrait,
      imagePath: `/crystal-street/villains/${villain.id}-portrait.webp`,
    },
  }))
}

export const CRYSTAL_STREET_CAST_WAVE: CastWave = {
  key: 'crystal-street',
  title: 'Terrors on Crystal Street avatars, residents and villains',
  gameKey: GAME_KEY,
  characters: [...avatars(), ...residents(), ...villains()],
}
