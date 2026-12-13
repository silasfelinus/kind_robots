// /utils/gameCastBackfill/cometCity.ts
//
// Comet City cast, read from the one shared source that Prom of Doom (Comet
// City Academy) and Superfamous both build from: the 48 signature identities,
// each villain's henchman captain, the October cast and the visiting Space
// Couch navigator. Zuzu is one of the 48 identities, and the Zuzu wave already
// links his canon row to both games, so he is left out here.
//
// Each identity is a student in Prom of Doom and a hero card in Superfamous;
// the henchman captains fight in the Every Villain Tactics battles inside Prom
// of Doom. The October cast's secrets are story twists, so they stay out.
import { promArt } from '../cometAcademy/artManifest'
import { promArtPrompt } from '../cometAcademy/artPrompts'
import { CAST_LOOKS, castLook } from '../cometAcademy/castLooks'
import {
  GUEST_IDENTITIES,
  TESS_CREW_SOURCE,
} from '../cometAcademy/guestIdentities'
import { IDENTITY_ARCS } from '../cometAcademy/identityArcs'
import { IDENTITY_VISUAL_SIGNATURES } from '../cometAcademy/identityVisualSignatures'
import { OCTOBER_CAST } from '../cometAcademy/octoberCast'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
  signatureById,
} from '../cometAcademy/specialPowers'
import { VILLAIN_HENCHMEN } from '../cometAcademy/villainHenchmen'
import { SF_BIOGRAPHIES } from '../superfamous/biographies'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'comet-city-academy'
const PREFIX = 'comet-city'

/** Linked by the Zuzu wave (canon row #110) in both games already. */
const ALREADY_LINKED = new Set(['alien-discipline'])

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

const visualSignature = (signature: string) =>
  (
    IDENTITY_VISUAL_SIGNATURES as Record<
      string,
      (typeof IDENTITY_VISUAL_SIGNATURES)[keyof typeof IDENTITY_VISUAL_SIGNATURES]
    >
  )[signature]

function identityArtPrompt(signature: string): string | undefined {
  const authored =
    promArtPrompt(`identities/${signature}/student`) ??
    promArtPrompt(`identities/${signature}/hero`)
  if (authored) return authored
  const look = castLook(signature)
  const visual = visualSignature(signature)
  if (!look) return undefined
  return paragraphs(
    `Portrait of ${look}`,
    visual?.portraitDirection,
    visual?.silhouette,
  ).replace(/\n\n/g, ' ')
}

function identities(): CastCharacter[] {
  return IDENTITY_ARCS.filter(
    (identity) => !ALREADY_LINKED.has(identity.signature),
  ).map((identity) => {
    const power = signatureById(identity.signature)
    const origin = POWER_ORIGINS.find((entry) => entry.id === power?.origin)
    const affinity = POWER_AFFINITIES.find(
      (entry) => entry.id === power?.affinity,
    )
    const biography = SF_BIOGRAPHIES[identity.signature]
    const visual = visualSignature(identity.signature)
    const look = CAST_LOOKS[identity.signature]
    return {
      key: identity.signature,
      name: identity.realName,
      role: 'student',
      slug: castSlug(PREFIX, identity.realName),
      matchByName: true,
      alsoIn: [{ gameKey: 'superfamous', role: 'hero' }],
      evidence:
        'utils/cometAcademy/identityArcs.json, superfamous/biographies.json',
      fields: {
        class: [origin?.name, affinity?.name].filter(Boolean).join(', '),
        title: identity.hero.alias,
        backstory: paragraphs(
          biography?.base ?? identity.backstory,
          biography && `Origin: ${identity.backstory}`,
        ),
        personality: paragraphs(
          identity.student.conflict,
          `As a hero: ${identity.hero.method}`,
          `As a villain: ${identity.villain.method}`,
        ),
        quirks: paragraphs(
          power && `${power.name}: ${power.action}`,
          power && `Cost: ${power.cost}`,
          visual?.movement,
        ),
        drive: identity.quests.protagonist,
        presentation: paragraphs(
          `Pronouns: ${identity.pronouns}`,
          look?.look,
          visual?.signatureProp,
        ),
        artPrompt: identityArtPrompt(identity.signature),
        imagePath:
          promArt(`identities/${identity.signature}/hero`) ??
          promArt(`identities/${identity.signature}/student`) ??
          undefined,
      },
    }
  })
}

function henchmanCaptains(): CastCharacter[] {
  return VILLAIN_HENCHMEN.map((henchman) => {
    const villain = IDENTITY_ARCS.find(
      (identity) => identity.signature === henchman.signature,
    )
    return {
      key: `henchman-${henchman.signature}`,
      name: henchman.captain,
      role: 'henchman',
      slug: castSlug(PREFIX, 'henchman', henchman.captain),
      matchByName: true,
      evidence: 'utils/cometAcademy/villainHenchmen.json',
      fields: {
        species: henchman.name,
        class: 'Henchman captain',
        title: villain
          ? `Captain of the ${henchman.name}, for ${villain.villain.alias}`
          : `Captain of the ${henchman.name}`,
        backstory: henchman.story,
        personality: paragraphs(
          henchman.loyalty && `When routed: “${henchman.loyalty}”`,
          henchman.defection &&
            `Their crew, standing down: “${henchman.defection}”`,
        ),
        quirks: paragraphs(henchman.move, `Counter: ${henchman.counter}`),
        voice: henchman.loyalty,
        sampleResponse: [henchman.loyalty, henchman.defection]
          .filter(Boolean)
          .join('\n'),
        presentation: henchman.look,
      },
    }
  })
}

function octoberCast(): CastCharacter[] {
  return OCTOBER_CAST.map((member) => ({
    key: member.key,
    name: member.name,
    role: member.kind === 'npc' ? 'npc' : 'henchman',
    slug: castSlug(PREFIX, member.name),
    matchByName: true,
    evidence: 'utils/cometAcademy/octoberCast.ts OCTOBER_CAST',
    fields: {
      species: member.species?.title,
      class: member.kind === 'npc' ? 'Supporting cast' : 'Henchman leader',
      title: member.role,
      backstory: paragraphs(
        member.realName && `Real name: ${member.realName}`,
        member.hook,
      ),
      personality: paragraphs(member.voice, member.mechanic),
      voice: member.lines[0],
      sampleResponse: member.lines.join('\n'),
      presentation: member.visual,
      artPrompt: member.prompts.portrait,
      imagePath: promArt(member.artKeys.portrait) ?? undefined,
    },
  }))
}

function visitingNavigator(): CastCharacter[] {
  const tess = GUEST_IDENTITIES.find((guest) => guest.id === 'guest-tess-helio')
  if (!tess) return []
  return [
    {
      key: tess.id,
      name: tess.realName,
      role: 'guest',
      slug: castSlug(PREFIX, 'guest', tess.realName),
      matchByName: false,
      linkOnly: true,
      linkVia: {
        gameKey: 'game-of-captains',
        gameEntityKey: TESS_CREW_SOURCE.id,
      },
      evidence: 'utils/cometAcademy/guestIdentities.ts GUEST_IDENTITIES',
      fields: { backstory: tess.backstory },
    },
  ]
}

export const COMET_CITY_CAST_WAVE: CastWave = {
  key: 'comet-city',
  title:
    'Comet City identities, henchman captains, October cast and guest (Prom of Doom and Superfamous)',
  gameKey: GAME_KEY,
  characters: [
    ...identities(),
    ...henchmanCaptains(),
    ...octoberCast(),
    ...visitingNavigator(),
  ],
}
