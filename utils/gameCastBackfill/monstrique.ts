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
// Hettie's bio.
//
// Roxie is not in the general edition's cast and had no all-ages picture, so
// the first wave left her out. Her own wave gives her a Character card beside
// the rest of the band. It reads her sheet but not its bio, which names a clue.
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
  const line = /^([^:]+):\s(.*)$/.exec(entry.again)?.[2] ?? ''
  if (!line || /\b[A-Z][a-z]+:\s/.test(line)) return undefined
  return line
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

const roxie = character('roxie')

export const MONSTRIQUE_ROXIE_CAST_WAVE: CastWave = {
  key: 'monstrique-roxie',
  title: 'Monstrique, Roxie Lupin',
  gameKey: GAME_KEY,
  characters: [
    {
      ...roxie,
      fields: {
        ...roxie.fields,
        backstory: [
          sentence(CHARACTER_MODELS.roxie.role),
          'Roxie was Monstrique’s wolf from the Beach Hex days in 1964 and sang on its first six albums: surf harmonies, velvet glam, chrome synthesizers, motel rock, goth opera and idol pop. The women beside her kept being swapped out, and she remembers every one of them by name.',
          'In the monster beach pictures she threw her own punches and drove her own motorcycle. These days she gives advice to the younger were-animals of The Pack, though she was never a member. Siobhan MacRae is not her replacement, her daughter or her tribute act, and Roxie will set anybody straight who says so.',
        ].join(' '),
        personality: [
          roxie.fields.personality,
          'Blunt, generous and hard to scare. She treats nerves as a stunt: check the landing, then jump.',
        ].join(' '),
        voice: [
          'VOICE: Low, warm and gravelly, a 1960s action star telling a story at the bar. Short sentences, big laugh, no false modesty.',
          'TIC: Measures things in takes, as in “one take, no net”, and calls people “kid” or “tiger” whatever their age.',
          'LENS: Sizes up every room for what she could swing from, and every person for who they would catch.',
        ].join('\n'),
        sampleResponse:
          'Nervous? Good, kid. Means you looked down. Now look up, count three and jump. I did it in heels in ’64, one take, and the heels lived.',
        quirks:
          'Keeps a comb in her jacket for the bouffant and has stopped a fight to use it.\nKnocks on tables and walls to see whether they would break nicely.\nHowls along to the radio, half a beat early.',
        drive:
          'To play loud, land well and see the women the studio crossed out get their names back on the sleeves.',
      },
    },
  ],
}
