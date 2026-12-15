export const SERENDIPITY_STAGE_SLOTS = [
  'serendipity',
  'sabrina',
  'observatoryWide',
  'observatoryPortrait',
  'cabaretWide',
  'cornerOrnament',
  'edgingRail',
  'conversationInlay',
  'controlDeck',
  'microphoneMedallion',
] as const

export type SerendipityStageSlot = (typeof SERENDIPITY_STAGE_SLOTS)[number]
