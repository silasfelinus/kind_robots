import type { SfActivityId, SfDraftStat } from './locations'

export type SfBoardArtKey =
  | 'board'
  | `location-${SfActivityId}`
  | `stat-${SfDraftStat}`
  | 'resource-renown'
  | 'resource-plot-armor'
  | 'resource-credits'
  | 'resource-threat'
  | 'role-sidekick'
  | 'role-love'
  | 'role-nemesis'
  | 'role-team'
  | 'role-grand-villain'
  | 'piece-action'
  | 'piece-hero'
  | 'piece-villain'
  | 'piece-blocked'
  | 'piece-destroyed'

export const SF_BOARD_ART_IDS: Record<SfBoardArtKey, number> = {
  board: 285899,
  'location-networking': 285900,
  'location-villain': 285901,
  'location-patrol': 285902,
  'location-training': 285903,
  'location-research': 285904,
  'location-unknown': 285905,
  'location-last-call': 285906,
  'stat-strength': 285907,
  'stat-agility': 285908,
  'stat-mind': 285909,
  'stat-occult': 285910,
  'stat-guts': 285911,
  'stat-rizz': 285912,
  'resource-renown': 285913,
  'resource-plot-armor': 285914,
  'resource-credits': 285915,
  'resource-threat': 285916,
  'role-sidekick': 285917,
  'role-love': 285918,
  'role-nemesis': 285919,
  'role-team': 285920,
  'role-grand-villain': 285921,
  'piece-action': 285922,
  'piece-hero': 285923,
  'piece-villain': 285924,
  'piece-blocked': 285925,
  'piece-destroyed': 285926,
}
