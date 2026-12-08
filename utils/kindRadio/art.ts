// /utils/kindRadio/art.ts
//
// Kind Radio's painted art (conductor kind-radio t-007). Silas, 2026-12-08 PT:
// "these radio stations and worlds need images". One square card per station
// and one wide world banner per family, rendered from conductor
// projects/kind-radio/art/STATION-ART-ROUND-1.yaml. Keys are station ids and
// `world-<family id>`; values are ArtJob ids, so the art shows on the dial as
// soon as a render finishes (GET /api/kind-radio/art resolves each to its
// public ArtImage). To pick a better take, point the key at the new ArtJob.

export const KIND_RADIO_ART_JOBS: Readonly<Record<string, number>> = {
  'kind-fm': 81954,
  'kind-spotify': 81955,
  kslm: 81956,
  'big-top': 81957,
  'the-ledger': 81958,
  'dead-air': 81959,
  'union-radio': 81960,
  'purr-fm': 81961,
  'monstrique-decades': 81962,
  'monstrique-losers-lounge': 81963,
  'monstrique-drive-in': 81964,
  'monstrique-con-floor': 81965,
  'kdst-dust-devil': 81966,
  'bell-town-vs-storm-crows': 81967,
  'ronin-hour': 81968,
  'swap-meet-salvage': 81969,
  'quarter-pocket': 81970,
  'attract-mode': 81971,
  'clog-radio': 81972,
  'prism-barrage': 81973,
  'radio-free-couch': 81974,
  'light-lag-40': 81975,
  'fame-fm': 81976,
  'juniper-after-dark': 81977,
  'granny-mayhem': 81978,
  'empty-room-cabaret': 81979,
  'chaos-classic': 81980,
  'chaos-960': 81981,
  'chaos-constructed': 81982,
  'chaos-draft': 81983,
  'chaos-adventures': 81984,
  'world-house': 81985,
  'world-slime-city': 81986,
  'world-monstrique': 81987,
  'world-zuzu': 81988,
  'world-arcade': 81989,
  'world-save-the-plumber': 81990,
  'world-space-princess': 81991,
  'world-space-couch': 81992,
  'world-superfamous': 81993,
  'world-checkmate-chaos': 81994,
}

/** The art key for a family's world banner. */
export function kindRadioWorldKey(familyId: string): string {
  return `world-${familyId}`
}

/** The public file URL for a finished ArtImage. */
export function kindRadioArtUrl(artImageId: number | null | undefined): string {
  return Number.isInteger(artImageId) && (artImageId as number) > 0
    ? `/api/art/images/${artImageId}/file`
    : ''
}
