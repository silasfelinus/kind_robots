import { VERIFIED_EVT_ARENA_RECEIPTS } from './verifiedArenaReceipts.generated'

/**
 * The art modeler's finished private paintings, recorded with ArtJob
 * provenance in conductor/projects/every-villain-tactics/art/
 * TACTICAL-ARENAS-ROUND-1.yaml plus dedicated diner, sunken-street and
 * Valcourt-library ledgers. Verified private media receipts override fallback
 * mappings; a DONE ledger without byte proof cannot displace an original.
 * Do not replace these with SVG or CSS illustrations in the playable map.
 */
const verifiedArenaImageIds = Object.fromEntries(
  Object.entries(VERIFIED_EVT_ARENA_RECEIPTS).map(([stage, receipt]) => [
    stage,
    receipt.imageId,
  ]),
)

export const PAINTED_EVT_MAP_ART: Readonly<Record<string, number>> = {
  // Internal construction plates; dedicated Magic lair paintings pending.
  'lair-magic-fire': 265018,
  'lair-magic-air': 265023,
  'lair-magic-earth': 265019,
  'lair-magic-water': 265024,
  'lair-magic-discipline': 265014,
  'lair-magic-genius': 265017,
  'lair-magic-birthright': 265014,
  'lair-magic-social': 265025,
  // Internal construction plates; dedicated Technology lair paintings pending.
  'lair-tech-fire': 265018,
  'lair-tech-air': 265023,
  'lair-tech-earth': 265019,
  'lair-tech-water': 265024,
  'lair-tech-discipline': 265014,
  'lair-tech-genius': 265017,
  'lair-tech-birthright': 265014,
  'lair-tech-social': 265025,
  // Internal construction plates; dedicated Mutant lair paintings pending.
  'lair-mutant-fire': 265018,
  'lair-mutant-air': 265023,
  'lair-mutant-earth': 265019,
  'lair-mutant-water': 265024,
  'lair-mutant-discipline': 265014,
  'lair-mutant-genius': 265017,
  'lair-mutant-birthright': 265014,
  'lair-mutant-social': 265025,
  // Internal construction plates; dedicated Alien lair paintings pending.
  'lair-alien-fire': 265018,
  'lair-alien-air': 265023,
  'lair-alien-earth': 265019,
  'lair-alien-water': 265024,
  'lair-alien-discipline': 265014,
  'lair-alien-genius': 265017,
  'lair-alien-birthright': 265014,
  'lair-alien-social': 265025,
  // Internal construction plates; dedicated Psychic lair paintings pending.
  'lair-psychic-fire': 265018,
  'lair-psychic-air': 265023,
  'lair-psychic-earth': 265019,
  'lair-psychic-water': 265024,
  'lair-psychic-discipline': 265014,
  'lair-psychic-genius': 265017,
  'lair-psychic-birthright': 265014,
  'lair-psychic-social': 265025,
  'first-bell': 265014,
  'college-quad': 265015,
  'science-lab': 265017,
  'crosswalk-crisis': 265022,
  'rooftop-broadcast': 265023,
  'under-comet-breach': 265024,
  'prom-night-finale': 265025,
  'quarry-lieutenant': 265019,
  'picnic-plaza': 265016,
  'quad-portal-watch': 265015,
  'fountain-hold': 265015,
  'lab-mascot-recall': 265017,
  'boiler-room': 265018,
  // Temporary Harborline location plate, not Ferris Wheel production art.
  'ferris-wheel': 265022,
  // Existing media-tower painting; unique studio arena art is still outstanding.
  'song-that-stopped': 265023,
  'hydrant-blue': 265018,
  'clocktower-collapse': 265015,
  'equation-that-escaped': 265017,
  'candle-that-wouldnt-die': 265015,
  'orchard-under-asphalt': 265015,
  'future-in-the-glass': 265017,
  'overdue-thunder': 265015,
  'bell-and-the-door': 265015,
  'when-two-plus-two-screamed': 265017,
  'heir-who-said-no': 265015,
  'empty-applause': 265015,
  'ashes-of-the-ledger': 265015,
  'balcony-witness': 265015,
  'bridge-of-last-chances': 265022,
  'ship-with-no-port': 265022,
  'four-hands-and-a-promise': 265014,
  'probability-of-panic': 265017,
  'keys-to-the-shelter': 265015,
  'friend-nobody-remembers': 265015,
  'furnace-lift': 265018,
  'last-skyway': 265022,
  'foundation-day': 265015,
  'flooded-platform': 265018,
  'parade-that-couldnt-stop': 265022,
  'grandmas-password': 265015,
  'museum-of-tomorrow': 265019,
  'edited-rescue': 265023,
  'refuge-in-orbit': 265018,
  'treaty-in-the-clouds': 265022,
  'museum-that-moved': 265019,
  'song-for-the-drowned': 265022,
  'orders-from-home': 265014,
  'small-future': 265017,
  'missing-coronation': 265015,
  'everyone-inside': 265015,
  'match-under-the-bed': 265015,
  'elevator-that-floated': 265018,
  'stone-that-testified': 265019,
  'letter-no-one-sent': 265022,
  'book-that-walked-away': 265015,
  'thought-that-wasnt-yours': 265023,
  'prophecy-auction': 265015,
  'rumor-after-midnight': 265023,
  // Existing painted venue plates for internal lair construction only.
  // Dedicated lair receipts are requested separately; these are not originals.
  'lair-accident-fire': 265018,
  'lair-accident-air': 265024,
  'lair-accident-earth': 265019,
  'lair-accident-water': 265018,
  'lair-accident-discipline': 265022,
  'lair-accident-genius': 265017,
  'lair-accident-birthright': 265014,
  'lair-accident-social': 265023,
  ...verifiedArenaImageIds,
}

export function paintedMapArtId(stageId: string | null): number | null {
  if (stageId === null) return PAINTED_EVT_MAP_ART['first-bell'] ?? null
  return PAINTED_EVT_MAP_ART[stageId] ?? null
}
