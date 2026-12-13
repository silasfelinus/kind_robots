// /utils/gameCastBackfill/emperorOfDust.ts
//
// Emperor of Dust cast, read from the game's fortress code: every follower
// (secret followers stay hidden from other visitors), every named court
// character, and the two mole leaders who have no other entry. Anonymous
// petitioners ("A wagon-painter for hire") stay out: they are not characters
// anyone would look up.
//
// The game code carries only species and faction for court characters, so
// their one-line portraits below are short, spoiler-free paraphrases of the
// Conductor NPC bible (projects/emperor-of-dust/NPCS-V03.md). Allegiance
// traits that the game reveals through play are left out for the same reason.
import {
  followerPortrait,
  npcPortrait,
} from '../emperorOfDust/fortress/castArt'
import {
  KINGDOM_FACTION_DEFS,
  LOCAL_FACTION_DEFS,
} from '../emperorOfDust/fortress/factions'
import { FOLLOWERS } from '../emperorOfDust/fortress/followers'
import { SECRET_FOLLOWERS } from '../emperorOfDust/fortress/followersSecret'
import { MOLE_LEADERS } from '../emperorOfDust/fortress/moles'
import { NPCS } from '../emperorOfDust/fortress/npcs'
import { castSlug, type CastCharacter, type CastWave } from './index'

const GAME_KEY = 'emperor-of-dust'
const PREFIX = 'emperor-of-dust'

/**
 * Zuzu canon rows (Conductor worlds/zuzu catalog.json), linked and never
 * filled: The Abbess is Book One canon, and Young Komodo is Old Komodo's one
 * Character for both ages (Silas, 2026-12-12; ZUZU_KOMODO_BACKFILL_WAVE).
 */
const CANON_PINS: Readonly<Record<string, { id: number; slug: string }>> = {
  'the-abbess': { id: 3376, slug: 'mission-abbess' },
  'young-komodo': { id: 3380, slug: 'old-komodo' },
}

const COURT_PORTRAITS: Readonly<Record<string, string>> = {
  'young-komodo':
    "The emperor's advisor: friendly, attentive and always ready with the morning briefing.",
  'mara-reedbell':
    'Grey-muzzled Mayor of Hollow Bell. Genial, and fiercely protective of her town and its ledgers.',
  'the-abbess':
    'Head of the Abbey of the Silent Bell. Warm, patient and endlessly generous with her help.',
  'sister-marrow':
    "A white goat among the Abbey's otter nuns. Smiles often, and counts beds.",
  'sister-reedlight':
    "Heron-witch and the Mire Mothers' gentle public face. Her lantern never flickers.",
  'gristle-vane':
    'Hyena raider captain of the Jackalwire Pack: a flamboyant extortionist with an excellent coat.',
  'oriel-saltmarsh':
    'Pelican caravan master of the Saltroad. Blunt, fair and ruthless about cargo.',
  'ferro-dunmark':
    'Grey wolf captain of the Gate Watch, who always asks what the crown swears back.',
  'ottoline-vask':
    'Black swan of the Old Houses. Precise, proud and patient about power.',
  'marisol-tallow':
    'Raccoon factor of the Ledger, who drafts charters before anyone asks.',
  'dunmore-ash':
    'Boar foreman of the Yard. Says little, means all of it, and speaks for a hungry Yard.',
  'aldous-hopper': 'A marten of the Old Houses who pleads his cases at court.',
  'elder-corvane':
    'Ancient storm crow of the Conclave. Sells rain, keeps bonded runners and sees further than most.',
  'granny-umber':
    'Elderly mole, a founder of the Mole Revolutionaries. Wants the throne gone, not burned.',
  'hester-plowright':
    'Speckled hen, reeve of the Border Freeholds. Plain-spoken and stubborn: counts eggs, wells and grudges.',
  'jinx-coupler':
    'Magpie Yardboss of the Rustline, who prices everything and loves anything that glitters or hums.',
  'abelard-vellum':
    'Three-toed sloth, Keeper of the Lamplight Archive. Will not be hurried, by anyone.',
  'the-verge-envoy':
    'Gorilla courtier of the Black Verge in white gloves. Polite, patient and hungry.',
}

const factionName = (id: string | undefined): string | undefined =>
  id
    ? (KINGDOM_FACTION_DEFS.find((def) => def.id === id)?.name ??
      LOCAL_FACTION_DEFS.find((def) => def.id === id)?.name)
    : undefined

const SECRET_IDS = new Set(SECRET_FOLLOWERS.map((follower) => follower.id))

function followers(): CastCharacter[] {
  return FOLLOWERS.map((follower) => {
    const origin = factionName(follower.origin)
    const traits = follower.traits
      .filter((trait) => !trait.revealFlag)
      .map((trait) => `${trait.name}: ${trait.text}`)
    return {
      key: follower.id,
      name: follower.name,
      role: 'follower',
      slug: castSlug(PREFIX, follower.name),
      matchByName: true,
      secret: SECRET_IDS.has(follower.id),
      evidence: 'utils/emperorOfDust/fortress/followers.ts FOLLOWERS',
      fields: {
        species: follower.species,
        class: 'Follower',
        title: origin,
        backstory: follower.biography,
        personality: traits.join('\n\n') || undefined,
        quirks: `${follower.ability.name}: ${follower.ability.text}`,
        voice: follower.talk?.[0],
        sampleResponse: follower.talk?.slice(0, 3).join('\n'),
        presentation: `Pronouns: ${follower.pronouns}`,
        imagePath: followerPortrait(follower.id),
      },
    }
  })
}

const isNamed = (name: string): boolean => !/^an? /i.test(name)

function courtCharacters(): CastCharacter[] {
  return NPCS.filter((npc) => isNamed(npc.name)).map((npc) => {
    const faction = factionName(npc.faction)
    const portrait =
      COURT_PORTRAITS[npc.slug] ??
      `A ${npc.species.toLowerCase()}${faction ? ` of ${faction}` : ''} who speaks at court.`
    return {
      key: npc.slug,
      name: npc.name,
      role: 'npc',
      slug: castSlug(PREFIX, npc.slug),
      pin: CANON_PINS[npc.slug],
      linkOnly: Boolean(CANON_PINS[npc.slug]),
      reuseSlugs: CANON_PINS[npc.slug] ? undefined : [npc.slug],
      matchByName: !CANON_PINS[npc.slug],
      evidence: 'utils/emperorOfDust/fortress/npcs.ts NPCS',
      fields: {
        species: npc.species,
        class: 'Court character',
        title: faction,
        personality: portrait,
        presentation: `Pronouns: ${npc.pronouns}`,
        imagePath: npcPortrait(npc.slug),
      },
    }
  })
}

function moleLeaders(): CastCharacter[] {
  return MOLE_LEADERS.filter((mole) => !mole.npc && !mole.follower).map(
    (mole) => ({
      key: castSlug(mole.name),
      name: mole.name,
      role: 'npc',
      slug: castSlug(PREFIX, mole.name),
      matchByName: true,
      evidence: 'utils/emperorOfDust/fortress/moles.ts MOLE_LEADERS',
      fields: {
        species: 'Mole',
        class: 'Court character',
        title: `Mole Revolutionaries: ${mole.role}`,
        personality: mole.stance,
      },
    }),
  )
}

export const EMPEROR_OF_DUST_CAST_WAVE: CastWave = {
  key: 'emperor-of-dust',
  title: 'Emperor of Dust followers, court characters and mole leaders',
  gameKey: GAME_KEY,
  characters: [...followers(), ...courtCharacters(), ...moleLeaders()],
}
