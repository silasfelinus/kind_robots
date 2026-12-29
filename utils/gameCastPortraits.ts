// /utils/gameCastPortraits.ts
//
// The picture each game already has of one of its characters. The cast
// backfill (utils/gameCastBackfill) made a Character row for everyone in the
// games, often before their art was painted, so the row was left without a
// portrait. These lookups read the games' own live art maps, so a picture
// wired into a game reaches its character the next time the server starts
// (server/utils/characterPortraits.ts).
//
// Space Couch aliens are looked up on the server, where their finished ArtJobs
// can be read. Pictures that no game has wired stand in FOUND_PORTRAITS
// (utils/characterPortraits.ts).
import { PLUMBER_ART } from './arcade/games/savePlumberArt'
import { ecotoneReviewedArtKey } from './ecotone/reviewHold'
import { characterPortraitPath } from './rulerHooked/characterArt'
import { COUCH_PAINTED_ART_IDS } from './gameOfCaptains/paintedArt'
import { slimeArtId, slimeCardArtId } from './slimeCity/artManifest'
import { CAST_WAVES } from './gameCastBackfill/waves'
import { CHARACTER_PORTRAITS_HELD } from './characterPortraits'

export type FoundPortrait =
  { artImageId: number; imagePath?: never } | { imagePath: string }

const CREW_BOSS_PICTURES: Readonly<Record<string, string>> = {
  'story:forewoman-rivet': 'ironjaw/ready',
  'story:the-drain-oracle': 'undertow/ready',
  'story:mx-thimble-vex': 'bloodfairies/ready',
  'story:calico-nine': 'catgirls/ready',
  'story:saint-kaboom': 'riot/ready',
  'story:auditor-prime-gilt': 'exchange/ready',
}

const PLUMBER_BOSS_PICTURES: Readonly<Record<string, string>> = {
  'boss-bluebell-pipeworks': 'madame-pressure',
  'boss-tideglass-marina': 'captain-barnaclejack',
  'boss-lantern-orchard': 'overripe-baron',
  'boss-clockwork-fair': 'tick-tock-duchess',
  'boss-cloudrail-commons': 'admiral-gust',
  'boss-crystal-underworks': 'prism-mole',
  'boss-night-market-rooftops': 'umbrella-dragon',
  spigot: 'lady-spigot',
}

/** The Steward's file in the game shows a feather pen and not the Steward. */
const NOT_A_PORTRAIT = new Set(['steward-quill'])

const byId = (artImageId: number | null | undefined): FoundPortrait | null =>
  artImageId ? { artImageId } : null

const FROM_THE_GAME: Readonly<
  Record<string, (key: string) => FoundPortrait | null>
> = {
  // Mara's reviewed design. Her earlier pictures stay withheld.
  ecotone: (key) => {
    const reviewed = ecotoneReviewedArtKey(`companions/${key}`)
    return reviewed
      ? { imagePath: `/ecotone/styles/krea2/${reviewed}.webp` }
      : null
  },
  'slime-city': (key) =>
    byId(
      slimeArtId('bosses', CREW_BOSS_PICTURES[key] ?? '') ??
        slimeCardArtId(key),
    ),
  'game-of-captains': (key) =>
    byId(COUCH_PAINTED_ART_IDS[`antagonists/${key}`]),
  'save-the-plumber': (key) => {
    const boss = PLUMBER_BOSS_PICTURES[key]
    if (boss) return { imagePath: PLUMBER_ART.boss(boss, 'idle') }
    if (key.startsWith('boss-')) return null
    return {
      imagePath: PLUMBER_ART.cast(
        key === 'teo' ? 'teo-helping' : `heroine-${key}`,
      ),
    }
  },
  'ruler-hooked': (key) =>
    NOT_A_PORTRAIT.has(key)
      ? null
      : { imagePath: characterPortraitPath(key, 'neutral') },
}

const CAST = new Map(
  CAST_WAVES.flatMap((wave) =>
    wave.characters.map(
      (character) => [`${wave.gameKey}/${character.key}`, character] as const,
    ),
  ),
)

/** What a game shows for one of its characters, or null when it has nothing.
 * `gameKey` and `key` are those of the character's GameAppearance. */
export function gameCastPortrait(
  gameKey: string,
  key: string,
): FoundPortrait | null {
  const character = CAST.get(`${gameKey}/${key}`)
  if (!character) return null
  if (CHARACTER_PORTRAITS_HELD.has(character.slug)) {
    return gameKey === 'ecotone' && key === 'mara'
      ? (FROM_THE_GAME.ecotone?.(key) ?? null)
      : null
  }
  const { imagePath } = character.fields
  return imagePath ? { imagePath } : (FROM_THE_GAME[gameKey]?.(key) ?? null)
}
