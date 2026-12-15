import type { SerendipityStageSlot } from '@/utils/serendipityStageArt'

type CommissionedAsset = {
  mature: boolean
  dimensions: readonly [number, number]
} & ({ jobId: number; imageId: number } | { requestKey: string })

const layoutLedger =
  'conductor:ledger:projects/serendipity/art/COMPANION-LAYOUT-KREA2-ROUND-1.yaml#'

export const SERENDIPITY_STAGE_ART: Record<
  SerendipityStageSlot,
  CommissionedAsset
> = {
  serendipity: {
    jobId: 83775,
    imageId: 290048,
    mature: false,
    dimensions: [832, 1248],
  },
  sabrina: {
    jobId: 83774,
    imageId: 290047,
    mature: true,
    dimensions: [832, 1248],
  },
  observatoryWide: {
    requestKey: layoutLedger + 'observatory-wide@krea2=68dc512c3c38',
    mature: false,
    dimensions: [1280, 720],
  },
  observatoryPortrait: {
    requestKey: layoutLedger + 'observatory-portrait@krea2=e416d7a0cf56',
    mature: false,
    dimensions: [768, 1152],
  },
  cabaretWide: {
    requestKey: layoutLedger + 'cabaret-wide@krea2=9e3ac59f5652',
    mature: false,
    dimensions: [1280, 720],
  },
  cornerOrnament: {
    requestKey: layoutLedger + 'corner-ornament@krea2=b5f7ecac45de',
    mature: false,
    dimensions: [512, 512],
  },
  edgingRail: {
    requestKey: layoutLedger + 'edging-rail@krea2=256b348ae9ff',
    mature: false,
    dimensions: [1024, 256],
  },
  conversationInlay: {
    requestKey: layoutLedger + 'conversation-inlay@krea2=0f25232af084',
    mature: false,
    dimensions: [832, 1248],
  },
  controlDeck: {
    requestKey: layoutLedger + 'control-deck@krea2=85451360af1f',
    mature: false,
    dimensions: [1024, 512],
  },
  microphoneMedallion: {
    requestKey: layoutLedger + 'microphone-medallion@krea2=a9da757480ad',
    mature: false,
    dimensions: [512, 512],
  },
}

export function commissionedStageArt(slot: string | undefined) {
  if (!slot || !Object.hasOwn(SERENDIPITY_STAGE_ART, slot)) return null
  return SERENDIPITY_STAGE_ART[slot as SerendipityStageSlot]
}
