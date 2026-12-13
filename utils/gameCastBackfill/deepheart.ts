// /utils/gameCastBackfill/deepheart.ts
//
// Deepheart cast: the fifty delvers you can recruit (utils/deepheart/roster.ts),
// the twelve fairy rulers of the Court (court.ts), and the seven named figures
// and bosses of the deep, whose only structured write-up is the game's
// playbook cast (utils/playbookKit/games/deepheart.ts). The generic enemy
// types in dungeon.ts have a name and a phrase each, so they stay out.
//
// Spoilers stay out: a delver's secret (the second camp talk) and heart (the
// romance payoff), each ruler's immortal truth, court links and epilogues, and
// the dungeon's reveal text. Only art keys in DEEPHEART_ART_IDS are used, the
// public set the art route serves.
import { DEEPHEART } from '../playbookKit/games/deepheart'
import { portraitArt } from '../deepheart/art'
import { COURT_DEITIES } from '../deepheart/court'
import { deepheartArtSrc } from '../deepheart/renderedArt'
import { CHARACTERS, PRONOUNS, ROLES, VALUE_LABEL } from '../deepheart/roster'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'deepheart'
const PREFIX = 'deepheart'

const matchesByName = (name: string): boolean => /\s/.test(name.trim())

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

function delvers(): CastCharacter[] {
  return CHARACTERS.map((character) => {
    const role = ROLES[character.role]
    const pronouns = PRONOUNS[character.gender]
    return {
      key: character.id,
      name: character.name,
      role: 'delver',
      slug: castSlug(PREFIX, character.name),
      matchByName: matchesByName(character.name),
      evidence: 'utils/deepheart/roster.ts CHARACTERS',
      fields: {
        class: role.label,
        backstory: `${character.blurb} ${character.arc}`,
        personality: `${character.blurb} Likes ${lower(VALUE_LABEL[character.likes[0]])} and ${lower(VALUE_LABEL[character.likes[1]])}; dislikes ${lower(VALUE_LABEL[character.dislikes])}.`,
        quirks: `${role.skill.name}: ${role.skill.text}`,
        drive: character.arc,
        presentation: `Pronouns: ${pronouns.they}/${pronouns.them}. ${character.look}`,
        artPrompt: portraitArt(character).prompt,
        imagePath: deepheartArtSrc(`cast:${character.id}`),
      },
    }
  })
}

function deities(): CastCharacter[] {
  return COURT_DEITIES.map((deity) => ({
    key: deity.id,
    name: deity.name,
    role: 'deity',
    slug: castSlug(PREFIX, deity.name),
    matchByName: matchesByName(deity.name),
    evidence: 'utils/deepheart/court.ts COURT_DEITIES',
    fields: {
      species: 'Fairy ruler',
      class: deity.epithet,
      title: deity.epithet,
      backstory: `Seated at ${deity.seat}. ${deity.power} ${deity.impact}`,
      personality: deity.voice,
      voice: deity.voice,
      drive: deity.obsession,
      quirks: `Mythic echo: ${deity.mythicEcho}.`,
      presentation: `Pronouns: ${deity.pronouns}. ${deity.look}`,
      artPrompt: `${deity.look} The visibly human-faced fairy ruler poses alone in an ancient underground palace.`,
      imagePath: deepheartArtSrc(`court:${deity.id}`),
    },
  }))
}

function figures(): CastCharacter[] {
  return DEEPHEART.cast
    .filter(
      (member) => member.role !== 'follower' && !member.id.startsWith('fairy-'),
    )
    .map((member) => ({
      key: member.id,
      name: member.name,
      role: member.role === 'villain' ? 'boss' : 'figure',
      slug: castSlug(PREFIX, member.name),
      matchByName: matchesByName(member.name),
      evidence: 'utils/playbookKit/games/deepheart.ts DEEPHEART.cast',
      fields: {
        class:
          member.role === 'villain' ? 'Boss of the deep' : 'Figure of the deep',
        backstory: member.tagline,
        artPrompt: member.portrait.prompt,
        imagePath: deepheartArtSrc(`cast:${member.id}`),
      },
    }))
}

export const DEEPHEART_CAST_WAVE: CastWave = {
  key: 'deepheart',
  title: 'Deepheart delvers, Court rulers and figures of the deep',
  gameKey: GAME_KEY,
  characters: [...delvers(), ...deities(), ...figures()],
}
