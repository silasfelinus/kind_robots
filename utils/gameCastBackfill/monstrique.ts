// /utils/gameCastBackfill/monstrique.ts
//
// Monstrique · The Last Call cast, read from the model sheets in
// utils/monstrique/characterModels.ts, which the file itself keeps free of
// spoilers. Iris and Norb are the leads; the monster stars are the
// celebrities; Odette and Violet are the ghosts whose murder you solve; the
// motel crew are the suspects; everyone else is a Midnight City local.
//
// The culprit and Marta's twist live in the chapter files and are never read
// here. A few sheet details still point toward them, so this wave leaves out
// Marta's species, Gavin's "not the killer" note, every `canonNotes` line but
// Norb's and Laguna's harmless running jokes, and the second sentence of
// Hettie's bio. Roxie is not in the general edition's cast and has no art, so
// she stays out.
import { FRIENDSHIPS } from '../monstressConvention/romance'
import {
  CHARACTER_IDS,
  CHARACTER_MODELS,
  type MonstriqueCharacterId,
} from '../monstrique/characterModels'
import { portraitFor } from '../monstrique/stageArt'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'monstrique'
const PREFIX = 'monstrique'

const LEADS = new Set<MonstriqueCharacterId>(['iris', 'norb'])
const VICTIMS = new Set<MonstriqueCharacterId>(['odette', 'violet'])
const SUSPECTS = new Set<MonstriqueCharacterId>([
  'marta',
  'dolores',
  'gavin',
  'pip',
])
const LEFT_OUT = new Set<MonstriqueCharacterId>(['roxie'])
const NOTES_KEPT: Partial<Record<MonstriqueCharacterId, number>> = {
  norb: 2,
  laguna: 2,
}
const BIO_SENTENCES: Partial<Record<MonstriqueCharacterId, number>> = {
  hettie: 1,
}
const NO_SPECIES = new Set<MonstriqueCharacterId>(['marta'])
const FRIENDSHIP_TARGET: Record<string, MonstriqueCharacterId> = {
  'violet-ghost': 'violet',
  'odette-ghost': 'odette',
  'mummy-actress': 'cleo',
}

const tidyRole = (role: string) =>
  role
    .replace(/\s*\((canonical|approved)[^)]*\)/gi, '')
    .replace(/\s*Not the killer;[^.]*\./, '')
    .trim()

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

const sentence = (text: string): string => {
  const clean = capitalize(text.trim())
  return /[.!?…”"’)]$/.test(clean) ? clean : `${clean}.`
}

function roleFor(id: MonstriqueCharacterId): string {
  if (LEADS.has(id)) return 'lead'
  if (VICTIMS.has(id)) return 'victim'
  if (CHARACTER_MODELS[id].monsterStar) return 'celebrity'
  if (SUSPECTS.has(id)) return 'suspect'
  return 'local'
}

/** A friendship line spoken by this character alone, without its speaker tag. */
function friendshipLine(id: MonstriqueCharacterId): string | undefined {
  const entry = FRIENDSHIPS.find(
    (friendship) =>
      (FRIENDSHIP_TARGET[friendship.target] ?? friendship.target) === id,
  )
  if (!entry) return undefined
  const speaker = /^([^:]+):\s(.*)$/.exec(entry.again)
  if (!speaker || /\b[A-Z][a-z]+:\s/.test(speaker[2]!)) return undefined
  return speaker[2]
}

function bioFor(id: MonstriqueCharacterId): string | undefined {
  const bio = CHARACTER_MODELS[id].bio
  const keep = BIO_SENTENCES[id]
  if (!bio || !keep) return bio
  return bio
    .split(/(?<=[.!?])\s+/)
    .slice(0, keep)
    .join(' ')
}

function character(id: MonstriqueCharacterId): CastCharacter {
  const model = CHARACTER_MODELS[id]
  const role = tidyRole(model.role)
  const bio = bioFor(id)
  const notes = (model.canonNotes ?? []).slice(0, NOTES_KEPT[id] ?? 0)
  const line = friendshipLine(id)
  const portrait = portraitFor(id)
  return {
    key: id,
    name: model.name,
    role: roleFor(id),
    slug: castSlug(PREFIX, id),
    matchByName: false,
    evidence: 'utils/monstrique/characterModels.ts CHARACTER_MODELS',
    fields: {
      species: NO_SPECIES.has(id) ? undefined : capitalize(model.species),
      class: role,
      backstory: bio ? `${sentence(role)} ${bio}` : sentence(role),
      personality: model.acting,
      voice: line,
      sampleResponse: line,
      quirks: notes.length ? notes.join('\n') : undefined,
      presentation: `${sentence(model.apparentAge)} ${sentence(model.silhouette)} Wears ${model.wardrobe}.`,
      artPrompt: `${model.name}, ${model.identity.join(', ')}, wearing ${model.wardrobe}.`,
      imagePath: portrait?.src,
    },
  }
}

export const MONSTRIQUE_CAST_WAVE: CastWave = {
  key: 'monstrique',
  title: 'Monstrique leads, stars, ghosts, suspects and locals',
  gameKey: GAME_KEY,
  characters: CHARACTER_IDS.filter((id) => !LEFT_OUT.has(id)).map(character),
}
