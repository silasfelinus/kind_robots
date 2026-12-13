// /utils/gameCastBackfill/rainbow.ts
//
// Rainbow Bullet Hell Space Princess cast, read from
// utils/arcade/games/rainbowPilots.ts and rainbowPilotArcs.ts: the four
// C.A.T.S. princess pilots, the cat co-pilot who flies with each one, and
// Lilt-7, the voice on comms through every Act. The Act bosses and guardians
// are craft and creatures with no write-up of their own, so they stay out.
import { RAINBOW_PILOT_ARCS } from '../arcade/games/rainbowPilotArcs'
import {
  RAINBOW_KITTY_POWER,
  RAINBOW_PILOTS,
  RAINBOW_SQUADRON,
} from '../arcade/games/rainbowPilots'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'rainbow-bullet-hell-space-princess'
const PREFIX = 'space-princess'
const EVIDENCE = 'utils/arcade/games/rainbowPilots.ts RAINBOW_PILOTS'

const first = (name: string) => name.split(' ')[0] ?? name

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

function pilots(): CastCharacter[] {
  return RAINBOW_PILOTS.map((pilot) => {
    const arc = RAINBOW_PILOT_ARCS[pilot.key]
    return {
      key: pilot.key,
      name: pilot.name,
      role: 'princess',
      slug: castSlug(PREFIX, pilot.name),
      matchByName: true,
      evidence: `${EVIDENCE}, rainbowPilotArcs.ts`,
      fields: {
        class: `${RAINBOW_SQUADRON.name} princess pilot`,
        title: `Pilot of the ${pilot.ship}`,
        backstory: `${pilot.hook} ${first(pilot.name)} flies the ${pilot.ship}, a ${pilot.shipShape}, for the Motherland in the ${RAINBOW_SQUADRON.name} (${RAINBOW_SQUADRON.stands}), with ${pilot.copilot.name} the cat as co-pilot.`,
        personality: pilot.hook,
        voice: arc.slice(0, 3).join('\n'),
        sampleResponse: arc[0],
        quirks: `Weapons: ${pilot.primary}. ${RAINBOW_KITTY_POWER}: ${pilot.superName}, which ${pilot.superDetail}. Sign: ${pilot.glyphName.toLowerCase()} in ${pilot.colorName.toLowerCase()}.`,
        drive: arc[arc.length - 1],
        presentation: `Pronouns: ${pilot.pronouns}. ${pilot.portraitAlt}`,
        artPrompt: `${pilot.portraitAlt} Signature color ${pilot.colorName.toLowerCase()}.`,
        imagePath: pilot.portrait,
      },
    }
  })
}

function copilots(): CastCharacter[] {
  return RAINBOW_PILOTS.map((pilot) => ({
    key: `copilot-${pilot.key}`,
    name: pilot.copilot.name,
    role: 'companion',
    slug: castSlug(PREFIX, 'cat', pilot.copilot.name),
    matchByName: false,
    evidence: `${EVIDENCE} copilot`,
    fields: {
      species: 'Cat',
      class: `${RAINBOW_SQUADRON.name} cat co-pilot`,
      title: `${pilot.name}'s co-pilot`,
      backstory: `${capitalize(pilot.copilot.cat)}, flying with ${pilot.name} in the ${pilot.ship}. ${pilot.copilot.name} leaps in for ${first(pilot.name)}'s ${RAINBOW_KITTY_POWER}, ${pilot.superName}.`,
      presentation: capitalize(pilot.copilot.cat),
      artPrompt: `${capitalize(pilot.copilot.cat)}, a starfighter co-pilot cat in a ${pilot.colorName.toLowerCase()} cockpit.`,
    },
  }))
}

const LILT: CastCharacter = {
  key: 'lilt-7',
  name: 'Lilt-7',
  role: 'companion',
  slug: castSlug(PREFIX, 'lilt-7'),
  matchByName: false,
  evidence:
    'utils/arcade/games/rainbowActBeats.ts, rainbowAllegiance.ts, rainbowEclipsePalace.ts',
  fields: {
    class: 'Squadron comms',
    title: 'Voice on comms',
    backstory:
      'The voice on the squadron channel through all eight Acts. Lilt-7 calls each section as the princesses fly it, and at the Act V memorial is the one who opens the depot logs.',
    personality:
      'Steady and plain-spoken. Lilt-7 lays out the evidence and then leaves the choice to the pilots.',
    voice:
      'The depot logs are open. The collars, the vault hardware, the colony ships behind the convoy: all Motherland make.\nI know which way I would fly. It is your wing, not mine: high turns on the empire, low stays the course.',
    sampleResponse:
      'Eclipse Palace. Every captive in that armada is still alive inside its collar.',
    imagePath: '/rainbow-princess-art/comms/lilt.webp',
  },
}

export const RAINBOW_CAST_WAVE: CastWave = {
  key: 'space-princess',
  title: 'Rainbow Bullet Hell Space Princess pilots and crew',
  gameKey: GAME_KEY,
  characters: [...pilots(), ...copilots(), LILT],
}
