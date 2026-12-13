// /utils/gameCastBackfill/savePlumber.ts
//
// Save the Plumber cast, read from utils/arcade/games/savePlumberRoster.ts
// (the eight heroines a run can pick) and savePlumberWorlds.ts (Teo, the
// plumber you rescue, and the boss of each of the eight worlds; Lady Spigot is
// both the curator in PLUMBER_CAST and the last world's boss, so she is one
// row). The game's art is served from the media origin, not public/, so no
// imagePath is set.
import { PLUMBER_ROSTER } from '../arcade/games/savePlumberRoster'
import { PLUMBER_CAST, PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'save-the-plumber'
const PREFIX = 'save-the-plumber'

const unquote = (line: string) => line.replace(/^["“]|["”]$/g, '')

function heroines(): CastCharacter[] {
  return PLUMBER_ROSTER.map((heroine) => ({
    key: heroine.key,
    name: heroine.name,
    role: 'heroine',
    slug: castSlug(PREFIX, heroine.name),
    matchByName: false,
    evidence: 'utils/arcade/games/savePlumberRoster.ts PLUMBER_ROSTER',
    fields: {
      class: 'Heroine',
      title: heroine.special.name,
      backstory: `One of the eight heroines who can set out to save Teo the plumber and bring the rivers home. ${heroine.epilogue}`,
      quirks: `${heroine.special.name}: ${heroine.special.does}.`,
      drive:
        'Free Teo from Stardrain Citadel and send every river back downhill.',
      presentation: `${heroine.build}. ${heroine.signature}.`,
      artPrompt: `A cheerful platformer heroine, ${heroine.build.toLowerCase()}, ${heroine.signature.charAt(0).toLowerCase()}${heroine.signature.slice(1)}, in plumber's overalls, mid-${heroine.special.name.toLowerCase()}.`,
    },
  }))
}

function teo(): CastCharacter {
  const member = PLUMBER_CAST.find((cast) => cast.key === 'teo')!
  return {
    key: member.key,
    name: member.name,
    role: 'rescue',
    slug: castSlug(PREFIX, member.name),
    matchByName: false,
    evidence: 'utils/arcade/games/savePlumberWorlds.ts PLUMBER_CAST',
    fields: {
      class: member.role,
      title: member.role,
      backstory: member.bio,
      voice: unquote(member.line),
      sampleResponse: unquote(member.line),
    },
  }
}

function bosses(): CastCharacter[] {
  const spigot = PLUMBER_CAST.find((cast) => cast.key === 'spigot')!
  return PLUMBER_WORLDS.map((world) => {
    const { boss } = world
    const isSpigot = boss.name === spigot.name
    const taunts = [boss.taunts.enter, ...boss.taunts.hit, boss.taunts.defeat]
    return {
      key: isSpigot ? spigot.key : `boss-${world.slug}`,
      name: boss.name,
      role: 'boss',
      slug: castSlug(PREFIX, boss.name),
      matchByName: false,
      evidence: `utils/arcade/games/savePlumberWorlds.ts PLUMBER_WORLDS[${world.id}].boss${isSpigot ? ', PLUMBER_CAST' : ''}`,
      fields: {
        class: isSpigot ? spigot.role : `Boss of ${world.name}`,
        title: `Boss of world ${world.id}, ${world.name}`,
        backstory: isSpigot
          ? spigot.bio
          : `The boss waiting at the end of ${world.name}. ${world.tagline} The world is built around ${world.mechanic.charAt(0).toLowerCase()}${world.mechanic.slice(1)}.`,
        voice: taunts.join('\n'),
        sampleResponse: isSpigot ? unquote(spigot.line) : boss.taunts.enter,
        quirks: `Tell: ${boss.tell}`,
      },
    }
  })
}

export const SAVE_PLUMBER_CAST_WAVE: CastWave = {
  key: 'save-the-plumber',
  title: 'Save the Plumber heroines, Teo and the world bosses',
  gameKey: GAME_KEY,
  characters: [...heroines(), teo(), ...bosses()],
}
