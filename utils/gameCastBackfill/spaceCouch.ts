// /utils/gameCastBackfill/spaceCouch.ts
//
// Space Couch (game-of-captains) cast, read straight from the game's code:
// six captains, twelve crew, one hundred redshirts, eight nemeses and the
// alien species of the field guide. The game keeps reading its own files;
// these rows give each character a resource page and an Appears-in link.
import { ALIEN_SPECIES } from '../gameOfCaptains/alienSpecies'
import { warpArt } from '../gameOfCaptains/artManifest'
import { WARP_ART_PROMPTS } from '../gameOfCaptains/artPrompts'
import { portraitArt } from '../gameOfCaptains/artSlots'
import {
  CAPTAIN_DOSSIERS,
  CREW_DOSSIERS,
} from '../gameOfCaptains/characterDossiers'
import { CREW_PROFILES } from '../gameOfCaptains/crewAssignments'
import { REDSHIRTS } from '../gameOfCaptains/redshirts'
import { ANTAGONISTS, CAPTAINS } from '../gameOfCaptains/rules'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'game-of-captains'
const PREFIX = 'space-couch'

const sentence = (text: string): string => {
  const clean = text.trim()
  return /[.!?…"”’)]$/.test(clean) ? clean : `${clean}.`
}

const paragraphs = (...parts: Array<string | undefined | false>): string =>
  parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .map(sentence)
    .join('\n\n')

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1)

function captains(): CastCharacter[] {
  return CAPTAINS.map((captain) => {
    const dossier = CAPTAIN_DOSSIERS[captain.id]
    return {
      key: captain.id,
      name: captain.name,
      role: 'captain',
      slug: castSlug(PREFIX, captain.name),
      matchByName: true,
      evidence: 'utils/gameOfCaptains/rules.ts CAPTAINS, characterDossiers.ts',
      fields: {
        class: 'Captain',
        title: captain.epithet,
        honorific: 'Captain',
        backstory: paragraphs(
          dossier.history,
          `Liability: ${dossier.liability}`,
          `Opening: ${dossier.opening}`,
        ),
        personality: paragraphs(
          dossier.hook,
          `Doctrine: ${captain.doctrine}`,
          `Command cost: ${captain.cost}`,
        ),
        voice: dossier.voice,
        sampleResponse: dossier.voice,
        quirks: dossier.oddity,
        drive: dossier.storyPromise,
        artPrompt: WARP_ART_PROMPTS[`portraits/v2/captain-${captain.id}`],
        imagePath: portraitArt(`captain-${captain.id}`) ?? undefined,
      },
    }
  })
}

function crew(): CastCharacter[] {
  return CREW_PROFILES.map((member) => {
    const dossier = CREW_DOSSIERS[member.id]
    return {
      key: member.id,
      name: member.name,
      role: 'crew',
      slug: castSlug(PREFIX, member.name),
      matchByName: true,
      evidence:
        'utils/gameOfCaptains/crewAssignments.ts CREW_PROFILES, characterDossiers.ts',
      fields: {
        class: member.role,
        title: member.culture,
        backstory: paragraphs(
          dossier?.history ?? member.story,
          dossier && `Crisis: ${dossier.crisis}`,
        ),
        personality: paragraphs(
          dossier?.hook ?? member.story,
          `Talent: ${member.talent}`,
        ),
        presentation: `Pronouns: ${member.pronouns}`,
        voice: member.quote,
        sampleResponse: member.quote,
        quirks: dossier?.oddity,
        drive: member.goal,
        artPrompt: WARP_ART_PROMPTS[`portraits/v2/crew-${member.id}`],
        imagePath: portraitArt(member.portraitKey) ?? undefined,
      },
    }
  })
}

function redshirts(): CastCharacter[] {
  return REDSHIRTS.map((redshirt) => ({
    key: redshirt.id,
    name: redshirt.name,
    role: 'redshirt',
    slug: castSlug(PREFIX, redshirt.name),
    matchByName: true,
    evidence: 'utils/gameOfCaptains/redshirts.ts REDSHIRTS',
    fields: {
      species: capitalize(redshirt.anatomy),
      class: 'Redshirt',
      title: 'Space Couch expedition redshirt',
      backstory: sentence(redshirt.history),
      personality: `Talent: ${redshirt.talent}.`,
      quirks: `Secret power: ${sentence(redshirt.secretPower)}`,
      artPrompt: redshirt.portraitPrompt,
      imagePath: warpArt(`redshirts/portraits/${redshirt.id}`) ?? undefined,
    },
  }))
}

function nemeses(): CastCharacter[] {
  return ANTAGONISTS.map((nemesis) => ({
    key: nemesis.id,
    name: nemesis.name,
    role: 'nemesis',
    slug: castSlug(PREFIX, nemesis.name),
    matchByName: true,
    evidence: 'utils/gameOfCaptains/rules.ts ANTAGONISTS',
    fields: {
      class: 'Nemesis',
      title: capitalize(nemesis.title),
      backstory: paragraphs(capitalize(nemesis.title), nemesis.motive),
      personality: nemesis.interference,
      drive: nemesis.motive,
      quirks: `Calling card: ${nemesis.clue}`,
      artPrompt: WARP_ART_PROMPTS[`antagonists/${nemesis.id}`],
      imagePath: warpArt(`antagonists/${nemesis.id}`) ?? undefined,
    },
  }))
}

function aliens(): CastCharacter[] {
  return ALIEN_SPECIES.map((alien) => ({
    key: alien.id,
    name: alien.name,
    role: 'alien',
    slug: castSlug(PREFIX, 'alien', alien.id),
    matchByName: true,
    evidence: 'utils/gameOfCaptains/alienSpecies.ts ALIEN_SPECIES',
    fields: {
      species: capitalize(alien.appearance),
      class: `${capitalize(alien.rarity)} ${alien.category} alien`,
      title: 'Alien species of the Couchscope field guide',
      backstory: paragraphs(
        `Field note: ${alien.fieldNote}`,
        `Found in the ${alien.habitat}`,
      ),
      personality: `${capitalize(alien.social)}.`,
      presentation: `${capitalize(alien.palette)} palette`,
      artPrompt: `Original illustrated alien species for the Space Couch field guide: ${alien.appearance}, in a ${alien.palette} palette, native to the ${alien.habitat}. ${sentence(alien.fieldNote)} Satirical retro space opera, flamboyant science-fantasy field-guide portrait, no words.`,
    },
  }))
}

export const SPACE_COUCH_CAST_WAVE: CastWave = {
  key: 'space-couch',
  title: 'Space Couch captains, crew, redshirts, nemeses and aliens',
  gameKey: GAME_KEY,
  characters: [
    ...captains(),
    ...crew(),
    ...redshirts(),
    ...nemeses(),
    ...aliens(),
  ],
}
